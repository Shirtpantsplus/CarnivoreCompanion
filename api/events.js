import { db, eventPayload, getEvents, json, requestMethod, requireAdmin } from '../server/shared.js';
import { eventNotice, sendToSubscribers } from '../server/push.js';

export default async function handler(req, res) {
  if (!requestMethod(req, res, ['GET', 'POST', 'DELETE'])) return;
  try {
    if (req.method === 'GET') {
      if (req.headers.authorization && !requireAdmin(req)) return json(res, 401, { error: 'The event manager key is not valid.' });
      const admin = requireAdmin(req);
      return json(res, 200, { events: await getEvents(admin) });
    }
    if (!requireAdmin(req)) return json(res, 401, { error: 'Event manager access is required.' });

    if (req.method === 'POST') {
      let event;
      try { event = eventPayload(req.body || {}); }
      catch (error) { return json(res, 400, { error: error.message }); }
      const saved = await db('cc_events?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(event)
      });
      let notification = { sent: 0, failed: 0, configured: true };
      if (saved[0]?.published) {
        try { notification = { ...(await sendToSubscribers(eventNotice(saved[0]))), configured: true }; }
        catch (error) { console.error('Event saved, but push delivery failed:', error.message); notification = { sent: 0, failed: 0, configured: false }; }
      }
      return json(res, 200, { event: saved[0], events: await getEvents(true), notification });
    }

    const id = String(req.query?.id || '');
    if (!id) return json(res, 400, { error: 'An event id is required.' });
    await db(`cc_events?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    return json(res, 200, { events: await getEvents(true) });
  } catch (error) {
    console.error('Event API error:', error.message);
    return json(res, 503, { error: error.message || 'The event service is temporarily unavailable.' });
  }
}

