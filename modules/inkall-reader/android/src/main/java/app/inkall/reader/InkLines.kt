package app.inkall.reader

import kotlin.math.abs

internal data class Band(val x: Int, val y: Int, val w: Int, val h: Int)

// Single-column notes. Estimate the slope that concentrates ink into rows.
// Coordinates are local to the user's selection. No transcript is used.
internal class InkLines(val w: Int, val h: Int, val gray: ByteArray) {
  init { require(w in 1..1800 && h in 1..1800 && gray.size == w * h) }

  private val ink = BooleanArray(gray.size)
  private val pad = w / 10 + 2
  private val slopes = FloatArray(h)

  fun find(single: Boolean): List<Band> {
    threshold()
    if (ink.count { it } < 8) return emptyList()
    if (single) {
      slopes.fill(0f)
      return listOf(Band(0, 0, w, h))
    }
    estimateSlopes()
    val hist = IntArray(h + 2 * pad)
    for (i in ink.indices) if (ink[i]) {
      val y = i / w
      hist[y + pad - offset(i % w, y)]++
    }
    val spacing = RowSpacing(hist,w).centers()
    if (spacing != null) {
      val (step,centers) = spacing
      return centers.map { y ->
        val band = trim(y-pad-step/3,y-pad+step/3) ?: return irregular(hist)
        band.copy(y = y-pad-step*55/100,h = step)
      }
    }
    return irregular(hist)
  }

  private fun irregular(hist: IntArray): List<Band> {
    val limit = maxOf(3, w / 34)
    val records = mutableListOf<Band>()
    var first = -1
    var last = -1
    for (y in 0..hist.size) {
      if (y < hist.size && hist[y] >= limit) {
        if (first == -1) first = y
        last = y
      } else if (first >= 0 && (y == hist.size || y - last > 1)) {
        if (last - first >= maxOf(4, w / 150)) {
          val split = valley(hist, first, last)
          if (split != null) {
            trim(first - pad, split - 1 - pad)?.let(records::add)
            trim(split + 1 - pad, last - pad)?.let(records::add)
          } else trim(first - pad, last - pad)?.let(records::add)
        }
        first = -1
      }
    }
    return records
  }

  // A descender or a long stroke can bridge two lines. Require ink peaks on both sides.
  private fun valley(hist: IntArray, start: Int, end: Int): Int? {
    if (end - start < maxOf(24, w / 21)) return null
    val margin = (end - start) / 4
    fun density(y: Int) = hist[y-1] + hist[y] + hist[y+1]
    val cut = (start + margin..end - margin).minBy { density(it) }
    val weaker = minOf((start+1 until cut).maxOf(::density), (cut+1 until end).maxOf(::density))
    return cut.takeIf { density(it) * 2 < weaker }
  }

  // Notebook curvature can tilt the bottom differently from the top.
  private fun estimateSlopes() {
    val angles = -8..8
    val tables = angles.map { histogram(it) }
    val step = maxOf(64, w / 9)
    val estimates = (0..(h - 1) / step + 1).map { index ->
      val center = index * step + pad
      val rows = maxOf(1, center-2*step)..minOf(h+2*pad-1, center+2*step)
      angles.maxBy { angle ->
        val hist = tables[angle - angles.first]
        rows.sumOf { y ->
          val v = hist[y] + hist[y-1]
          v.toLong() * v * (2*step - abs(y-center))
        } - abs(angle)
      }
    }
    for (y in slopes.indices) {
      val i = y / step
      val next = y % step / step.toFloat()
      slopes[y] = estimates[i] * (1-next) + estimates[i+1] * next
    }
  }

  private fun offset(x: Int, y: Int) =
    (slopes[y.coerceIn(0, h-1)] * (x - w/2) / 100).toInt()

  private fun threshold() {
    // A sparse local paper estimate retains faint strokes across a shadow.
    val radius = (w / 45).coerceIn(10, 42)
    for (y in 0 until h) {
      val top = maxOf(0, y - radius) * w
      val bottom = minOf(h - 1, y + radius) * w
      for (x in 0 until w) {
        val left = maxOf(0, x - radius)
        val right = minOf(w - 1, x + radius)
        val paper = maxOf(gray[top + left].u(), gray[top + right].u(),
          gray[bottom + left].u(), gray[bottom + right].u())
        val i = y * w + x
        ink[i] = paper - gray[i].u() >= maxOf(32, paper / 4)
      }
    }
  }

  private fun histogram(angle: Int): IntArray {
    val result = IntArray(h + 2 * pad)
    for (i in ink.indices) if (ink[i]) {
      result[i / w + pad - angle * (i % w - w / 2) / 100]++
    }
    return result
  }

  private fun trim(start: Int, end: Int): Band? {
    var left = w
    var right = -1
    for (x in 0 until w) {
      val offset = offset(x, (start + end) / 2)
      val lo = maxOf(0, start + offset)
      val hi = minOf(h - 1, end + offset)
      if ((lo..hi).count { y -> ink[y * w + x] } >= 3) {
        left = minOf(left, x)
        right = x
      }
    }
    if (right - left < 6) return null
    val margin = ((end - start) * 2 / 5).coerceIn(5, 13)
    val x = maxOf(0, left - margin)
    return Band(x, start - margin, minOf(w, right + 1 + margin) - x, end - start + 1 + 2 * margin)
  }

  fun pixels(band: Band): ByteArray {
    val result = ByteArray(band.w * band.h)
    for (i in result.indices) {
      val x = band.x + i % band.w
      val y = band.y + i / band.w + offset(x, band.y + band.h / 2)
      result[i] = if (y in 0 until h) gray[y * w + x] else -1
    }
    return result
  }
}

private fun Byte.u() = toInt() and 255

// Preserve aspect ratio. The second view spreads crowded letters and stretches contrast.
internal fun modelInput(pixels: ByteArray, w: Int, h: Int, enhance: Boolean): FloatArray {
  val width = ((if (enhance) 60 else 48) * w / h).coerceIn(8, 3200)
  val stride = maxOf(320, width)
  val area = 48 * stride
  val rgb = FloatArray(3 * area)
  val hist = IntArray(256)
  for (value in pixels) hist[value.u()]++
  fun percentile(n: Int): Int {
    var left = pixels.size * n / 100
    for (i in hist.indices) { left -= hist[i]; if (left < 0) return i }
    return 255
  }
  val low = if (enhance) percentile(3) else 0
  val scale = if (enhance) maxOf(32, percentile(80) - low) / 2f else 127.5f
  for (y in 0 until 48) {
    val v = y * (h - 1) / 47f
    val y0 = v.toInt()
    val y1 = minOf(y0 + 1, h - 1)
    for (x in 0 until width) {
      val u = x * (w - 1).toFloat() / (width - 1)
      val x0 = u.toInt()
      val x1 = minOf(x0 + 1, w - 1)
      val a = pixels[y0*w+x0].u() * (1 - (u-x0)) + pixels[y0*w+x1].u() * (u-x0)
      val b = pixels[y1*w+x0].u() * (1 - (u-x0)) + pixels[y1*w+x1].u() * (u-x0)
      rgb[y * stride + x] = ((a + (b-a) * (v-y0) - low) / scale - 1f).coerceIn(-1f, 1f)
    }
  }
  rgb.copyInto(rgb, area, 0, area)
  rgb.copyInto(rgb, 2 * area, 0, area)
  return rgb
}

// A closer view reduces blank margins and bleed from adjacent lines.
// Keep the untrimmed strip for review and use this view only as a candidate.
internal fun closeInput(pixels: ByteArray, w: Int, h: Int): FloatArray {
  val counts = IntArray(256)
  for (p in pixels) counts[p.u()]++
  var total = 0
  val paper = counts.indices.first { total += counts[it]; total * 100 >= pixels.size * 85 }
  val density = IntArray(h) { y -> (0 until w).count { pixels[y*w+it].u() < paper - 50 } }
  val peak = density.max()
  val active = density.indices.filter { density[it] * 4 >= peak }
  val edge = (active.size - 1) * 0.03
  val first = maxOf(0, active[edge.toInt()] - 5)
  val last = minOf(h, active[(active.size - 1 - edge).toInt()] + 6)
  return modelInput(pixels.copyOfRange(first*w, last*w), w, last - first, false)
}
