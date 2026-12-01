// Supabase Edge Function: water-reminders
// Deploy: supabase functions deploy water-reminders --no-verify-jwt
// Protegida por header `Authorization: Bearer <CRON_SECRET>`

import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const MOTIVATIONAL_MESSAGES = [
  'Hora de beber água! Um copo agora mantém sua energia e foco lá em cima.',
  'Pausa rápida para se hidratar. Seu corpo e seus treinos agradecem!',
  'Beba 250 ml de água agora e fique cada vez mais perto da sua meta diária.',
  'Hidratação em dia = mais disposição! Tome um copo de água agora.',
];

function computeNextReminderIso(nowDate: Date, intervalMinutes: number, quietHoursEnabled = false): string {
  const safeInterval = Math.max(1, Number(intervalMinutes) || 30);
  const next = new Date(nowDate.getTime() + safeInterval * 60 * 1000);

  if (quietHoursEnabled) {
    const brHour = Number(
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        hour12: false,
      }).format(next)
    );
    if (brHour >= 23 || brHour < 7) {
      const nextMorning = new Date(next);
      if (brHour >= 23) nextMorning.setUTCDate(nextMorning.getUTCDate() + 1);
      nextMorning.setUTCHours(10, 0, 0, 0); // 07:00 BRT
      return nextMorning.toISOString();
    }
  }

  return next.toISOString();
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const cronSecret = Deno.env.get('CRON_SECRET') || '';
  const authHeader = req.headers.get('authorization') || '';
  const url = new URL(req.url);
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const querySecret = url.searchParams.get('secret') || '';

  if (!cronSecret || (bearer !== cronSecret && querySecret !== cronSecret)) {
    return new Response(JSON.stringify({ error: 'Unauthorized: CRON_SECRET inválido.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY') || '';
  const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY') || '';
  const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') || 'mailto:contato@pulsoapp.com';
  const QUIET_HOURS_ENABLED = Deno.env.get('QUIET_HOURS_ENABLED') === 'true';

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return new Response(JSON.stringify({ error: 'Secrets VAPID ou Supabase ausentes.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const now = new Date();
  const nowIso = now.toISOString();

  const { data: dueProfiles, error } = await supabase
    .from('profiles')
    .select('id, nome, email, push_subscription, water_interval_minutes, next_water_reminder, notifications')
    .eq('water_reminder_enabled', true)
    .not('push_subscription', 'is', null)
    .lte('next_water_reminder', nowIso);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let sent = 0;
  let failed = 0;
  let cleaned = 0;

  for (const profile of dueProfiles || []) {
    const sub = profile.push_subscription;
    if (!sub || !sub.endpoint) continue;

    const firstName = (profile.nome || profile.email || 'Atleta').split(' ')[0];
    const intervalMin = Math.max(1, Number(profile.water_interval_minutes) || 30);
    const msgText = MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)];

    const payload = JSON.stringify({
      title: `Hora de beber água, ${firstName}`,
      body: msgText,
      tag: 'pulso-water-reminder',
      type: 'water',
      url: './index.html#/app/nutricao',
      icon: 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png',
      badge: 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png',
      actions: [{ action: 'open', title: 'Registrar água' }],
    });

    try {
      await webpush.sendNotification(sub, payload);
      sent++;

      const nextIso = computeNextReminderIso(now, intervalMin, QUIET_HOURS_ENABLED);
      await supabase
        .from('profiles')
        .update({
          next_water_reminder: nextIso,
          notifications: {
            ...(profile.notifications || {}),
            lastWaterRemindAt: now.getTime(),
            nextWaterRemindAt: new Date(nextIso).getTime(),
          },
        })
        .eq('id', profile.id);
    } catch (err: unknown) {
      failed++;
      const statusCode = (err as { statusCode?: number })?.statusCode;
      if (statusCode === 404 || statusCode === 410) {
        cleaned++;
        await supabase
          .from('profiles')
          .update({
            push_subscription: null,
            water_reminder_enabled: false,
            next_water_reminder: null,
          })
          .eq('id', profile.id);
      } else {
        const retryIso = computeNextReminderIso(now, intervalMin, QUIET_HOURS_ENABLED);
        await supabase
          .from('profiles')
          .update({ next_water_reminder: retryIso })
          .eq('id', profile.id);
      }
    }
  }

  return new Response(
    JSON.stringify({
      ok: true,
      checked: (dueProfiles || []).length,
      sent,
      failed,
      cleaned,
      timestamp: nowIso,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
});
