package app.inkall.reader

// Scale small groups of strokes independently. A tall letter or stray underline
// should not shrink every other word on the same line.
internal class Detail(private val gray: ByteArray, private val w: Int, private val h: Int) {
  private val paper = paperLevel()
  private val ink = BooleanArray(gray.size) { (gray[it].toInt() and 255) < paper - 58 }
  private fun paperLevel(): Int {
    val histogram = IntArray(256)
    for (p in gray) histogram[p.toInt() and 255]++
    var total = 0
    return histogram.indices.first { total += histogram[it]; total * 100 >= gray.size * 85 }
  }

  private fun core(): IntRange {
    val density = IntArray(h) { y -> (0 until w).count { ink[y*w+it] } }
    val block = maxOf(1, h/3)
    val center = density.indices.maxBy { y ->
      val start = y - block/2
      (maxOf(0,start) until minOf(h,start+block)).sumOf { density[it] }
    }
    val radius = maxOf(1, h*34/100)
    return maxOf(0,center-radius) until minOf(h,center+radius)
  }

  private fun groups(): List<Band> {
    val rows = core()
    val xs = (0 until w).filter { x -> rows.any { y -> ink[y*w+x] } }
    val spans = mutableListOf<Band>()
    var start = 0
    for (i in xs.indices) {
      if (i < xs.lastIndex && xs[i+1]-xs[i] <= maxOf(8,h*29/100)) continue
      if (i-start >= 4) {
        val left = maxOf(0,xs[start]-5)
        val right = minOf(w,xs[i]+6)
        val ys = rows.filter { y -> (xs[start]..xs[i]).any { x -> ink[y*w+x] } }
        val top = maxOf(0,ys.first()-4)
        val bottom = minOf(h,ys.last()+5)
        if (bottom-top >= 14) spans.add(Band(left,top,right-left,bottom-top))
      }
      start = i+1
    }
    return spans
  }

  fun input(): FloatArray? {
    if (h < 14 || w < 2*h) return null
    val spans = groups()
    if (spans.isEmpty() || spans.size > 36) return null
    val widths = spans.map { maxOf(2,36*it.w/it.h) }
    val width = widths.sum() + spans.size*12
    if (width > 3200) return null
    val output = ByteArray(width*48) { paper.toByte() }
    var offset = 0
    for ((i,band) in spans.withIndex()) {
      for (y in 0 until 48) for (x in 0 until widths[i]) {
        val u = band.x + x*(band.w-1).toFloat()/(widths[i]-1)
        val v = band.y + y*(band.h-1).toFloat()/47
        output[y*width+offset+x] = sample(u,v)
      }
      offset += widths[i]+12
    }
    return modelInput(output,width,48,false)
  }

  private fun sample(u: Float,v: Float): Byte {
    val x = u.toInt()
    val y = v.toInt()
    val right = minOf(w-1,x+1)
    val bottom = minOf(h-1,y+1)
    fun at(row: Int): Float {
      val a = gray[row*w+x].toInt() and 255
      val b = gray[row*w+right].toInt() and 255
      return a+(b-a)*(u-x)
    }
    return (at(y)*(1-(v-y))+at(bottom)*(v-y)+0.5f).toInt().toByte()
  }
}
