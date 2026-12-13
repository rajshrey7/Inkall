package app.inkall.reader

// Estimate the paper brightness around each pixel using a sliding window.
// Ring storage keeps working memory proportional to width, not page area.
internal class Ink(private val width: Int, private val height: Int) {
  private val radius = (width / 55).coerceIn(10, 42)
  private val rows = Array(radius * 2 + 1) { IntArray(width) }
  private val sums = IntArray(width)
  private val out = IntArray(width)

  fun enhance(read: (Int, IntArray) -> Unit, write: (Int, IntArray) -> Unit) {
    for (y in 0 until height) {
      if (y == 0) for (k in 0 until minOf(radius, height)) load(k, read)
      if (y > radius) remove(y - radius - 1)
      if (y + radius < height) load(y + radius, read)
      val depth = minOf(y + radius, height - 1) - maxOf(0, y - radius) + 1
      val line = rows[y % rows.size]
      var sum = 0
      for (col in 0 until minOf(radius, width)) sum += sums[col]
      for (x in 0 until width) {
        if (x > radius) sum -= sums[x - radius - 1]
        if (x + radius < width) sum += sums[x + radius]
        val span = minOf(x + radius, width - 1) - maxOf(0, x - radius) + 1
        val paper = sum / (span * depth)
        val level = (255 - (paper - line[x] - 3) * 5).coerceIn(0, 255)
        out[x] = (255 shl 24) or (level * 0x010101)
      }
      write(y, out)
    }
  }

  private fun load(y: Int, read: (Int, IntArray) -> Unit) {
    val row = rows[y % rows.size]
    read(y, row)
    for (x in row.indices) {
      val p = row[x]
      val gray = ((p shr 16 and 255) * 3 + (p shr 8 and 255) * 6 + (p and 255)) / 10
      row[x] = 255 - (255 - gray) * (p ushr 24) / 255
      sums[x] += row[x]
    }
  }

  private fun remove(y: Int) {
    val row = rows[y % rows.size]
    for (x in row.indices) sums[x] -= row[x]
  }
}

// Cut near whitespace so a line is never read twice.
internal fun strips(density: IntArray): List<IntRange> {
  val count = (density.size / 700).coerceIn(1, 4)
  val edges = mutableListOf(0)
  for (i in 1 until count) {
    val center = density.size * i / count
    val best = (center - 90..center + 90).minBy { y ->
      (y - 3..y + 3).sumOf { density[it] } * 4 + kotlin.math.abs(y - center)
    }
    if (density[best] <= 3) edges.add(best)
  }
  edges.add(density.size)
  return edges.zipWithNext { a, b -> a until b }
}
