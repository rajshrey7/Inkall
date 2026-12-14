# Notebook image enhancement

This is a local experiment for one English notebook page at a time. It leaves the two Android readings in place. Only the benchmark uses desktop Java graphics and Tesseract. The candidate itself uses Kotlin integer arrays and the existing Android filter.

## How it works

1. Sample up to 48 scanlines for weak and strong green-channel edges. Skip extra contrast when the writing already has strong edges.
2. Detect long runs of pale blue pixels. Check the paper above and below before reducing the tint. Limit the correction to preserve darker strokes crossing the line.
3. Pass the rows through Inkall’s existing local background correction. When the sample indicated weak writing, boost faint strokes with support from neighboring ink.

Beyond the existing filter, four integer arrays hold 4 × width + 1 integers. At 2,600 pixels wide their payload is 41,604 bytes. This excludes JVM overhead, source and destination bitmaps, the original filter and OCR. The input must allow repeated row reads. No model download or network call is involved.

## Reproduction

Use Node 24, Java 21, the Kotlin JVM compiler and desktop Tesseract with English data. On Windows set KOTLIN_HOME to the Kotlin distribution root containing lib. On Unix you can alternatively put kotlinc on PATH. Use the following commands from the project root. The pixel checks need no Tesseract installation.

```bat
npm run evaluate:ink -- --pixels
npm run evaluate:ink
npm run evaluate:ink -- --font "D:\fonts\Caveat_400Regular.ttf"
npm run evaluate:ink -- --local "D:\private\page.png" "D:\private\reference.txt"
```

For local testing, crop one upright JPG or PNG to at most 2,600 pixels per side. Use a matching UTF-8 reference (1–5,000 UTF-16 code units). Keep both outside the checkout. The runner uses a temporary folder for page variants and removes it on normal success or error. A forced shutdown can leave temporary files. It reports aggregate differences without printing the transcript. No user scans are committed.

The default suite renders five English lines in six conditions. Providing a TrueType font adds the same six in that font. Use a font that fits the fixture. Each condition passes through desktop Tesseract with English and single-block layout. The current column uses the unmodified application Ink.kt. The candidate wraps that same code. The Android recognition engine, thumbnail, strip cropping and PDF renderer are outside this comparison.

## Interpretation

Errors are insertions, deletions and substitutions after normalizing Unicode and whitespace. Lower is better. All twelve variants reuse the same words. The experiment is useful for comparing image filters on controlled inputs. It cannot predict real handwriting accuracy, Android resource use or recognition quality across different writers. Test multiple independent writers, decimal points, formulas, skewed pages, underlines and weak pencil on actual phones before enabling this in the app. A long pale blue underline may resemble a notebook rule.

### Controlled run against dev 79d86f7

Java 21, Kotlin 2.2.21, Tesseract 5.5.0, Linux SansSerif and Caveat Regular. The same 156 reference characters and 33 words were rendered in each of 12 variants. Font and OCR data versions can change results.

| Input | Character edits | Character error rate | Word edits | Word error rate |
| --- | ---: | ---: | ---: | ---: |
| Original image | 839 | 44.82% | 208 | 52.53% |
| Existing filter | 114 | 6.09% | 73 | 18.43% |
| NotebookInk | 41 | 2.19% | 41 | 10.35% |

Three variants improved over the current filter and nine tied. The two with faint text, a lighting gradient and blue lines together account for 72 of the 73 fewer character edits. Clean script still had six errors. Both filters performed worse than the raw blue-pen script by one character. On the mixed script sample, Tesseract read 9.8 as 7.8 even with the new filter. Check quantities against the page.
