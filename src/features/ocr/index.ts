import type { Result } from '../../core';
export interface Reader {
  readImage(uri: string): Promise<string>;
  pageCount(uri: string): Promise<number>;
  readPage(uri: string, index: number): Promise<string>;
}
export async function recognize(
  reader: Reader | null,
  uri: string,
  page?: number,
): Promise<Result<string>> {
  try {
    if (
      !reader ||
      (page !== undefined && (!Number.isInteger(page) || page < 1))
    )
      return { ok: false, error: { code: 'OCR_FAILED' } };
    const text = (
      await (page === undefined
        ? reader.readImage(uri)
        : reader.readPage(uri, page - 1))
    ).trim();
    return text
      ? { ok: true, value: text }
      : { ok: false, error: { code: 'OCR_EMPTY' } };
  } catch {
    return { ok: false, error: { code: 'OCR_FAILED' } };
  }
}
export async function countPages(
  reader: Reader | null,
  uri: string,
): Promise<Result<number>> {
  try {
    const count = await reader?.pageCount(uri);
    if (!count || !Number.isInteger(count) || count < 1)
      return { ok: false, error: { code: 'OCR_FAILED' } };
    return { ok: true, value: count };
  } catch {
    return { ok: false, error: { code: 'OCR_FAILED' } };
  }
}
