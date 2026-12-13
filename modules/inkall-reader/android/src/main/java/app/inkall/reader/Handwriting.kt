package app.inkall.reader

import android.content.Context
import android.graphics.Bitmap
import android.util.Base64
import java.io.ByteArrayOutputStream

internal object Handwriting {
  fun scan(context: Context, original: Bitmap): ReadResult {
    val density = IntArray(original.height)
    var enhanced: Bitmap? = null
    val preview: String
    try {
      preview = thumbnail(original)
      try {
        enhanced = enhance(original, density)
      } catch (_: OutOfMemoryError) {
        // The original pass remains usable on a low-memory device.
      }
    } catch (error: Throwable) {
      original.recycle()
      throw error
    }
    val plain = OfflineOcr.recognize(context, original)
    val variant = enhanced?.let { bitmap ->
      try {
        readSafely("OCR_ENGINE") { readStrips(context, bitmap, density) }
      } finally {
        bitmap.recycle()
      }
    }
    return mapOf(
      "original" to plain["text"].orEmpty(),
      "enhanced" to variant?.get("text").orEmpty(),
      "preview" to preview
    )
  }

  private fun enhance(source: Bitmap, density: IntArray): Bitmap {
    val w = source.width
    val result = Bitmap.createBitmap(w, source.height, Bitmap.Config.ARGB_8888)
    Ink(w, source.height).enhance(
      { y, row -> source.getPixels(row, 0, w, 0, y, w, 1) },
      { y, row ->
        density[y] = row.count { (it and 255) < 155 }
        result.setPixels(row, 0, w, 0, y, w, 1)
      }
    )
    return result
  }

  private fun readStrips(context: Context, page: Bitmap, density: IntArray): ReadResult {
    val result = mutableListOf<String>()
    for (band in strips(density)) {
      val height = band.last - band.first + 1
      // A mutable source yields an independent crop. The reader owns each input.
      val crop = Bitmap.createBitmap(page, 0, band.first, page.width, height)
      val factor = minOf(2.0, 1950.0 / maxOf(page.width, height))
      val input = if (factor > 1.1) {
        Bitmap.createScaledBitmap(crop, (page.width * factor).toInt(), (height * factor).toInt(), true)
      } else crop
      if (crop !== input && crop !== page) crop.recycle()
      val text = OfflineOcr.recognize(context, input, true)["text"]
      if (!text.isNullOrBlank()) result.add(text)
    }
    return mapOf("text" to result.joinToString("\n"))
  }

  private fun thumbnail(page: Bitmap): String {
    val scale = minOf(1.0, 1440.0 / maxOf(page.width, page.height))
    val image = Bitmap.createScaledBitmap(page, maxOf(1, (page.width * scale).toInt()),
      maxOf(1, (page.height * scale).toInt()), true)
    try {
      val bytes = ByteArrayOutputStream()
      image.compress(Bitmap.CompressFormat.JPEG, 82, bytes)
      return Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)
    } finally {
      if (image !== page) image.recycle()
    }
  }
}
