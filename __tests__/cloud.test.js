/* global jest, afterEach, test, expect */
jest.mock('expo/virtual/env', () => ({ env: process.env }));
const original = process.env.EXPO_PUBLIC_INKALL_URL;
const network = global.fetch;
afterEach(() => {
  global.fetch = network;
  if (original === undefined) delete process.env.EXPO_PUBLIC_INKALL_URL;
  else process.env.EXPO_PUBLIC_INKALL_URL = original;
  jest.resetModules();
});
test('refuses insecure gateway without sending', async () => {
  process.env.EXPO_PUBLIC_INKALL_URL = 'http://example.org';
  global.fetch = jest.fn();
  const { request } = require('../src/features/cloud/service');
  expect((await request('read', 'image', 'token')).ok).toBe(false);
  expect(global.fetch).not.toHaveBeenCalled();
});
test('separate request payloads and invalid replies', async () => {
  process.env.EXPO_PUBLIC_INKALL_URL = 'https://example.org';
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce(Response.json({ text: '123' }))
    .mockResolvedValueOnce(Response.json({ cards: [] }));
  const { request } = require('../src/features/cloud/service');
  expect(await request('read', 'image', 'token')).toEqual({ ok: true, value: { text: '123' } });
  expect((await request('study', 'edited', 'token')).ok).toBe(false);
  expect(global.fetch.mock.calls.map(([url, init]) => [url, JSON.parse(init.body).value])).toEqual([
    ['https://example.org/read', 'image'],
    ['https://example.org/study', 'edited'],
  ]);
});
test('reads remaining gateway budget on cached or fresh responses', async () => {
  process.env.EXPO_PUBLIC_INKALL_URL = 'https://example.org';
  const usage = { day: '2026-12-16', remaining: 440, limit: 450 };
  global.fetch = jest
    .fn()
    .mockResolvedValue(
      Response.json({ text: 'ok' }, { headers: { 'X-Inkall-Usage': JSON.stringify(usage) } }),
    );
  const { request } = require('../src/features/cloud/service');
  const meter = require('../src/features/cloud/meter');
  const update = jest.spyOn(meter, 'setMeter');
  await request('read', 'image', 'token');
  expect(update).toHaveBeenCalledWith(usage);
});
