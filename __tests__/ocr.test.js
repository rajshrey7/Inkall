const { test, expect, jest: runner } = require('@jest/globals');
const { recognize, countPages, readerMessage } = require('../src/features/ocr');
test('reads selected PDF page with zero-based index and trims the native response', async () => {
  const reader = {
    readPage: runner.fn(async () => ({ text: '  Matter has mass. \n' })),
    pageCount: async () => ({ pages: '5' }),
  };
  expect((await countPages(reader, 'file')).value).toBe(5);
  expect((await recognize(reader, 'file', 3)).value).toBe('Matter has mass.');
  expect(reader.readPage).toHaveBeenCalledWith('file', 2);
  for (const bad of [0, -1, 1.5, NaN])
    expect((await recognize(reader, 'file', bad)).error.code).toBe('OCR_PAGE');
  expect(reader.readPage).toHaveBeenCalledTimes(1);
});
test('reads an image and preserves line breaks when the alternate reader succeeds', async () => {
  const reader = {
    readImage: async () => ({ text: '  Stack: LIFO\nQueue: FIFO\n' }),
  };
  expect(await recognize(reader, 'image')).toEqual({
    ok: true,
    value: 'Stack: LIFO\nQueue: FIFO',
  });
});
test('gives distinct recovery messages for missing files, bad images and failed recognition', async () => {
  const cases = ['OCR_EMPTY', 'OCR_FILE', 'OCR_PDF', 'OCR_PAGE', 'OCR_IMAGE', 'OCR_ENGINE', 'OCR_MEMORY'];
  for (const code of cases) {
    const reader = { readImage: async () => ({ error: code }) };
    expect((await recognize(reader, 'image')).error.code).toBe(code);
  }
  expect(new Set(cases.map(readerMessage)).size).toBe(cases.length);
  expect((await countPages({ pageCount: async () => ({ error: 'OCR_PDF' }) }, 'uri')).error.code).toBe(
    'OCR_PDF',
  );
  expect((await countPages({ pageCount: async () => ({ pages: '0' }) }, 'uri')).error.code).toBe('OCR_PDF');
  expect((await recognize({ readImage: async () => ({ text: '  ' }) }, 'image')).error.code).toBe(
    'OCR_EMPTY',
  );
});
test('does not expose native exception messages or private file names', async () => {
  const bad = {
    readImage: async () => ({ error: 'private-image.png' }),
    pageCount: async () => {
      throw Error('name.pdf');
    },
  };
  const generic = { ok: false, error: { code: 'OCR_FAILED' } };
  expect(await recognize(bad, 'uri')).toEqual(generic);
  expect(await countPages(bad, 'uri')).toEqual(generic);
  expect(await recognize(null, 'file')).toEqual(generic);
});

test('handwriting compares independent passes and uses the selected PDF page', async () => {
  const { handwriting } = require('../src/features/ocr');
  const reader = {
    readHandwriting: runner.fn(async () => ({
      original: ' bad scan ',
      enhanced: ' Better\ntext ',
      preview: 'data',
    })),
  };
  expect((await handwriting(reader, 'photo')).value).toEqual({
    original: 'bad scan',
    enhanced: 'Better\ntext',
    preview: 'data',
  });
  expect(reader.readHandwriting).toHaveBeenCalledWith('photo', -1);
  await handwriting(reader, 'pdf', 3);
  expect(reader.readHandwriting).toHaveBeenCalledWith('pdf', 2);
  expect((await handwriting(reader, 'pdf', 0)).error.code).toBe('OCR_PAGE');
  expect(reader.readHandwriting).toHaveBeenCalledTimes(2);
});
test('identical readings show one result, a blank scan still allows manual correction', async () => {
  const { handwriting } = require('../src/features/ocr');
  const read = async (text) =>
    handwriting(
      { readHandwriting: async () => ({ original: text, enhanced: text, preview: 'image' }) },
      'photo',
    );
  expect((await read('Two')).value.enhanced).toBe('');
  expect((await read('')).value.preview).toBe('image');
  expect((await handwriting({}, 'photo')).error.code).toBe('OCR_FAILED');
});
