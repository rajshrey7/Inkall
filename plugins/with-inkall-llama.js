// llama.rn 0.11.5 ships the Android binaries in npm. Its Java bridge still
// calls the legacy CatalystInstance API, which can throw in bridgeless builds.
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');
module.exports = function withInkallLlama(config) {
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const root = path.dirname(
        require.resolve('llama.rn/package.json', {
          paths: [mod.modRequest.projectRoot],
        }),
      );
      const file = path.join(
        root,
        'android/src/main/java/com/rnllama/RNLlamaModule.java',
      );
      const original = fs.readFileSync(file, 'utf8');
      const patched = original.replace(
        'context.getCatalystInstance().getJSCallInvokerHolder()',
        'context.getJSCallInvokerHolder()',
      );
      if (!patched.includes('context.getJSCallInvokerHolder()'))
        throw Error('Review the llama.rn Android bridge for this version.');
      if (patched !== original) fs.writeFileSync(file, patched);
      return mod;
    },
  ]);
};
