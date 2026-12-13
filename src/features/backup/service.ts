import type { Result } from '../../core';
import { backupRepo } from '../../db';
import { reminders } from '../reminders/service';
import { files } from './files';
export async function transfer(deckId?: string): Promise<Result<string>> {
  try {
    if (deckId) {
      const json = await backupRepo.exportJson(deckId);
      if (!json.ok) return json;
      return { ok: true, value: 'Saved ' + (await files.write(json.value)) };
    }
    const text = await files.read();
    if (text === null) return { ok: true, value: '' };
    const restored = await backupRepo.importJson(text);
    if (!restored.ok) return restored;
    void reminders();
    return { ok: true, value: 'Restored ' + restored.value.name };
  } catch (e) {
    return { ok: false, error: { code: /cancel|dismiss/i.test(String(e)) ? 'CANCELLED' : 'BACKUP_FILE' } };
  }
}
