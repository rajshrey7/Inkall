import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
const day = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const limited = () => Object.assign(Error('Quota'), { status: 429 });
export function budget({
  path,
  now = Date.now,
  limit = 450,
  rpm = 12,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
} = {}) {
  let state =
    path && existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { day: '', used: 0, starts: [] };
  let active = 0,
    blocked = 0;
  const waiting = [],
    cache = new Map(),
    pending = new Map();
  function usage() {
    const time = now(),
      date = day.format(time);
    if (state.day !== date) {
      state.day = date;
      state.used = 0;
    }
    state.starts = state.starts.filter((t) => t > time - 60000);
    return { day: date, used: state.used, limit, remaining: Math.max(0, limit - state.used) };
  }
  function reserve() {
    state.used++;
    state.starts.push(now());
    if (path) {
      writeFileSync(path + '.new', JSON.stringify(state), { mode: 0o600 });
      renameSync(path + '.new', path);
    }
  }
  async function slot(start) {
    while (true) {
      if (!usage().remaining || now() - start > 75000) throw limited();
      const delay = Math.max(
        blocked - now(),
        state.starts.length >= rpm ? state.starts[0] + 60000 - now() : 0,
      );
      if (delay <= 0) {
        reserve();
        return;
      }
      if (delay + now() - start > 75000) throw limited();
      await sleep(delay + 10);
    }
  }
  async function processJob(item) {
    try {
      await slot(item.start);
      const data = await item.work();
      if (cache.size >= 32) cache.delete(cache.keys().next().value);
      const entry = { data, until: now() + 600000 };
      cache.set(item.id, entry);
      setTimeout(() => {
        if (cache.get(item.id) === entry) cache.delete(item.id);
      }, 600000).unref();
      item.resolve(data);
    } catch (e) {
      if (e.message === 'HTTP 429') blocked = now() + 60000;
      item.reject(e);
    } finally {
      active--;
      pending.delete(item.id);
      pump();
    }
  }
  function pump() {
    while (active < 2 && waiting.length) {
      active++;
      void processJob(waiting.shift());
    }
  }
  function run(kind, body, work) {
    const id = createHash('sha256')
      .update(kind + JSON.stringify(body))
      .digest('hex');
    const hit = cache.get(id);
    if (hit && hit.until > now()) return Promise.resolve(hit.data);
    if (pending.has(id)) return pending.get(id);
    if (waiting.length >= 8 || !usage().remaining) return Promise.reject(limited());
    const result = new Promise((resolve, reject) =>
      waiting.push({ id, work, start: now(), resolve, reject }),
    );
    pending.set(id, result);
    pump();
    return result;
  }
  return { usage, run };
}
