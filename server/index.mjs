import { budget } from './budget.mjs';
import { Buffer } from 'node:buffer';
import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { generate, validateModel } from './provider.mjs';

async function input(req, kind) {
  if (req.headers['content-type'] !== 'application/json') return;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4200000) return;
    chunks.push(chunk);
  }
  const { value, limit = 20, exclude = [] } = JSON.parse(Buffer.concat(chunks).toString());
  if (kind === 'quiz') {
    if (!Array.isArray(value) || !value.length || value.length > 10) return;
    if (
      !value.every((c) =>
        [c.front, c.back].every((v) => typeof v === 'string' && v.trim() && v.length <= 500),
      )
    )
      return;
    return { value: value.map(({ front, back }) => ({ front, back })) };
  }
  if (typeof value !== 'string') return;
  if (kind === 'read')
    return value.length <= 4000000 && /^\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(value) ? { value } : null;
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 20 ||
    !Array.isArray(exclude) ||
    exclude.length > 100 ||
    exclude.some((v) => typeof v !== 'string' || v.length > 350)
  )
    return;
  return value.length <= 16000 && value.trim() && !value.includes('[?]') ? { value, limit, exclude } : null;
}
export function gateway(token, key, send, meter = budget()) {
  token = token?.trim();
  key = key?.trim();
  if (!token) throw Error('Missing INKALL_TOKEN in service environment');
  if (!key) throw Error('Missing GEMINI_API_KEY in service environment');
  if (key === token) throw Error('INKALL_TOKEN must differ from GEMINI_API_KEY');
  if (!/^[a-zA-Z0-9_-]{32,128}$/.test(token))
    throw Error('Invalid INKALL_TOKEN. Paste only the generated value without quotes or variable name.');
  if (/^(GEMINI_API_KEY\s*=|["'])|\s|["']$/.test(key))
    throw Error('Invalid GEMINI_API_KEY. Paste only the value without quotes or variable name.');
  validateModel(process.env.GEMINI_MODEL);
  const expected = Buffer.from('Bearer ' + token);
  return createServer(async (req, res) => {
    const reply = (status, data = {}) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    };
    const auth = Buffer.from(req.headers.authorization ?? '');
    if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) return reply(401);
    if (req.method === 'GET' && req.url === '/usage') return reply(200, meter.usage());
    if (req.method !== 'POST' || !['/read', '/study', '/quiz'].includes(req.url)) return reply(404);
    const kind = req.url.slice(1);
    const value = await input(req, kind).catch(() => null);
    if (!value) return reply(400);
    try {
      const output = await meter.run(kind, value, () => generate(kind, value.value, key, send, value));
      res.setHeader('X-Inkall-Usage', JSON.stringify(meter.usage()));
      reply(200, output);
    } catch (error) {
      reply(error.status === 429 || error.message === 'HTTP 429' ? 429 : 502, { usage: meter.usage() });
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  gateway(
    process.env.INKALL_TOKEN,
    process.env.GEMINI_API_KEY,
    fetch,
    budget({ path: process.env.INKALL_USAGE_PATH || '/tmp/inkall-usage.json' }),
  ).listen(Number(process.env.PORT || 8080), process.env.HOST || '127.0.0.1');
