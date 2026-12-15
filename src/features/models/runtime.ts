import type { LocalModel } from './index';
// Legacy research callers reach a controlled failure and fall back to local rules.
export const runtime: LocalModel = { complete: () => Promise.reject(Error('Local inference retired')) };
export async function completeStructured(...args: unknown[]): Promise<string> {
  void args;
  throw Error('Local inference retired');
}
