export function json(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8').send(JSON.stringify(body));
}

export function requireAdmin(req) {
  const expected = process.env.EVENT_ADMIN_TOKEN;
  const supplied = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  return Boolean(expected && supplied && supplied === expected);
}

export function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('The event database is not configured.');
  return { url: url.replace(/\/$/, ''), key };
}

export async function db(path, options = {}) {
  const { url, key } = supabaseConfig();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...options.headers
    }
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) throw new Error(data?.message || data?.hint || 'The event database request failed.');
  return data;
}

export function eventPayload(input) {
  const types = new Set(['Booth', 'Pop-up', 'Cook-off']);
  const startsAt = new Date(input.startsAt);
  const endsAt = input.endsAt ? new Date(input.endsAt) : null;
  if (!Number.isFinite(startsAt.getTime()) || (endsAt && !Number.isFinite(endsAt.getTime()))) throw new Error('Provide a valid event date and time.');
  const event = {
    id: String(input.id || '').slice(0, 80),
    title: String(input.title || '').trim().slice(0, 140),
    event_type: types.has(input.type) ? input.type : 'Booth',
    starts_at: startsAt.toISOString(),
    ends_at: endsAt?.toISOString() || null,
    time_zone: String(input.timeZone || 'America/Chicago').slice(0, 80),
    venue: String(input.venue || '').trim().slice(0, 180),
    address: String(input.address || '').trim().slice(0, 240),
    city: String(input.city || '').trim().slice(0, 100),
    region: String(input.region || 'AL').trim().slice(0, 40),
    description: String(input.description || '').trim().slice(0, 1200),
    ticket_url: safeUrl(input.ticketUrl),
    published: Boolean(input.published),
    reminder_sent_at: null,
    updated_at: new Date().toISOString()
  };
  if (!event.id || !event.title || !event.venue || !event.address || !event.city || (endsAt && endsAt <= startsAt)) {
    throw new Error('Provide a valid event name, date, venue, address, and city.');
  }
  return event;
}

export function safeUrl(value) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch { return null; }
}

export function requestMethod(req, res, methods) {
  res.setHeader('Allow', methods.join(', '));
  if (req.method === 'OPTIONS') { res.status(204).end(); return false; }
  if (!methods.includes(req.method)) { json(res, 405, { error: 'Method not allowed.' }); return false; }
  return true;
}

export async function getEvents(includeDrafts = false) {
  const filters = includeDrafts ? '' : '&published=eq.true';
  return db(`cc_events?select=*&order=starts_at.asc${filters}`);
}

