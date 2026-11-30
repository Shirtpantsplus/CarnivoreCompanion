import webpush from 'web-push';
import { db } from './_shared.js';

function configurePush() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT = 'mailto:events@carnivorecompanion.com' } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) throw new Error('Push notifications are not configured.');
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

export async function sendToSubscribers(payload) {
  configurePush();
  const subscriptions = await db('cc_push_subscriptions?select=endpoint,subscription');
  const results = await Promise.allSettled(subscriptions.map(({ endpoint, subscription }) => webpush.sendNotification(subscription, JSON.stringify(payload)).catch(async (error) => {
    if ([404, 410].includes(error.statusCode)) await db(`cc_push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: 'DELETE' });
    throw error;
  })));
  return { sent: results.filter((result) => result.status === 'fulfilled').length, failed: results.filter((result) => result.status === 'rejected').length };
}

export function eventNotice(event, tag = 'event-announcement') {
  const date = new Date(event.starts_at);
  const place = [event.venue, event.city, event.region].filter(Boolean).join(' · ');
  return {
    title: `${event.event_type}: ${event.title}`,
    body: `${date.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone: event.time_zone || 'America/Chicago' })} · ${place}`,
    url: '/?tab=events',
    tag,
    eventId: event.id
  };
}

