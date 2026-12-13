package app.inkall.reader

import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.FileNotFoundException
import java.util.concurrent.TimeoutException

class ReadResultTest {
  @Test fun primarySuccessSkipsBackup() {
    var called = false
    val result = readWithFallback({ " primary " }, { called = true; "backup" })
    assertEquals("primary", result["text"])
    assertEquals(false, called)
  }

  @Test fun fallbackRecoversBlankFailedTimedOutAndUnlinkedReaders() {
    val failures = listOf<() -> String>(
      { "   " }, { error("device") }, { throw TimeoutException() }, { throw UnsatisfiedLinkError() }
    )
    for (failure in failures) {
      val result = readWithFallback(failure) { " Stack: LIFO\nQueue: FIFO " }
      assertEquals("Stack: LIFO\nQueue: FIFO", result["text"])
    }
  }

  @Test fun readerFailureAndNoTextRemainDistinct() {
    assertEquals("OCR_EMPTY", readWithFallback({ "" }, { "" })["error"])
    assertEquals("OCR_ENGINE", readWithFallback({ error("first") }, { error("backup") })["error"])
    assertEquals("OCR_MEMORY", readWithFallback({ throw OutOfMemoryError() }, { "" })["error"])
    assertEquals("OCR_FILE", readSafely("OCR_PAGE") { throw FileNotFoundException("sensitive") }["error"])
  }
}
