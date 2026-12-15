// Keep the local project link and Android application ID when upgrading.
module.exports = ({ config }) => ({
  ...config,
  version: '0.0.13',
  android: {
    ...config.android,
    versionCode: 13,
    allowBackup: false,
    blockedPermissions: [
      ...new Set([
        ...(config.android?.blockedPermissions ?? []),
        'android.permission.RECORD_AUDIO',
      ]),
    ],
  },
  plugins: [
    'expo-notifications',
    ...config.plugins.map((entry) =>
      Array.isArray(entry) && entry[0] === 'expo-build-properties'
        ? [
            entry[0],
            {
              ...entry[1],
              android: {
                ...entry[1].android,
                extraProguardRules: [
                  '-keep class ai.onnxruntime.** { *; }',
                  '-keep class com.rnllama.** { *; }',
                  '-keep class com.googlecode.tesseract.android.** { *; }',
                  '-keep class com.googlecode.leptonica.android.** { *; }',
                  '-keep class com.google.mlkit.** implements com.google.firebase.components.ComponentRegistrar { *; }',
                  '-keep class com.google.android.gms.internal.mlkit_vision_text_bundled_common.** { *; }',
                ].join('\n'),
              },
            },
          ]
        : entry,
    ),
    ['expo-image-picker', { microphonePermission: false }],
    './plugins/with-inkall-llama',
    './plugins/with-inkall-ocr',
  ],
});
