const { withDangerousMod } = require('expo/config-plugins');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { gunzipSync } = require('node:zlib');

// The npm lockfile pins the English OCR data. No model fetch on first scan.
module.exports = function withInkallOcr(config) {
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const compressed = require.resolve(
        '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
        { paths: [mod.modRequest.projectRoot] },
      );
      const data = gunzipSync(fs.readFileSync(compressed));
      const digest = createHash('sha256').update(data).digest('hex');
      if (
        digest !==
        '5dc5d8d640a212c9d6184921ba103b186f50e0fed9ee716c53e6b312b400d747'
      )
        throw Error(
          'Unexpected English OCR data. Check the pinned dependency.',
        );
      const dest = path.join(
        mod.modRequest.platformProjectRoot,
        'app/src/main/assets/tessdata',
      );
      fs.mkdirSync(dest, { recursive: true });
      fs.writeFileSync(path.join(dest, 'eng.traineddata'), data);
      return mod;
    },
  ]);
};
