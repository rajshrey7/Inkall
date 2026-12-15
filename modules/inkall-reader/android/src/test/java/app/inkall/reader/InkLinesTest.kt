package app.inkall.reader

import java.nio.FloatBuffer
import org.junit.Assert.*
import org.junit.Test

class InkLinesTest {
  @Test fun separateTwoSlopingRowsInShadow() {
    val gray = ByteArray(400*160) { (155 + it%400/6).toByte() }
    for (start in listOf(22, 92)) for (x in 40..360) {
      if (x % 12 >= 5) continue
      for (dy in 0..13) gray[(start + x / 20 + dy) * 400 + x] = 30
    }
    val page = InkLines(400, 160, gray)
    val rows = page.find(false)
    assertEquals(2, rows.size)
    assertTrue(rows[1].y > rows[0].y + rows[0].h)
    for (band in rows) {
      assertTrue(band.w in 320..350 && band.h in 14..30)
      assertTrue(page.pixels(band).any { it.toInt() == 30 })
    }
    assertArrayEquals(gray, page.pixels(page.find(true).single()))
  }

  @Test fun blankAreaDoesNotInvokeRecognition() {
    val page = InkLines(100, 10, ByteArray(1000) { -1 })
    assertTrue(page.find(false).isEmpty())
    assertTrue(page.find(true).isEmpty())
  }

  @Test fun inputKeepsAspectAndPadsWithZero() {
    val rgb = modelInput(byteArrayOf(0, -1), 2, 1, false)
    assertEquals(48 * 320 * 3, rgb.size)
    for (c in 0..2) {
      val base = c * 48 * 320
      assertEquals(-1f, rgb[base], 0f)
      assertEquals(1f, rgb[base + 95], 0f)
      assertEquals(0f, rgb[base + 96], 0f)
    }
    assertEquals(48*3200*3, modelInput(ByteArray(1700),1700,1,true).size)
  }

  @Test fun preserveRepeatedDigitsAndShowDifferentReadings() {
    val logits = listOf(1, 1, 0, 1, 2, 2, 1).flatMap { best ->
      List(3) { if (it == best) 0.98f else 0.01f }
    }
    val a = decode(FloatBuffer.wrap(logits.toFloatArray()), listOf("", "5", "."))
    assertEquals("55.5", a.text)
    assertFalse(choose(a,a).uncertain)
    val options = choose(a, Reading("555",0.7f,false))
    assertEquals("55.5",options.text)
    assertEquals("555",options.alternative)
    assertTrue(options.uncertain)
  }

  @Test(expected = IllegalArgumentException::class)
  fun invalidAlphabetRejected() { alphabet("invalid") }
  @Test fun tighterViewKeepsOriginalAndHandlesSparseInk() {
    val page = ByteArray(120*40) { -1 }
    for (y in 13..25) for (x in 10..110) page[y*120+x] = 40
    val source = page.copyOf()
    val input = closeInput(page,120,40)
    assertArrayEquals(source,page)
    assertTrue(input.any { it < 0 })
    assertTrue(closeInput(ByteArray(1),1,1).all { it.isFinite() })
  }

  @Test fun detailSkipsBlankStripsAndPreservesOriginalInk() {
    val pixels = ByteArray(300*48) { -1 }
    assertNull(Detail(pixels,300,48).input())
    for (x in 15..60) for (y in 16..27) pixels[y*300+x] = 45
    for (x in 110..150) for (y in 8..33) pixels[y*300+x] = 30
    val before = pixels.copyOf()
    val input = requireNotNull(Detail(pixels,300,48).input())
    assertTrue(input.size % (48*3) == 0 && input.all { it.isFinite() })
    assertTrue(input.any { it < 0 } && input.any { it > 0 })
    assertArrayEquals(before,pixels)
  }

  @Test fun touchingRowsAreSeparatedAtRepeatedSpacing() {
    val width = 400
    val paper = ByteArray(width*400) { -1 }
    for (y in 20 until 380) for (x in 25..375) {
      val body = (y-20)%30 in 8..20 && x%9 < 4
      val bridge = x%16 == 0
      if (body || bridge) paper[y*width+x] = 30
    }
    val page = InkLines(width,400,paper)
    val rows = page.find(false)
    assertEquals(12,rows.size)
    rows.forEachIndexed { i, row ->
      assertEquals(30,row.h)
      assertTrue(34+i*30 in row.y until row.y+row.h)
      assertTrue(page.pixels(row).any { it.toInt() == 30 })
    }
    assertArrayEquals(paper,page.pixels(page.find(true).single()))
  }

  @Test fun blankLineIsNotFilledAndExtraHeadingTriggersFallback() {
    val hist = IntArray(600)
    for (i in 0 until 14) if (i != 5) hist.fill(100,90+i*34,104+i*34)
    val (period, rows) = requireNotNull(RowSpacing(hist,500).centers())
    assertEquals(34,period)
    assertEquals(13,rows.size)
    assertTrue(rows.none { it in 255..275 })
    hist.fill(80,39,50) // Halfway between the expected baselines.
    assertNull(RowSpacing(hist,500).centers())
  }

  @Test fun sparseAndFlatSelectionsDoNotForceRegularSpacing() {
    assertNull(RowSpacing(IntArray(80),120).centers())
    assertNull(RowSpacing(IntArray(1200) { 72 },600).centers())
    val page = IntArray(600)
    for (i in 0 until 4) page.fill(88,100+i*40,116+i*40)
    assertNull(RowSpacing(page,500).centers())
  }

  @Test fun letterEvidenceKeepsBlanksCombinesCasesAndLimitsSize() {
    val labels = MutableList(438) { "" }
    labels[11] = "A"
    labels[37] = "a"
    val scores = FloatBuffer.allocate(876)
    scores.put(0,0.5f).put(11,0.25f).put(37,0.125f).put(438+62,0.75f)
    val letters = letterScores(scores,labels)
    assertEquals(54,letters.size)
    assertEquals(0.5,letters[0],0.0)
    assertEquals(0.375,letters[1],0.0)
    assertEquals(0.75,letters.last(),0.0)
    assertEquals(0,scores.position())
    assertTrue(letterScores(FloatBuffer.allocate(81*438),labels).isEmpty())
    assertTrue(letterScores(scores,listOf("")).isEmpty())
  }
  @Test fun wordFramesKeepRepeatedLettersAndSkipAmbiguousSpans() {
    val labels = MutableList(438) { "" }
    for (i in 0..25) {
      labels[11+i] = ('A'+i).toString()
      labels[37+i] = ('a'+i).toString()
    }
    labels[437] = " "
    val trace = "let_ter ap_ple ap_ple"
    val buffer = FloatBuffer.allocate(trace.length*438)
    for ((i,c) in trace.withIndex()) {
      val id = when(c) { '_' -> 0; ' ' -> 437; else -> 37+(c-'a') }
      buffer.put(i*438+id,1f)
    }
    val spans=decode(buffer,labels).spans
    assertEquals(setOf("letter"),spans.keys)
    assertEquals(7*27,spans.getValue("letter").size)
    assertEquals(1.0,spans.getValue("letter")[3*27],0.0)
  }
}
