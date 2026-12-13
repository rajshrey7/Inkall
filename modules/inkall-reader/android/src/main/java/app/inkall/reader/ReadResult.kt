package app.inkall.reader

import java.io.FileNotFoundException
import java.util.concurrent.CancellationException

// Send only a short diagnostic or the extracted text across the bridge.
internal typealias ReadResult = Map<String, String>

internal fun readSafely(failure: String, work: () -> ReadResult): ReadResult =
  try {
    work()
  } catch (e: CancellationException) {
    throw e
  } catch (_: FileNotFoundException) {
    mapOf("error" to "OCR_FILE")
  } catch (_: OutOfMemoryError) {
    mapOf("error" to "OCR_MEMORY")
  } catch (_: LinkageError) {
    mapOf("error" to failure)
  } catch (_: Exception) {
    mapOf("error" to failure)
  }

private fun attempt(read: () -> String): ReadResult =
  readSafely("OCR_ENGINE") { mapOf("text" to read().trim()) }

internal fun readWithFallback(primary: () -> String, backup: () -> String): ReadResult {
  val first = attempt(primary)
  if (!first["text"].isNullOrEmpty()) return first
  val second = attempt(backup)
  if (!second["text"].isNullOrEmpty()) return second
  if (first["error"] == "OCR_MEMORY" || second["error"] == "OCR_MEMORY")
    return mapOf("error" to "OCR_MEMORY")
  // If either engine ran normally but found no text, suggest a clearer scan.
  return if (first.containsKey("text") || second.containsKey("text"))
    mapOf("error" to "OCR_EMPTY")
  else mapOf("error" to "OCR_ENGINE")
}
