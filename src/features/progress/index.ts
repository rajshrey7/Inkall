import { progressRepo } from '../../db';
import { summarize } from './calendar';

export const progressService = {
  setGoal: progressRepo.setGoal,
  async read() {
    const data = await progressRepo.read();
    if (!data.ok) return data;
    return {
      ok: true,
      value: summarize(data.value.days, data.value.goal, new Date()),
    } as const;
  },
};
