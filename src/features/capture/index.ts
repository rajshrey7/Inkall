import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import type { Result } from '../../core';

export type InputKind = 'camera' | 'image' | 'pdf';
export interface Source {
  uri: string;
  kind: InputKind;
}
export async function pick(kind: InputKind): Promise<Result<Source | null>> {
  try {
    if (
      kind === 'camera' &&
      !(await ImagePicker.requestCameraPermissionsAsync()).granted
    ) {
      return { ok: false, error: { code: 'CAMERA_DENIED' } };
    }
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 1,
    };
    const result =
      kind === 'pdf'
        ? await DocumentPicker.getDocumentAsync({
            type: 'application/pdf',
            copyToCacheDirectory: true,
          })
        : kind === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);
    return {
      ok: true,
      value: result.canceled ? null : { uri: result.assets[0].uri, kind },
    };
  } catch {
    return { ok: false, error: { code: 'PICK_FAILED' } };
  }
}

// Delete only temporary picker copies, never the user's original.
export function discard(source: Source) {
  try {
    const file = new File(source.uri);
    if (
      file.uri.startsWith(Paths.cache.uri.replace(/\/$/, '') + '/') &&
      file.exists
    )
      file.delete();
  } catch {
    /* Android can evict cache files independently. */
  }
}
