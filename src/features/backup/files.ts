import { Directory, File, Paths } from 'expo-file-system';
import { getDocumentAsync } from 'expo-document-picker';
import { maxBytes } from './format';
export interface BackupFiles {
  read: () => Promise<string | null>;
  write: (text: string) => Promise<string>;
}
export const files: BackupFiles = {
  async read() {
    const picked = await getDocumentAsync({
      type: ['application/json', 'text/plain', 'application/octet-stream'],
      copyToCacheDirectory: true,
    });
    if (picked.canceled) return null;
    const file = new File(picked.assets[0].uri);
    try {
      if (!file.size || file.size > maxBytes) return '';
      return await file.text();
    } finally {
      try {
        if (file.uri.startsWith(Paths.cache.uri.replace(/\/$/, '') + '/')) file.delete();
      } catch {
        /* May already be gone. */
      }
    }
  },
  async write(text) {
    const dir = await Directory.pickDirectoryAsync();
    const file = dir.createFile('Inkall-' + Date.now() + '.json', 'application/json');
    await file.write(text);
    if ((await file.text()) !== text) throw Error();
    return file.name;
  },
};
