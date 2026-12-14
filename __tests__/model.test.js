const { test, expect, jest: runner, beforeEach } = require('@jest/globals');
const { model } = require('../src/features/models');
const files = new Map();
runner.mock('expo-file-system', () => ({
  Paths: { document: 'doc', availableDiskSpace: 1000000000 },
  File: class File {
    constructor(dir, name) {
      this.uri = dir + '/' + name;
    }
    get exists() {
      return files.has(this.uri);
    }
    get size() {
      return files.get(this.uri)?.size ?? 0;
    }
    async digest() {
      return files.get(this.uri)?.sha;
    }
    delete() {
      files.delete(this.uri);
    }
    move(dest) {
      files.set(dest.uri, files.get(this.uri));
      this.delete();
      this.uri = dest.uri;
    }
    static downloadFileAsync = runner.fn();
  },
}));
const { File, Paths } = require('expo-file-system');
const {
  installed,
  installModel,
  removeModel,
  verifiedPath,
} = require('../src/features/models/download');
const partial = 'doc/inkall-model.part';
beforeEach(() => {
  files.clear();
  Paths.availableDiskSpace = 1000000000;
  File.downloadFileAsync.mockReset();
});
test('publishes only verified files, reports progress, and removes the installed model', async () => {
  const progress = runner.fn();
  File.downloadFileAsync.mockImplementation(async (url, temp, options) => {
    expect(url).toBe(model.url);
    files.set(temp.uri, model);
    options.onProgress({ bytesWritten: model.size / 2 });
  });
  expect((await installModel({ aborted: false }, progress)).ok).toBe(true);
  expect(progress).toHaveBeenCalledWith(50);
  expect(installed()).toBe(true);
  expect(files.has(partial)).toBe(false);
  const path = await verifiedPath();
  files.set(path, { ...model, sha: 'wrong' });
  await expect(verifiedPath()).rejects.toThrow('Invalid model');
  expect(removeModel().ok).toBe(true);
  expect(installed()).toBe(false);
});
test('cleans failed transfers and declines a download if disk space is low', async () => {
  File.downloadFileAsync.mockImplementation(async () =>
    files.set(partial, { ...model, sha: 'corrupt' }),
  );
  expect((await installModel({}, runner.fn())).error.code).toBe(
    'MODEL_INTEGRITY',
  );
  expect(files.size).toBe(0);
  File.downloadFileAsync.mockImplementation(async () => {
    files.set(partial, model);
    throw Error();
  });
  expect((await installModel({ aborted: true }, runner.fn())).error.code).toBe(
    'CANCELLED',
  );
  expect(files.size).toBe(0);
  Paths.availableDiskSpace = 0;
  expect((await installModel({}, runner.fn())).error.code).toBe('DISK_FULL');
  expect(File.downloadFileAsync).toHaveBeenCalledTimes(2);
});

const {
  assets,
  hasVision,
  installVision,
  removeVision,
  visionFiles,
} = require('../src/features/models/visionDownload');
const { extract } = require('../src/features/vision/service');

async function downloadReader() {
  File.downloadFileAsync.mockImplementation(async (url, file) => {
    const asset = assets.find((item) => item.url === url);
    files.set(file.uri, asset);
  });
  expect(
    (await installVision(new AbortController().signal, runner.fn())).ok,
  ).toBe(true);
}

test('both visual assets are pinned and verified before inference', async () => {
  expect(
    assets.reduce((sum, item) => sum + item.size, 0) + model.size,
  ).toBeLessThan(500000000);
  for (const item of assets)
    expect(item.url).toMatch(
      /^https:\/\/huggingface\.co\/PaddlePaddle\/en_PP-OCRv5_mobile_rec_onnx\/resolve\/[a-f0-9]{40}\//,
    );
  await downloadReader();
  expect(hasVision()).toBe(true);
  const paths = (await visionFiles()).value;
  expect(paths).toHaveLength(2);
  files.set(paths[1], { ...assets[1], sha: 'tampered' });
  const reader = { readVision: runner.fn() };
  const reply = await extract(
    reader,
    'page',
    [0, 0, 1, 1],
    false,
    new AbortController().signal,
  );
  expect(reply.error.code).toBe('MODEL_INTEGRITY');
  expect(reader.readVision).not.toHaveBeenCalled();
  expect(removeVision().ok).toBe(true);
  expect(files.size).toBe(0);
});

test('interrupted or corrupt downloads never publish a partial visual pack', async () => {
  File.downloadFileAsync.mockImplementation(async (url, file) => {
    files.set(
      file.uri,
      url === assets[0].url ? assets[0] : { ...assets[1], sha: 'bad' },
    );
  });
  const result = await installVision(new AbortController().signal, runner.fn());
  expect(result.error.code).toBe('MODEL_INTEGRITY');
  expect(files.size).toBe(0);
  const ctl = new AbortController();
  ctl.abort();
  expect((await installVision(ctl.signal, runner.fn())).error.code).toBe(
    'CANCELLED',
  );
  Paths.availableDiskSpace = 50;
  expect((await installVision({}, runner.fn())).error.code).toBe('DISK_FULL');
  expect(File.downloadFileAsync).toHaveBeenCalledTimes(2);
});

test('a cancelled visual scan drops late replies and signals only the active job', async () => {
  await downloadReader();
  const ctl = new AbortController();
  const reader = {
    stopVision: runner.fn(),
    readVision: runner.fn(async () => {
      ctl.abort();
      return { rows: [{ text: 'late' }] };
    }),
  };
  const result = await extract(reader, 'page', [0, 0, 1, 1], true, ctl.signal);
  expect(result.error.code).toBe('CANCELLED');
  const args = reader.readVision.mock.calls[0];
  expect(args[1]).toEqual([0, 0, 1, 1, 1]);
  expect(reader.stopVision).toHaveBeenCalledWith(args[3]);
});

test('visual results start unchecked and never leak native exceptions', async () => {
  await downloadReader();
  const scan = (reply) =>
    extract(
      { readVision: async () => reply },
      'page',
      [0, 0, 1, 1],
      false,
      new AbortController().signal,
    );
  expect(
    (await scan({ rows: [{ checked: true, text: 'test' }] })).value[0].checked,
  ).toBe(false);
  expect((await scan({ error: 'secret path' })).error.code).toBe('OCR_FAILED');
  expect((await scan({ rows: [] })).error.code).toBe('OCR_EMPTY');
  expect((await scan({ error: 'AI_LIMIT' })).error.code).toBe('AI_LIMIT');
});
