const { test, expect } = require('@jest/globals');
const fs = require('node:fs');
const path = require('node:path');
const manifest = require('../package.json');
const { expo } = require('../app.json');

test('the native app boots through Expo Router with a home route', () => {
  expect(manifest.main).toBe('expo-router/entry');
  expect(expo.plugins).toContain('expo-router');
  for (const route of ['_layout.tsx', '(tabs)/index.tsx']) {
    expect(
      fs.existsSync(path.resolve(require('node:process').cwd(), 'app', route)),
    ).toBe(true);
  }
});
