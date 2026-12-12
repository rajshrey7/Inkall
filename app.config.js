// Keep the local project link and Android application ID when upgrading.
module.exports = ({ config }) => ({
  ...config,
  version: '0.0.2',
  android: {
    ...config.android,
    versionCode: 2,
    allowBackup: false,
    blockedPermissions: [
      ...new Set([
        ...(config.android?.blockedPermissions ?? []),
        'android.permission.RECORD_AUDIO',
      ]),
    ],
  },
  plugins: [
    ...config.plugins.map((entry) =>
      Array.isArray(entry) && entry[0] === 'expo-build-properties'
        ? [
            entry[0],
            {
              ...entry[1],
              android: {
                ...entry[1].android,
                extraProguardRules: '-keep class com.rnllama.** { *; }',
              },
            },
          ]
        : entry,
    ),
    ['expo-image-picker', { microphonePermission: false }],
    './plugins/with-inkall-llama',
  ],
});
