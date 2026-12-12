const { test, expect, jest: runner } = require('@jest/globals');
const { recognize, countPages } = require('../src/features/ocr');
test('reads selected PDF page with zero-based index and trims OCR', async () => {
  const reader = {
    readPage: runner.fn(async () => '  Matter has mass. \n'),
    pageCount: async () => 5,
  };
  expect((await countPages(reader, 'file')).value).toBe(5);
  expect((await recognize(reader, 'file', 3)).value).toBe('Matter has mass.');
  expect(reader.readPage).toHaveBeenCalledWith('file', 2);
  expect((await recognize(reader, 'file', 0)).ok).toBe(false);
});
test('handles empty images, unavailable reader and protected PDFs', async () => {
  expect(
    (await recognize({ readImage: async () => '  ' }, 'image')).error.code,
  ).toBe('OCR_EMPTY');
  expect((await recognize(null, 'file')).error.code).toBe('OCR_FAILED');
  expect(
    (
      await countPages(
        {
          pageCount: async () => {
            throw Error();
          },
        },
        'file',
      )
    ).ok,
  ).toBe(false);
});
