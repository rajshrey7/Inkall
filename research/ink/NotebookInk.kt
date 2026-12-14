package app.inkall.reader

import kotlin.math.max
import kotlin.math.min

// Experimental adapter to Ink. The source is read-only and supports random row access.
// As with Ink, the writer must consume the row before returning.
internal class NotebookInk(private val width: Int, private val height: Int) {
  private val gap = (width / 300).coerceIn(3, 10)
  private val reach = (width / 50).coerceIn(12, 48)
  private val above = IntArray(width)
  private val below = IntArray(width)
  private val prefix = IntArray(width + 1)
  private val output = IntArray(width)

  fun enhance(read: (Int, IntArray) -> Unit, write: (Int, IntArray) -> Unit) {
    val boost = needsContrast(read)
    Ink(width, height).enhance(
      { y, row ->
        read(y, row)
        if (y >= gap && y + gap < height && hasRule(row)) {
          read(y - gap, above)
          read(y + gap, below)
          soften(row)
        }
      },
      { y, row ->
        if (!boost) write(y, row)
        else {
          for (x in row.indices) {
            val level = stroke(row, x)
            output[x] = (255 shl 24) or (level * 0x010101)
          }
          write(y, output)
        }
      }
    )
  }

  // Check a sparse set of scanlines. Paper shadows change gradually. Sharp
  // high-contrast transitions indicate writing that already has strong edges.
  private fun needsContrast(read: (Int, IntArray) -> Unit): Boolean {
    val step = (height + 47) / 48
    var strong = 0
    var weak = 0
    var samples = 0
    for (y in step / 2 until height step step) {
      read(y, above)
      for (x in 3 until width) {
        val delta = kotlin.math.abs((above[x] shr 8 and 255) - (above[x - 3] shr 8 and 255))
        if (delta >= 33) strong++
        else if (delta >= 14) weak++
        samples++
      }
    }
    return weak > samples / 300 && strong < max(1, samples / 600)
  }

  // Do not classify dark blue pen or transparent backgrounds as pale stationery.
  private fun paleBlue(p: Int): Boolean {
    if ((p ushr 24) < 245) return false
    val r = p shr 16 and 255
    val g = p shr 8 and 255
    val b = p and 255
    return r >= 80 && b - r in 18..86 && g - r in 4..60 && b > g
  }

  private fun hasRule(row: IntArray): Boolean {
    for (x in row.indices) {
      prefix[x + 1] = prefix[x] + if (paleBlue(row[x])) 1 else 0
    }
    return prefix[width] >= reach * 2
  }

  // Require a sustained horizontal mark, clear paper either side, and a local
  // brightness drop. Do not paint over short symbols or dark crossing strokes.
  private fun soften(row: IntArray) {
    for (x in row.indices) {
      if (prefix[x + 1] == prefix[x]) continue
      val left = max(0, x - reach)
      val right = min(width, x + reach + 1)
      if (5 * (prefix[right] - prefix[left]) < 3 * (right - left)) continue
      val a = above[x]
      val b = below[x]
      if (paleBlue(a) || paleBlue(b) || a ushr 24 < 245 || b ushr 24 < 245) continue
      val g = row[x] shr 8 and 255
      val minGreen = min(a shr 8 and 255, b shr 8 and 255)
      if (minGreen < g + 5) continue
      // Compensate only for the likely tint. Replacing the pixel with the
      // background would erase faint gray pencil on top of the blue line.
      val tint = (row[x] and 255) - (row[x] shr 16 and 255)
      val level = min(minGreen, g + tint / 2)
      row[x] = (255 shl 24) or (level * 0x010101)
    }
  }

  // Recover weak strokes only where neighboring ink supports them. Isolated
  // dark pixels (decimal points, diacritics) retain their original strength.
  private fun stroke(row: IntArray, x: Int): Int {
    val value = row[x] and 255
    if (value < 10 || value >= 245) return value
    val left = if (x > 0) row[x - 1] and 255 else 255
    val right = if (x + 1 < width) row[x + 1] and 255 else 255
    val contrast = min(255 - value, 255 - min(left, right))
    return max(0, value - 2 * max(0, contrast - 18))
  }
}
