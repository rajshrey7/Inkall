import type { Result } from '../../core';
import type { Job } from '../cloud/jobs';
import { request } from '../cloud/service';
import { handwriting, recognize, type Reader } from '../ocr';
type Pages = { text: string; next: number; issue: string };
export async function pages(
  reader: Reader | null,
  uri: string,
  start: number,
  end: number,
  job?: Job,
): Promise<Result<Pages>> {
  const lines: string[] = [];
  for (let i = start; i <= end; i++) {
    job?.status('Reading page ' + i + ' of ' + end);
    const result = await page(reader, uri, i, job);
    if (!result.ok) {
      if (!lines.length || result.error.code === 'CANCELLED') return result;
      return {
        ok: true,
        value: {
          text: lines.join('\n\n'),
          next: i,
          issue:
            'Stopped at page ' +
            i +
            '. Earlier pages are in your notes. Check your connection or quota and resume here.',
        },
      };
    }
    lines.push(result.value);
  }
  return { ok: true, value: { text: lines.join('\n\n'), next: end + 1, issue: '' } };
}
async function page(reader: Reader | null, uri: string, n: number, job?: Job): Promise<Result<string>> {
  if (!job) return recognize(reader, uri, n);
  const image = await handwriting(reader, uri, n);
  if (!image.ok) return image;
  if (job.signal.aborted) return { ok: false, error: { code: 'CANCELLED' } };
  const res = await request('read', image.value.preview, job.token, job.signal);
  return res.ok ? { ok: true, value: res.value.text } : res;
}
