package app.inkall.reader

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class InkTest {
  @Test fun faintStrokesSurviveUnevenLighting() {
    val width = 200
    fun gray(v: Int) = (255 shl 24) or (v * 0x010101)
    Ink(width, 160).enhance({ y, row ->
      for (x in row.indices) row[x] = gray(140 + y / 3 + x / 5 - if (x == 70) 40 else 0)
    }, { _, row ->
      assertTrue((row[70] and 255) < 110)
      assertTrue((row[30] and 255) > 230)
      assertTrue((row[145] and 255) > 230)
    })
  }

  @Test fun transparentAndTinyPagesHaveWhiteBackground() {
    Ink(3, 1).enhance({ _, row -> row.fill(0) }, { _, row -> assertTrue(row.all { it == -1 }) })
  }

  @Test fun stripsCoverEachRowOnceAndAvoidLines() {
    val density = IntArray(2200) { if (it % 50 < 40) 120 else 0 }
    val bands = strips(density)
    assertEquals(3, bands.size)
    assertEquals(density.indices.toList(), bands.flatMap { it.toList() })
    for (band in bands.drop(1)) assertEquals(0, density[band.first])
    assertEquals(1, strips(IntArray(1800) { 40 }).size)
  }
}
