package app.inkall.reader

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.URI
import java.util.concurrent.CancellationException

internal object VisualScan {
  @Volatile private var stopped = ""
  fun stop(job: String) { stopped = job }

  @Synchronized fun scan(
    root: File, preview: String, region: List<Double>, paths: List<String>, job: String
  ): Map<String, Any> = try {
    val check = { if (stopped == job) throw CancellationException() }
    check()
    require(region.size == 5 && region.all { it in 0.0..1.0 })
    val page = crop(preview, region)
    val bands = page.find(region.last() == 1.0)
    when {
      bands.isEmpty() -> mapOf("error" to "OCR_EMPTY")
      bands.size > 40 -> mapOf("error" to "AI_LIMIT")
      else -> {
        check()
        val files = paths.map { File(URI(it)).canonicalFile }
        require(files.all { it.parentFile == root.canonicalFile && it.name.matches(Regex("inkall-vision-[a-f0-9]{64}")) })
        val rows = VisualModel.run(files) { model ->
          bands.map { band -> line(page, band, model, region.last() == 1.0, check) }
        }
        mapOf("rows" to rows)
      }
    }
  } catch (_: CancellationException) {
    mapOf("error" to "CANCELLED")
  } catch (_: OutOfMemoryError) {
    mapOf("error" to "OCR_MEMORY")
  } catch (_: LinkageError) {
    mapOf("error" to "OCR_ENGINE")
  } catch (_: Exception) {
    mapOf("error" to "OCR_FAILED")
  }

  private fun crop(preview: String, rect: List<Double>): InkLines {
    val bytes = Base64.decode(preview, Base64.DEFAULT)
    val image = requireNotNull(BitmapFactory.decodeByteArray(bytes, 0, bytes.size))
    try {
      require(maxOf(image.width, image.height) <= 1800)
      val x = (rect[0] * image.width).toInt()
      val y = (rect[1] * image.height).toInt()
      val w = (rect[2] * image.width).toInt() - x
      val h = (rect[3] * image.height).toInt() - y
      require(w >= 8 && h >= 4)
      val gray = ByteArray(w * h)
      val row = IntArray(w)
      for (i in 0 until h) {
        image.getPixels(row, 0, w, x, y + i, w, 1)
        for (j in row.indices) {
          val p = row[j]
          gray[i*w+j] = ((77*((p shr 16) and 255) + 150*((p shr 8) and 255) + 29*(p and 255)) shr 8).toByte()
        }
      }
      return InkLines(w, h, gray)
    } finally {
      image.recycle()
    }
  }

  private fun line(page: InkLines, band: Band, model: VisualModel, single: Boolean, check: () -> Unit): Map<String, Any> {
    check()
    val pixels = page.pixels(band)
    val result = model.read(pixels, band.w, band.h, single, check)
    val colors = IntArray(pixels.size) { -0x1000000 or ((pixels[it].toInt() and 255) * 0x10101) }
    val image = Bitmap.createBitmap(colors, band.w, band.h, Bitmap.Config.ARGB_8888)
    try {
      val bytes = ByteArrayOutputStream()
      kotlin.check(image.compress(Bitmap.CompressFormat.JPEG, 90, bytes))
      return mapOf("spans" to result.spans, "word" to result.word, "letters" to result.letters,
        "detail" to result.detail, "close" to result.close, "alternative" to result.alternative, "text" to result.text, "uncertain" to result.uncertain,
        "preview" to Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP))
    } finally {
      image.recycle()
    }
  }
}
