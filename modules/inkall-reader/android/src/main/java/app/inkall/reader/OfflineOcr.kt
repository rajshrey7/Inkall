package app.inkall.reader

import android.content.Context
import android.graphics.Bitmap
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.googlecode.tesseract.android.TessBaseAPI
import java.io.File
import java.util.concurrent.TimeUnit

internal object OfflineOcr {
  // Called on Dispatchers.IO. Keep a timed-out bitmap alive until the ML task releases it.
  fun recognize(context: Context, bitmap: Bitmap, orderLines: Boolean = false): ReadResult {
    var processing = false
    try {
      return readWithFallback(
        primary = {
          val client = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
          try {
            val task = client.process(InputImage.fromBitmap(bitmap, 0))
            processing = true
            val result = Tasks.await(task, 15, TimeUnit.SECONDS)
            processing = false
            if (!orderLines) result.text
            else result.textBlocks.flatMap { it.lines }
              .sortedBy { it.boundingBox?.centerY() ?: Int.MAX_VALUE }
              .joinToString("\n") { it.text }
          } finally {
            client.close()
          }
        },
        backup = { readEnglish(context, bitmap) }
      )
    } finally {
      if (!processing) bitmap.recycle()
    }
  }

  private fun readEnglish(context: Context, bitmap: Bitmap): String {
    val root = englishData(context)
    val engine = TessBaseAPI()
    try {
      check(engine.init(root.path, "eng"))
      engine.setImage(bitmap)
      return engine.getUTF8Text().orEmpty()
    } finally {
      engine.recycle()
    }
  }

  @Synchronized
  private fun englishData(context: Context): File {
    val root = File(context.noBackupFilesDir, "ocr-5dc5d8d6")
    val file = File(root, "tessdata/eng.traineddata")
    if (file.isFile && file.length() > 0) return root
    check(file.parentFile!!.mkdirs() || file.parentFile!!.isDirectory)
    val temp = File(root, "eng.tmp")
    try {
      context.assets.open("tessdata/eng.traineddata").use { source ->
        temp.outputStream().use { output -> source.copyTo(output) }
      }
      check(temp.length() > 0 && temp.renameTo(file))
    } finally {
      temp.delete()
    }
    return root
  }
}
