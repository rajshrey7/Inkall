package app.inkall.reader

import java.io.File
import java.util.Base64
import javax.imageio.ImageIO

// Desktop harness. Supply a previously rendered selection, never a transcript.
private fun loadSelection(file: File): InkLines {
  val image = ImageIO.read(file)
  val w = image.width
  val h = image.height
  require(w in 1..1800 && h in 1..1800)
  val pixels = ByteArray(w*h) { i ->
    val p = image.getRGB(i%w,i/w)
    ((77*((p shr 16) and 255) + 150*((p shr 8) and 255) + 29*(p and 255)) shr 8).toByte()
  }
  return InkLines(w,h,pixels)
}

fun main(args: Array<String>) {
  require(args.size == 3)
  val page = loadSelection(File(args[2]))
  val bands = page.find(false)
  if (bands.size !in 1..40) return
  VisualModel.run(listOf(File(args[0]),File(args[1]))) { model ->
    for (b in bands) {
      val r = model.read(page.pixels(b),b.w,b.h) {}
      print(r.spans.entries.joinToString(";"){it.key+"="+it.value.joinToString(",")}+"\t")
      println(listOf(r.text,r.alternative,r.close,r.detail).joinToString("\t") {
        Base64.getEncoder().encodeToString(it.toByteArray())
      })
    }
  }
}
