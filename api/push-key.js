import { json, requestMethod } from '../server/shared.js';

export default async function handler(req, res) {
  if (!requestMethod(req, res, ['GET'])) return;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) return json(res, 503, { error: 'Push notifications are not configured.' });
  return json(res, 200, { publicKey });
}

