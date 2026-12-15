import { generate, model, validateModel } from './provider.mjs';
import { gateway } from './index.mjs';
try {
  process.loadEnvFile(new URL('./.env', import.meta.url));
  validateModel(process.env.GEMINI_MODEL);
  const key = process.env.GEMINI_API_KEY;
  if (!key || key.startsWith('PASTE_')) throw Error();
  gateway(process.env.INKALL_TOKEN, key);
  console.log('Checking ' + model + ' with one sample request.');
  await generate(
    'study',
    'Earth orbits the Sun. Mars has two moons. Jupiter is the largest planet in the solar system.',
    key,
  );
  console.log('PASS ' + model + ' returned a validated study card.');
} catch (error) {
  const status = /^HTTP [0-9]{3}$/.test(error.message) ? error.message : '';
  console.error(
    'Check failed. ' +
      status +
      ' Check server/.env, Node 24, connectivity and Gemini quota. No secrets printed.',
  );
  process.exitCode = 1;
}
