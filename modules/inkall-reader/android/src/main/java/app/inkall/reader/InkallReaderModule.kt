package app.inkall.reader

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import androidx.exifinterface.media.ExifInterface
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class InkallReaderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("InkallReader")
    Constant("has64BitRuntime") { android.os.Process.is64Bit() }

    // Expo AsyncFunction runs off the main thread. Never pass bitmap bytes over JS.
    AsyncFunction("readImage") { uri: String ->
      recognize(decode(cacheFile(uri)))
    }
    AsyncFunction("pageCount") { uri: String ->
      withPdf(uri) { it.pageCount }
    }
    AsyncFunction("readPage") { uri: String, index: Int ->
      val bitmap = withPdf(uri) { document ->
        require(index in 0 until document.pageCount)
        document.openPage(index).use { page -> render(page) }
      }
      recognize(bitmap)
    }
  }

  private fun cacheFile(value: String): File {
    val uri = Uri.parse(value)
    require(uri.scheme == "file")
    val file = File(requireNotNull(uri.path)).canonicalFile
    val root = requireNotNull(appContext.reactContext).cacheDir.canonicalFile
    require(file.path.startsWith(root.path + File.separator) && file.isFile)
    return file
  }

  private fun <T> withPdf(value: String, block: (PdfRenderer) -> T): T {
    val fd = ParcelFileDescriptor.open(cacheFile(value), ParcelFileDescriptor.MODE_READ_ONLY)
    return fd.use { PdfRenderer(it).use(block) }
  }

  private fun render(page: PdfRenderer.Page): Bitmap {
    val scale = 2200.0 / maxOf(page.width, page.height).coerceAtLeast(1)
    val bitmap = Bitmap.createBitmap(
      (page.width * scale).toInt().coerceAtLeast(1),
      (page.height * scale).toInt().coerceAtLeast(1),
      Bitmap.Config.ARGB_8888
    )
    try {
      bitmap.eraseColor(Color.WHITE)
      page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
      return bitmap
    } catch (e: Exception) {
      bitmap.recycle()
      throw e
    }
  }

  private fun decode(file: File): Bitmap {
    val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true; inSampleSize = 1 }
    BitmapFactory.decodeFile(file.path, opts)
    require(opts.outWidth > 0 && opts.outHeight > 0)
    opts.inJustDecodeBounds = false
    while (maxOf(opts.outWidth, opts.outHeight) / opts.inSampleSize > 2800) {
      opts.inSampleSize *= 2
    }
    val exif = runCatching { ExifInterface(file) }.getOrNull()
    val source = requireNotNull(BitmapFactory.decodeFile(file.path, opts))
    if (exif == null || (!exif.isFlipped && exif.rotationDegrees == 0)) return source
    val transform = Matrix().apply {
      if (exif.isFlipped) postScale(-1f, 1f)
      postRotate(exif.rotationDegrees.toFloat())
    }
    val result = Bitmap.createBitmap(source, 0, 0, source.width, source.height, transform, true)
    if (result !== source) source.recycle()
    return result
  }

  private fun recognize(bitmap: Bitmap): String {
    try {
      val client = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      try {
        return Tasks.await(client.process(InputImage.fromBitmap(bitmap, 0))).text
      } finally {
        client.close()
      }
    } finally {
      bitmap.recycle()
    }
  }
}
