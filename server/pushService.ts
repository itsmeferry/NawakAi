import crypto from 'node:crypto';
import { getEnv } from './config.ts';

export interface PushDeviceRegistration {
  userId: string;
  token: string;
  platform: 'android' | 'web';
  registeredAt: string;
}

export interface PushNotificationEntry {
  id: string;
  userId: string;
  title: string;
  body: string;
  targetRoute: string;
  deliveryMode: 'fcm-live' | 'queued-local';
  sentAt: string;
}

const deviceTokens = new Map<string, PushDeviceRegistration[]>();
const notificationHistory = new Map<string, PushNotificationEntry[]>();

export function registerPushDevice(params: {
  userId: string;
  token: string;
  platform: 'android' | 'web';
}): PushDeviceRegistration {
  const list = deviceTokens.get(params.userId) ?? [];
  const existing = list.find((d) => d.token === params.token);
  if (existing) {
    existing.registeredAt = new Date().toISOString();
    return existing;
  }
  const entry: PushDeviceRegistration = {
    userId: params.userId,
    token: params.token.trim().slice(0, 512),
    platform: params.platform,
    registeredAt: new Date().toISOString(),
  };
  list.push(entry);
  deviceTokens.set(params.userId, list);
  return entry;
}

export async function sendPushNotification(params: {
  userId: string;
  title: string;
  body: string;
  targetRoute?: string;
}): Promise<PushNotificationEntry> {
  const fcmServerKey = getEnv('FCM_SERVER_KEY', '');
  const devices = deviceTokens.get(params.userId) ?? [];
  let deliveryMode: PushNotificationEntry['deliveryMode'] = 'queued-local';

  if (fcmServerKey && devices.length > 0) {
    try {
      const res = await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `key=${fcmServerKey}`,
        },
        body: JSON.stringify({
          registration_ids: devices.map((d) => d.token),
          notification: {
            title: params.title.slice(0, 100),
            body: params.body.slice(0, 240),
          },
          data: { route: params.targetRoute || 'tasks' },
        }),
      });
      if (res.ok) deliveryMode = 'fcm-live';
    } catch {
      deliveryMode = 'queued-local';
    }
  }

  const record: PushNotificationEntry = {
    id: `ntf_${crypto.randomUUID().slice(0, 8)}`,
    userId: params.userId,
    title: params.title.slice(0, 100),
    body: params.body.slice(0, 240),
    targetRoute: params.targetRoute || 'tasks',
    deliveryMode,
    sentAt: new Date().toISOString(),
  };

  const history = notificationHistory.get(params.userId) ?? [];
  history.unshift(record);
  if (history.length > 50) history.length = 50;
  notificationHistory.set(params.userId, history);
  return record;
}

export function listNotificationHistory(userId: string): PushNotificationEntry[] {
  return notificationHistory.get(userId) ?? [];
}
