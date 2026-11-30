import { db, json, requestMethod } from '../server/shared.js';
import { eventNotice, sendToSubscribers } from '../server/push.js';

export default async function handler(req, res) {
  if (!requestMethod(req, res, ['GET'])) return;
  const expected = process.env.CRON_SECRET;
  const supplied = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!expected || supplied !== expected) return json(res, 401, { error: 'Unauthorized.' });
  try {
    const now = new Date();
    const until = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const timeWindow = encodeURIComponent(`(starts_at.gt.${now.toISOString()},starts_at.lte.${until.toISOString()})`);
    const events = await db(`cc_events?select=*&published=eq.true&reminder_sent_at=is.null&and=${timeWindow}`);
    let sent = 0;
    for (const event of events) {
      await sendToSubscribers(eventNotice(event, `event-reminder-${event.id}`));
      await db(`cc_events?id=eq.${encodeURIComponent(event.id)}`, { method: 'PATCH', body: JSON.stringify({ reminder_sent_at: new Date().toISOString() }) });
      sent += 1;
    }
    return json(res, 200, { sent });
  } catch (error) {
    console.error('Event reminder error:', error.message);
    return json(res, 503, { error: error.message || 'Could not send event reminders.' });
  }
}

