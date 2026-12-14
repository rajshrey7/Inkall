package app.inkall.reader

private fun gray(v: Int) = (255 shl 24) or (v * 0x010101)

private fun checkPage(w: Int, h: Int, pixel: (Int, Int) -> Int): Array<IntArray> {
  val result = Array(h) { IntArray(w) }
  var count = 0
  NotebookInk(w, h).enhance(
    { y, row -> for (x in row.indices) row[x] = pixel(x, y) },
    { y, row ->
      check(y == count++)
      for (x in row.indices) result[y][x] = row[x] and 255
    }
  )
  check(count == h)
  return result
}

internal fun verifyPixels() {
  val line = 0xffbed8ed.toInt()
  val pen = 0xff172b97.toInt()
  for (w in listOf(1, 2, 13, 240)) {
    check(checkPage(w, 1) { _, _ -> 0 }[0].all { it == 255 })
  }
  val test = checkPage(240, 180) { x, y ->
    when {
      x in 90..94 && y in 78..80 -> line - 27 * 0x010101
      x == 52 || (y == 30 && x == 80) -> pen
      y in 78..80 || (y == 30 && x in 20..33) -> line
      else -> gray(245)
    }
  }
  check(test[79][45] > 240 && test[79][52] < 40) { "Rule or crossing" }
  check(test[79][92] < 180) { "Pencil over ruling" }
  check(test[30][80] < 40 && test[30][28] < 150) { "Dot or short dash" }
  val gradient = checkPage(240, 160) { x, y ->
    gray(140 + x / 5 + y / 3 - if (x in 135..138) 22 else 0)
  }
  for (y in 12..147) {
    check(gradient[y][137] < 120) { "Faint stroke" }
    check(gradient[y][110] >= 245) { "Bare paper" }
  }
  println("Pixel checks passed")
}
