package app.inkall.reader

import java.awt.Color
import java.awt.Font
import java.awt.RenderingHints
import java.awt.image.BufferedImage
import java.io.File
import java.util.Random
import javax.imageio.ImageIO

private val lines = listOf(
  "A queue follows FIFO.",
  "The sample was heated for 25 minutes.",
  "A byte has 8 bits.",
  "Water boils at 100 C at sea level.",
  "The value is 9.8 and the sign is negative."
)

private const val width = 1100
private const val height = 440
private const val spacing = 80
private const val top = 65

private fun textMask(font: Font): BufferedImage {
  val image = BufferedImage(width, height, BufferedImage.TYPE_BYTE_GRAY)
  val canvas = image.createGraphics()
  try {
    canvas.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON)
    canvas.color = Color.WHITE
    canvas.font = font
    for ((i, line) in lines.withIndex()) {
      require(canvas.fontMetrics.stringWidth(line) < width - 80)
      canvas.drawString(line, 40, top + i * spacing)
    }
  } finally {
    canvas.dispose()
  }
  return image
}

private fun page(mask: BufferedImage, style: String): BufferedImage {
  val image = BufferedImage(width, height, BufferedImage.TYPE_INT_RGB)
  val random = Random(1337)
  val shade = style in listOf("shadow", "pencil", "mixed")
  val ruled = style in listOf("ruled", "mixed", "blue")
  val darkness = when (style) {
    "pencil", "mixed" -> 23
    "shadow" -> 48
    else -> 142
  }
  for (y in 0 until height) {
    for (x in 0 until width) {
      val noise = if (shade) random.nextInt(11) - 5 else 0
      val paper = if (shade) 150 + x * 65 / width + y * 24 / height + noise else 245
      val rule = ruled && (y - top + spacing + 2) % spacing < 3
      val ink = mask.raster.getSample(x, y, 0) * darkness / 255
      val gray = paper - ink
      val r = gray - if (rule) 40 else 0
      val g = gray - if (rule) 19 else 0
      val b = gray + if (style == "blue") ink / 2 else 0
      image.setRGB(x, y, (r.coerceAtLeast(0) shl 16) or (g.coerceAtLeast(0) shl 8) or b)
    }
  }
  return image
}

private fun compare(input: BufferedImage, dir: File, id: String) {
  val w = input.width
  val h = input.height
  val out = BufferedImage(w, h, BufferedImage.TYPE_INT_RGB)
  val read: (Int, IntArray) -> Unit = { y, row -> input.getRGB(0, y, w, 1, row, 0, w) }
  val write: (Int, IntArray) -> Unit = { y, row -> out.setRGB(0, y, w, 1, row, 0, w) }
  ImageIO.write(input, "png", File(dir, "$id-raw.png"))
  Ink(w, h).enhance(read, write)
  ImageIO.write(out, "png", File(dir, "$id-current.png"))
  NotebookInk(w, h).enhance(read, write)
  ImageIO.write(out, "png", File(dir, "$id-candidate.png"))
}

// Read metadata before decoding. Match the longest-edge limit of the Android path.
// Desktop inputs must already be upright, with one reference per crop.
private fun localPage(file: File): BufferedImage {
  ImageIO.createImageInputStream(file).use { input ->
    val reader = ImageIO.getImageReaders(input).next()
    try {
      reader.input = input
      require(reader.formatName.lowercase() in setOf("jpeg", "png"))
      val edge = maxOf(reader.getWidth(0), reader.getHeight(0))
      require(edge in 1..2600)
      return reader.read(0)
    } finally {
      reader.dispose()
    }
  }
}

fun main(args: Array<String>) {
  verifyPixels()
  if (args.isEmpty()) return
  val dir = File(args[0])
  if (args.size == 3 && args[1] == "--local") {
    compare(localPage(File(args[2])), dir, "scan")
    return
  }
  val fonts = mutableMapOf("print" to Font("SansSerif", Font.PLAIN, 44))
  if (args.size == 2) fonts["script"] = Font.createFont(Font.TRUETYPE_FONT, File(args[1])).deriveFont(54f)
  File(dir, "reference.txt").writeText(lines.joinToString("\n"))
  for ((name, font) in fonts) {
    val mask = textMask(font)
    for (style in listOf("clean", "shadow", "pencil", "ruled", "blue", "mixed")) {
      compare(page(mask, style), dir, "$name-$style")
    }
  }
}
