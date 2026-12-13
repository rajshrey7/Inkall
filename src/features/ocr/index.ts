import type { AppErrorCode, Result } from '../../core';

type ReadCode = Extract<AppErrorCode, `OCR_${string}`>;
const messages: Record<ReadCode, string> = {
  OCR_FILE: 'The file is no longer available. Select it again from your phone.',
  OCR_PDF: 'Could not open the PDF. Choose an unlocked, undamaged copy.',
  OCR_IMAGE: 'This image could not be decoded. Try a JPEG or PNG screenshot.',
  OCR_PAGE:
    'This PDF page could not be opened. Select another page or import a screenshot.',
  OCR_MEMORY: 'Not enough memory. Crop the image or try a smaller page.',
  OCR_ENGINE:
    'Both offline text readers failed (OCR_ENGINE). You can still paste notes below.',
  OCR_EMPTY:
    'No text detected. Try a clear, well-lit photo of printed English text.',
  OCR_FAILED:
    'The Android reader did not respond (OCR_FAILED). Reopen Inkall and try again.',
};

type Failure = { error: string };
type TextReply = { text: string } | Failure;
type CountReply = { pages: string } | Failure;
export interface Reader {
  readImage(uri: string): Promise<TextReply>;
  pageCount(uri: string): Promise<CountReply>;
  readPage(uri: string, index: number): Promise<TextReply>;
}
function known(code: string): code is ReadCode {
  return Object.prototype.hasOwnProperty.call(messages, code);
}
export function readerMessage(code: AppErrorCode) {
  return messages[known(code) ? code : 'OCR_FAILED'];
}
function fail(code: string): Result<never> {
  return { ok: false, error: { code: known(code) ? code : 'OCR_FAILED' } };
}
export async function recognize(
  reader: Reader | null,
  uri: string,
  page?: number,
): Promise<Result<string>> {
  if (!reader) return fail('OCR_FAILED');
  if (page !== undefined && (!Number.isInteger(page) || page < 1))
    return fail('OCR_PAGE');
  try {
    const reply = await (page === undefined
      ? reader.readImage(uri)
      : reader.readPage(uri, page - 1));
    if ('error' in reply) return fail(reply.error);
    const text = reply.text.trim();
    return text ? { ok: true, value: text } : fail('OCR_EMPTY');
  } catch {
    return fail('OCR_FAILED');
  }
}
export async function countPages(
  reader: Reader | null,
  uri: string,
): Promise<Result<number>> {
  if (!reader) return fail('OCR_FAILED');
  try {
    const reply = await reader.pageCount(uri);
    if ('error' in reply) return fail(reply.error);
    const count = Number(reply.pages);
    return Number.isInteger(count) && count > 0
      ? { ok: true, value: count }
      : fail('OCR_PDF');
  } catch {
    return fail('OCR_FAILED');
  }
}
