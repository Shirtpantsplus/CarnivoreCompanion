# Pop-ups, booths, cook-offs, and push alerts

The event board is backed by Supabase and Vercel Functions so event updates are shared across visitors and push subscriptions survive browser restarts. The service-role key and event manager key stay on the server.

## One-time setup

1. In the Supabase project, run [`supabase/events-schema.sql`](supabase/events-schema.sql) in the SQL editor.
2. Generate a Web Push key pair locally with `npx web-push generate-vapid-keys`. Keep the private key secret.
3. Add these environment variables to the Vercel project and redeploy:

   | Variable | Value |
   | --- | --- |
   | `SUPABASE_URL` | Supabase project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key (secret) |
   | `VAPID_PUBLIC_KEY` | Public key from the generated pair |
   | `VAPID_PRIVATE_KEY` | Private key from the generated pair (secret) |
   | `VAPID_SUBJECT` | `mailto:<monitored-contact-email>` |
   | `EVENT_ADMIN_TOKEN` | A long random secret for event managers |
   | `CRON_SECRET` | A different long random secret for scheduled reminders |

4. Confirm the Vercel project uses the repository's `vercel.json` cron schedule. The scheduled endpoint sends one reminder in the 24 hours before an event; publishing or editing an event sends its current date and location to existing subscribers.
5. Open the app on HTTPS, choose **Pop-Ups & Events**, and enable alerts on each device. Browser notification permission is per device and browser.
6. To post or update an event, enter `EVENT_ADMIN_TOKEN` in the event manager section. Keep the event manager key private. It is stored only in that browser tab session.

Events include a map directions link. The optional event link accepts HTTPS URLs only. Push delivery depends on each browser's support and notification settings; expired subscriptions are removed automatically.

## API routes

- `GET /api/events`: published events; returns drafts too when called with the event manager token.
- `POST /api/events`: create/update an event; requires `Authorization: Bearer <EVENT_ADMIN_TOKEN>`.
- `DELETE /api/events?id=<id>`: delete an event; requires the event manager token.
- `POST /api/subscribe` and `DELETE /api/subscribe`: add/remove this browser's push subscription.
- `GET /api/push-key`: returns the public VAPID key.
- `GET /api/reminders`: Vercel Cron route protected by `CRON_SECRET`.
