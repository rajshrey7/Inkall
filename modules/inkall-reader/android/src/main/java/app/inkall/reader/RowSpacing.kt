package app.inkall.reader

// Detect repeated baselines on regularly spaced pages. On free-form pages,
// diagrams or small selections leave the general valley detector in charge.
internal class RowSpacing(hist: IntArray, private val width: Int) {
  private val density = IntArray(hist.size) { i ->
    (maxOf(0,i-2)..minOf(hist.lastIndex,i+2)).sumOf { minOf(hist[it],width/3) } / 5
  }

  private fun correlation(step: Int): Double {
    val mean = density.average()
    var product = 0.0
    var energy = 0.0
    for (i in step until density.size) {
      val a = density[i] - mean
      val b = density[i-step] - mean
      product += a*b
      energy += a*a + b*b
    }
    return 2*product / maxOf(1.0, energy)
  }

  private fun period(): Int? {
    val last = minOf(120,density.size/7)
    if (last < 18) return null
    val scores = DoubleArray(last+2) { correlation(it) }
    return (18..last).firstOrNull { k ->
      scores[k] >= 0.62 && scores[k] >= scores[k-1] && scores[k] > scores[k+1] &&
        scores[k] - scores[k/2] > 0.45
    }
  }

  fun centers(): Pair<Int,List<Int>>? {
    val step = period() ?: return null
    val phase = (0 until step).maxBy { start ->
      (start until density.size step step).sumOf { density[it] }
    }
    val rows = mutableListOf<Int>()
    val radius = step/6
    for (y in phase until density.size step step) {
      if (y < step/2 || y+step/2 >= density.size) continue
      val peak = (y-radius..y+radius).maxBy { density[it] }
      val trough = minOf(density[y-step/2],density[y+step/2])
      if (density[peak] < maxOf(4,width/34) || density[peak] <= 2*trough) continue
      rows.add((2*y+peak)/3)
    }
    if (rows.size < 7) return null
    // Do not discard a heading or short off-grid annotation.
    val covered = BooleanArray(density.size)
    for (center in rows) {
      for (i in maxOf(0,center-step/2)..minOf(covered.lastIndex,center+step/2)) covered[i] = true
    }
    var missed = 0
    for (i in density.indices) {
      missed = if (!covered[i] && density[i] >= maxOf(4,width/34)) missed+1 else 0
      if (missed >= maxOf(5,width/150+1)) return null
    }
    return step to rows
  }
}
