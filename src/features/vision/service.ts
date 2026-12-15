import type { Result } from '../../core';
import { visionFiles } from '../models/visionDownload';

export type Point = { x: number; y: number };
export type Rect = [number, number, number, number];
export type Line = {
  spans?: Record<string, number[]>;
  visualHints?: { from: string; to: string }[];
  word?: string;
  letters?: number[];
  wordOptions?: string[];
  text: string;
  alternative: string;
  close?: string;
  detail?: string;
  draft?: string;
  changes?: import('./measurements').Choice[];
  readings?: string[];
  preview: string;
  uncertain: boolean;
  checked?: boolean;
};
export interface VisualReader {
  readVision(
    preview: string,
    region: number[],
    files: string[],
    job: string,
  ): Promise<{ rows: Line[] } | { error: string }>;
  stopVision(job: string): void;
}
export function selection(points: Point[]): Rect | undefined {
  if (!points.length) return [0, 0, 1, 1];
  if (points.length !== 2) return;
  const [a, b] = points;
  const rect: Rect = [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)];
  if (rect.every((n) => n >= 0 && n <= 1) && rect[2] - rect[0] >= 0.04 && rect[3] - rect[1] >= 0.01)
    return rect;
}
export function editLine(row: Line, text: string): Line {
  return { ...row, text, checked: false };
}
export function confirmed(rows: Line[]) {
  return rows
    .filter((r) => r.checked)
    .map((r) => r.text.trim())
    .filter(Boolean)
    .join('\n');
}
let sequence = 0;
export async function extract(
  reader: VisualReader,
  preview: string,
  region: Rect,
  single: boolean,
  signal: AbortSignal,
): Promise<Result<Line[]>> {
  const job = String(++sequence);
  const stop = () => reader.stopVision(job);
  const cancelled: Result<never> = { ok: false, error: { code: 'CANCELLED' } };
  try {
    const files = await visionFiles();
    if (signal.aborted) return cancelled;
    if (!files.ok) return files;
    signal.addEventListener('abort', stop);
    const result = await reader.readVision(preview, [...region, Number(single)], files.value, job);
    if (signal.aborted) return cancelled;
    if ('error' in result) {
      const code = result.error;
      switch (code) {
        case 'CANCELLED':
        case 'OCR_MEMORY':
        case 'AI_LIMIT':
        case 'OCR_EMPTY':
        case 'OCR_ENGINE':
          return { ok: false, error: { code } };
        default:
          return { ok: false, error: { code: 'OCR_FAILED' } };
      }
    }
    if (!result.rows.length) return { ok: false, error: { code: 'OCR_EMPTY' } };
    return { ok: true, value: result.rows.map((row) => ({ ...row, checked: false })) };
  } catch {
    return { ok: false, error: { code: signal.aborted ? 'CANCELLED' : 'OCR_FAILED' } };
  } finally {
    signal.removeEventListener('abort', stop);
  }
}
