package app.inkall.reader

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.Build
import android.os.ParcelFileDescriptor
import androidx.exifinterface.media.ExifInterface
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileNotFoundException

class InkallReaderModule : Module() {
  private val context: Context get() = requireNotNull(appContext.reactContext).applicationContext

  override fun definition() = ModuleDefinition {
    Name("InkallReader")
    Constant("has64BitRuntime") { android.os.Process.is64Bit() }

    Function("stopVision") { job: String -> VisualScan.stop(job) }
    AsyncFunction("readVision") Coroutine { preview: String, region: List<Double>, paths: List<String>, job: String ->
      withContext(Dispatchers.IO) {
        VisualScan.scan(context.filesDir, preview, region, paths, job)
      }
    }
    AsyncFunction("readImage") Coroutine { uri: String ->
      withContext(Dispatchers.IO) {
        readSafely("OCR_IMAGE") {
          withInput(uri) { file -> OfflineOcr.recognize(context, decode(file)) }
        }
      }
    }
    AsyncFunction("readHandwriting") Coroutine { uri: String, index: Int ->
      withContext(Dispatchers.IO) {
        readSafely(if (index == -1) "OCR_IMAGE" else "OCR_PAGE") {
          val original = if (index == -1) withInput(uri) { decode(it) }
          else withPdf(uri) { pdf ->
            require(index in 0 until pdf.pageCount)
            pdf.openPage(index).use { render(it) }
          }
          Handwriting.scan(context, original)
        }
      }
    }
    AsyncFunction("pageCount") Coroutine { uri: String ->
      withContext(Dispatchers.IO) {
        readSafely("OCR_PDF") {
          withPdf(uri) { mapOf("pages" to it.pageCount.toString()) }
        }
      }
    }
    AsyncFunction("readPage") Coroutine { uri: String, index: Int ->
      withContext(Dispatchers.IO) {
        readSafely("OCR_PAGE") { readPage(uri, index) }
      }
    }
  }

  // Expo normally supplies a private cache file. Stage provider URIs if necessary
  // so that PdfRenderer always gets a seekable descriptor, even for a pipe.
  private fun <T> withInput(value: String, read: (File) -> T): T {
    val uri = Uri.parse(value)
    val root = context.cacheDir.canonicalFile
    if (uri.scheme == "content") {
      val temp = File.createTempFile("inkall-", ".input", root)
      try {
        val stream = context.contentResolver.openInputStream(uri) ?: throw FileNotFoundException()
        stream.use { input -> temp.outputStream().use { input.copyTo(it) } }
        return read(temp)
      } finally {
        temp.delete()
      }
    }
    if (uri.scheme != "file") throw FileNotFoundException()
    val file = File(uri.path ?: throw FileNotFoundException()).canonicalFile
    if (!file.path.startsWith(root.path + File.separator) || !file.isFile) throw FileNotFoundException()
    return read(file)
  }

  private fun <T> withPdf(value: String, block: (PdfRenderer) -> T): T =
    withInput(value) { file ->
      ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
        PdfRenderer(fd).use(block)
      }
    }

  private fun readPage(uri: String, index: Int): ReadResult {
    var text = ""
    val bitmap = withPdf(uri) { document ->
      require(index in 0 until document.pageCount)
      document.openPage(index).use { page ->
        text = embeddedText(page)
        if (text.isEmpty()) render(page) else null
      }
    }
    return if (bitmap == null) mapOf("text" to text) else OfflineOcr.recognize(context, bitmap)
  }

  private fun embeddedText(page: PdfRenderer.Page): String {
    if (Build.VERSION.SDK_INT < 35) return ""
    return try {
      page.textContents.joinToString("\n") { it.text }.trim()
    } catch (_: Exception) {
      ""
    } catch (_: LinkageError) {
      ""
    }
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
    val opts = BitmapFactory.Options().apply {
      inJustDecodeBounds = true
      inSampleSize = 1
      inPreferredConfig = Bitmap.Config.ARGB_8888
    }
    BitmapFactory.decodeFile(file.path, opts)
    require(opts.outWidth > 0 && opts.outHeight > 0)
    opts.inJustDecodeBounds = false
    while (maxOf(opts.outWidth, opts.outHeight) / opts.inSampleSize > 2600) {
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
}
