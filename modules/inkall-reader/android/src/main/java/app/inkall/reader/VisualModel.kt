package app.inkall.reader

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import java.io.File
import java.nio.FloatBuffer

internal data class Reading(val text: String, val score: Float, val uncertain: Boolean, val letters: List<Double> = emptyList())
internal data class Choices(val text: String, val alternative: String, val uncertain: Boolean, val close: String = "", val detail: String = "", val word: String = "", val letters: List<Double> = emptyList())

// Use the pinned English alphabet. Only explicit single-strip selections
// may send the first pass's bounded CTC evidence to the word suggestion UI.
internal fun letterScores(scores: FloatBuffer, labels: List<String>): List<Double> {
  if (labels.size != 438 || labels[11] != "A" || labels[37] != "a") return emptyList()
  val steps = scores.remaining() / labels.size
  if (steps !in 1..80 || scores.remaining() % labels.size != 0) return emptyList()
  val start = scores.position()
  return List(steps * 27) { i ->
    val base = start + i / 27 * labels.size
    val c = i % 27
    if (c == 0) scores[base].toDouble()
    else (scores[base+10+c] + scores[base+36+c]).toDouble()
  }
}

// Collapse consecutive labels before discarding CTC blanks. A blank separates repeated digits.
internal fun decode(scores: FloatBuffer, labels: List<String>): Reading {
  val row = FloatArray(labels.size)
  val text = StringBuilder()
  var previous = 0
  var weak = false
  var total = 0f
  var count = 0
  while (scores.hasRemaining()) {
    scores.get(row)
    var best = 0
    for (i in row.indices) if (row[i] > row[best]) best = i
    if (best != 0 && best != previous) {
      text.append(labels[best])
      total += row[best]
      count++
      if (row[best] < 0.6f) weak = true
    }
    previous = best
  }
  return Reading(text.toString().trim(), total / maxOf(count, 1), weak || text.isBlank())
}

internal fun choose(a: Reading, b: Reading): Choices {
  // Penalize omitted characters. Keep both readings intact, especially measurements.
  val longest = maxOf(1, a.text.length, b.text.length)
  fun rank(r: Reading) = r.score + 0.45f * r.text.length / longest
  val (first, second) = if (rank(b) > rank(a)) b to a else a to b
  val differs = first.text != second.text
  return Choices(first.text, if (differs) second.text else "", differs || first.uncertain || second.uncertain)
}

// Only the single-character list at the end of this exact hash-pinned model config.
internal fun alphabet(config: String): List<String> {
  val entries = config.substringAfter("  character_dict:\n", "").trimEnd().lines().map {
    require(it.startsWith("  - "))
    it.drop(4).removeSurrounding("'").replace("''", "'").also { label -> require(label.codePointCount(0, label.length) == 1) }
  }
  require(entries.size == 436)
  return listOf("") + entries + " "
}

internal class VisualModel private constructor(
  private val session: OrtSession, private val labels: List<String>
) {
  companion object {
    private val env by lazy { OrtEnvironment.getEnvironment() }

    fun <T> run(files: List<File>, block: (VisualModel) -> T): T {
      val labels = alphabet(files[1].readText())
      OrtSession.SessionOptions().use { options ->
        options.setIntraOpNumThreads(2)
        options.setInterOpNumThreads(1)
        options.setMemoryPatternOptimization(false)
        options.setCPUArenaAllocator(false)
        env.createSession(files[0].path, options).use { session ->
          return block(VisualModel(session, labels))
        }
      }
    }
  }

  fun read(pixels: ByteArray, w: Int, h: Int, single: Boolean = false, checkStop: () -> Unit): Choices {
    checkStop()
    val plain = predict(modelInput(pixels, w, h, false), single)
    checkStop()
    val enhanced = predict(modelInput(pixels, w, h, true))
    val ranked = choose(plain, enhanced)
    checkStop()
    val close = predict(closeInput(pixels, w, h))
    checkStop()
    val detail = Detail(pixels,w,h).input()?.let { predict(it).text }.orEmpty()
    return ranked.copy(word = if (plain.letters.isEmpty()) "" else plain.text, letters = plain.letters,
      close = close.text, detail = detail, uncertain = ranked.uncertain ||
      close.text != ranked.text || (detail.isNotBlank() && detail != ranked.text))
  }

  private fun predict(input: FloatArray, single: Boolean = false): Reading {
    val shape = longArrayOf(1, 3, 48, input.size.toLong() / 144)
    OnnxTensor.createTensor(env, FloatBuffer.wrap(input), shape).use { image ->
      session.run(mapOf(session.inputNames.single() to image)).use { outputs ->
        val output = outputs[0] as OnnxTensor
        require(output.info.shape.last() == labels.size.toLong())
        val buffer = output.floatBuffer
        val result = decode(buffer.duplicate(), labels)
        if (!single || !result.text.matches(Regex("[a-zA-Z]{4,22}"))) return result
        return result.copy(letters = letterScores(buffer, labels))
      }
    }
  }
}
