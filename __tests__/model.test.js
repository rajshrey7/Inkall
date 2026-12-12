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
