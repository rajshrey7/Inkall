import { AndroidImportance } from 'expo-notifications';
import * as N from 'expo-notifications';
import type { LocalAlarms } from './schedule';
const channelId = 'inkall-revision';
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
export const alarms: LocalAlarms = {
  async allow(ask) {
    await N.setNotificationChannelAsync(channelId, {
      name: 'Study reminders',
      importance: AndroidImportance.DEFAULT,
    });
    let status = await N.getPermissionsAsync();
    if (!status.granted && ask && status.canAskAgain) status = await N.requestPermissionsAsync();
    return (
      status.granted &&
      (await N.getNotificationChannelAsync(channelId))?.importance !== AndroidImportance.NONE
    );
  },
  list: async () => (await N.getAllScheduledNotificationsAsync()).map((n) => n.identifier),
  cancel: (id) => N.cancelScheduledNotificationAsync(id),
  async add(a) {
    const daily = 'minute' in a;
    await N.scheduleNotificationAsync({
      identifier: a.id,
      content: {
        title: daily ? 'Time to study' : 'Two days to go',
        body: daily
          ? 'Open Inkall for your daily review.'
          : 'Check your revision plan for the final 48 hours.',
      },
      trigger: daily
        ? {
            type: N.SchedulableTriggerInputTypes.DAILY,
            hour: Math.floor(a.minute / 60),
            minute: a.minute % 60,
            channelId,
          }
        : { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(a.when), channelId },
    });
  },
};
