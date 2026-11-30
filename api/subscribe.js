import { db, json, requestMethod } from '../server/shared.js';

export default async function handler(req, res) {
  if (!requestMethod(req, res, ['POST', 'DELETE'])) return;
  try {
    const endpoint = req.body?.subscription?.endpoint || req.body?.endpoint;
    if (!endpoint || !String(endpoint).startsWith('https://')) return json(res, 400, { error: 'A valid push subscription is required.' });
    if (req.method === 'DELETE') {
      await db(`cc_push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: 'DELETE' });
      return json(res, 200, { ok: true });
    }
    const subscription = req.body?.subscription;
    if (!subscription?.keys?.p256dh || !subscription?.keys?.auth) return json(res, 400, { error: 'The browser push subscription is incomplete.' });
    await db('cc_push_subscriptions?on_conflict=endpoint', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ endpoint, subscription, updated_at: new Date().toISOString() })
    });
    return json(res, 200, { ok: true });
  } catch (error) {
    console.error('Push subscription error:', error.message);
    return json(res, 503, { error: error.message || 'Could not save the push subscription.' });
  }
}

