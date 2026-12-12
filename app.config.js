// Preserve the project link written by eas init on the developer's machine.
module.exports = ({config})=>({
 ...config,
 version:'0.0.2',
 android:{...config.android,versionCode:2,allowBackup:false,
 blockedPermissions:['android.permission.RECORD_AUDIO']},
 plugins:[...config.plugins,['expo-image-picker',{microphonePermission:false}]],
});
