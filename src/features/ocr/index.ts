import type { AppErrorCode, Result } from '../../core';

type ReadCode = Extract<AppErrorCode, `OCR_${string}`>;
const messages: Record<ReadCode, string> = {
  OCR_FILE: 'The file is no longer available. Select it again from your phone.',
  OCR_PDF: 'Could not open the PDF. Choose an unlocked, undamaged copy.',
  OCR_IMAGE: 'This image could not be decoded. Try a JPEG or PNG screenshot.',
  OCR_PAGE: 'This PDF page could not be opened. Select another page or import a screenshot.',
  OCR_MEMORY: 'Not enough memory. Crop the image or try a smaller page.',
  OCR_ENGINE: 'Both offline text readers failed (OCR_ENGINE). You can still paste notes below.',
  OCR_EMPTY: 'No text detected. Try a clear, well-lit photo of printed English text.',
  OCR_FAILED: 'The Android reader did not respond (OCR_FAILED). Reopen Inkall and try again.',
};

type Failure = { error: string };
type TextReply = { text: string } | Failure;
type CountReply = { pages: string } | Failure;
export interface Reader {
  readHandwriting?(uri: string, index: number): Promise<Scan | Failure>;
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
  if (page !== undefined && (!Number.isInteger(page) || page < 1)) return fail('OCR_PAGE');
  try {
    const reply = await (page === undefined ? reader.readImage(uri) : reader.readPage(uri, page - 1));
    if ('error' in reply) return fail(reply.error);
    const text = reply.text.trim();
    return text ? { ok: true, value: text } : fail('OCR_EMPTY');
  } catch {
    return fail('OCR_FAILED');
  }
}
export async function countPages(reader: Reader | null, uri: string): Promise<Result<number>> {
  if (!reader) return fail('OCR_FAILED');
  try {
    const reply = await reader.pageCount(uri);
    if ('error' in reply) return fail(reply.error);
    const count = Number(reply.pages);
    return Number.isInteger(count) && count > 0 ? { ok: true, value: count } : fail('OCR_PDF');
  } catch {
    return fail('OCR_FAILED');
  }
}

export interface Scan {
  original: string;
  enhanced: string;
  preview: string;
}

export async function handwriting(
  reader: Reader | null,
  uri: string,
  page?: number,
): Promise<Result<Scan>> {
  if (!reader?.readHandwriting) return fail('OCR_FAILED');
  if (page !== undefined && (!Number.isInteger(page) || page < 1)) return fail('OCR_PAGE');
  try {
    const result = await reader.readHandwriting(uri, page === undefined ? -1 : page - 1);
    if ('error' in result) return fail(result.error);
    const original = result.original.trim(),
      enhanced = result.enhanced.trim();
    if (!original && !enhanced && !result.preview) return fail('OCR_EMPTY');
    return {
      ok: true,
      value: { original, enhanced: original === enhanced ? '' : enhanced, preview: result.preview },
    };
  } catch {
    return fail('OCR_FAILED');
  }
}
