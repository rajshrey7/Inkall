/* global __dirname */
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readFileSync, readdirSync, rmSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { tmpdir } = require('node:os');
const { scoreScans } = require('../ocr');
const kotlin = process.env.KOTLIN_HOME;
const passes = ['raw', 'current', 'candidate'];

function invoke(executable, args, options = {}) {
  const child = spawnSync(executable, args, { encoding: 'utf8', timeout: 180000, ...options });
  if (child.error || child.status !== 0)
    throw Error(executable + ' failed. Check the prerequisites in research/ink/README.md.');
  return child.stdout;
}
function compile(dir) {
  const source = join(
    __dirname,
    '../../modules/inkall-reader/android/src/main/java/app/inkall/reader/Ink.kt',
  );
  const files = readdirSync(__dirname)
    .filter((f) => f.endsWith('.kt'))
    .map((f) => join(__dirname, f));
  const jar = join(dir, 'check.jar');
  const args = [source, ...files, '-include-runtime', '-d', jar];
  if (kotlin) {
    invoke(
      'java',
      [
        '-cp',
        join(kotlin, 'lib', '*'),
        'org.jetbrains.kotlin.cli.jvm.K2JVMCompiler',
        '-kotlin-home',
        kotlin,
        ...args,
      ],
      { stdio: 'inherit' },
    );
  } else invoke('kotlinc', args, { stdio: 'inherit' });
  return jar;
}

function scan(dir, id, pass) {
  const path = join(dir, id + '-' + pass + '.png');
  return invoke('tesseract', [path, 'stdout', '-l', 'eng', '--psm', '6'], {
    env: { ...process.env, OMP_THREAD_LIMIT: '1' },
  });
}

function report(dir, reference) {
  const ids = readdirSync(dir)
    .filter((f) => f.endsWith('-raw.png'))
    .map((f) => f.slice(0, -8))
    .sort();
  if (!ids.length) throw Error('No test pages');
  const totals = Object.fromEntries(passes.map((p) => [p, { chars: 0, words: 0 }]));
  const rows = ids.map((id) => {
    const row = { page: id };
    for (const pass of passes) {
      const transcript = scan(dir, id, pass);
      const [result] = scoreScans([{ reference, original: transcript, enhanced: transcript }]);
      totals[pass].chars += result.characterErrors;
      totals[pass].words += result.wordErrors;
      row[pass] = result.characterErrors + ' / ' + result.wordErrors;
    }
    return row;
  });
  console.log('Character / word edits per page. Lower is better.');
  console.table(rows);
  const [target] = scoreScans([{ reference, original: '', enhanced: '' }]);
  const rate = (n, divisor) => ((100 * n) / (ids.length * divisor)).toFixed(2) + '%';
  console.table(
    passes.map((pass) => ({
      pass,
      ...totals[pass],
      CER: rate(totals[pass].chars, target.characters),
      WER: rate(totals[pass].words, target.words),
    })),
  );
}

function main(dir, args) {
  const check = args[0] === '--pixels';
  const local = args[0] === '--local';
  const font = args[0] === '--font';
  if (args.length !== (check ? 1 : local ? 3 : font ? 2 : 0))
    throw Error('See research/ink/README.md for usage.');
  const reference = local ? readFileSync(args[2], 'utf8') : '';
  if (local && (!reference.trim() || reference.length > 5000)) throw Error('Invalid reference');
  const jar = compile(dir);
  const files = check
    ? []
    : local
      ? [dir, '--local', resolve(args[1])]
      : font
        ? [dir, resolve(args[1])]
        : [dir];
  const result = invoke('java', ['-Djava.awt.headless=true', '-jar', jar, ...files]);
  console.log(result.trim());
  if (check) return;
  console.log(local ? 'Local page, desktop OCR' : 'Synthetic pages, desktop OCR');
  report(dir, local ? reference : readFileSync(join(dir, 'reference.txt'), 'utf8'));
}
const dir = mkdtempSync(join(tmpdir(), 'inkall-pages-'));
try {
  main(dir, process.argv.slice(2));
} catch (error) {
  console.error(error.code ? 'Failed to read test inputs' : error.message);
  process.exitCode = 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
