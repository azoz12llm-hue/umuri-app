import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const isNative = () => Capacitor.isNativePlatform();

async function ensurePermission(): Promise<boolean> {
  if (!isNative()) return true;
  try {
    const status = await LocalNotifications.checkPermissions();
    if (status.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  } catch {
    return false;
  }
}

export const notifications = {
  async schedulePrepAlerts(bedtimeDate: Date, departureDate: Date): Promise<boolean> {
    const granted = await ensurePermission();
    if (!granted) return false;
    if (!isNative()) return true;

    const now = Date.now();
    const bedtimeAlert = new Date(bedtimeDate.getTime() - 30 * 60 * 1000);
    const departureAlert = new Date(departureDate.getTime() - 15 * 60 * 1000);

    const list = [];
    if (bedtimeAlert.getTime() > now + 15000) {
      list.push({
        id: 1001,
        title: 'أموري — وقت النوم يقترب',
        body: 'متبقي 30 دقيقة على موعد النوم المقترح لضمان دورات نوم كاملة.',
        schedule: { at: bedtimeAlert },
      });
    }
    if (departureAlert.getTime() > now + 15000) {
      list.push({
        id: 1002,
        title: 'أموري — الاستعداد للانطلاق',
        body: 'متبقي 15 دقيقة على موعد المغادرة المحسوب.',
        schedule: { at: departureAlert },
      });
    }

    try {
      await LocalNotifications.cancel({ notifications: [{ id: 1001 }, { id: 1002 }] });
      if (list.length > 0) {
        await LocalNotifications.schedule({ notifications: list });
      }
      return true;
    } catch {
      return false;
    }
  },

  async scheduleFinanceAlert(id: number, title: string, body: string, at: Date): Promise<boolean> {
    const granted = await ensurePermission();
    if (!granted) return false;
    if (!isNative()) return true;

    try {
      await LocalNotifications.cancel({ notifications: [{ id }] });
      await LocalNotifications.schedule({
        notifications: [{ id, title, body, schedule: { at } }],
      });
      return true;
    } catch {
      return false;
    }
  },
};
