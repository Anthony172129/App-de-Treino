// Supabase Edge Function: water-reminders
// Deploy: supabase functions deploy water-reminders --no-verify-jwt
// Protegida por header `Authorization: Bearer <CRON_SECRET>`
// Respeita automaticamente a Janela de Silêncio / Horário de Sono (sleep_start -> sleep_end, padrão 22:00 às 07:00)

import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const DEFAULT_TIMEZONE = 'America/Sao_Paulo';
const DEFAULT_SLEEP_START = '22:00:00';
const DEFAULT_SLEEP_END = '07:00:00';

const MOTIVATIONAL_MESSAGES = [
  'Hora de beber água! Um copo agora mantém sua energia e foco lá em cima.',
  'Pausa rápida para se hidratar. Seu corpo e seus treinos agradecem!',
  'Beba 250 ml de água agora e fique cada vez mais perto da sua meta diária.',
  'Hidratação em dia = mais disposição! Tome um copo de água agora.',
];

function parseTimeToMinutes(timeStr: string | null | undefined, fallbackH: number, fallbackM: number) {
  const parts = String(timeStr || '').trim().split(':').map(Number);
  const h = Number.isFinite(parts[0]) && parts[0] >= 0 && parts[0] <= 23 ? parts[0] : fallbackH;
  const m = Number.isFinite(parts[1]) && parts[1] >= 0 && parts[1] <= 59 ? parts[1] : fallbackM;
  return { h, m, total: h * 60 + m };
}

function getZonedParts(date: Date, timeZone = DEFAULT_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

function zonedDateTimeToUtc(year: number, month: number, day: number, hour: number, minute: number, timeZone = DEFAULT_TIMEZONE): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const zp = getZonedParts(new Date(utcGuess), timeZone);
  const asUtc = Date.UTC(zp.year, zp.month - 1, zp.day, zp.hour, zp.minute, zp.second, 0);
  return new Date(utcGuess - (asUtc - utcGuess));
}

function isMinutesInSleepWindow(localMin: number, startMin: number, endMin: number): boolean {
  if (startMin === endMin) return false;
  if (startMin > endMin) {
    // Cruza a meia-noite (ex.: 22:00 às 07:00)
    return localMin >= startMin || localMin < endMin;
  }
  return localMin >= startMin && localMin < endMin;
}

function calculateNextWaterReminder(
  currentTime: Date | number | string,
  intervalMinutes: number,
  sleepStart: string | null | undefined = DEFAULT_SLEEP_START,
  sleepEnd: string | null | undefined = DEFAULT_SLEEP_END,
  timeZone = DEFAULT_TIMEZONE
): Date {
  const baseMs = currentTime instanceof Date ? currentTime.getTime() : new Date(currentTime || Date.now()).getTime();
  const safeInterval = Math.max(0, Number(intervalMinutes) || 0);
  const next = new Date(baseMs + safeInterval * 60 * 1000);

  const start = parseTimeToMinutes(sleepStart, 22, 0);
  const end = parseTimeToMinutes(sleepEnd, 7, 0);
  const zp = getZonedParts(next, timeZone);
  const localMin = zp.hour * 60 + zp.minute;

  if (!isMinutesInSleepWindow(localMin, start.total, end.total)) {
    return next;
  }

  let targetYear = zp.year;
  let targetMonth = zp.month;
  let targetDay = zp.day;
  if (start.total > end.total && localMin >= start.total) {
    const tomorrow = new Date(Date.UTC(zp.year, zp.month - 1, zp.day + 1));
    targetYear = tomorrow.getUTCFullYear();
    targetMonth = tomorrow.getUTCMonth() + 1;
    targetDay = tomorrow.getUTCDate();
  }
  return zonedDateTimeToUtc(targetYear, targetMonth, targetDay, end.h, end.m, timeZone);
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
    .select('id, nome, email, push_subscription, water_interval_minutes, next_water_reminder, sleep_start, sleep_end, notifications')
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
  let deferred = 0;
  let failed = 0;
  let cleaned = 0;

  for (const profile of dueProfiles || []) {
    const sub = profile.push_subscription;
    if (!sub || !sub.endpoint) continue;

    const intervalMin = Math.max(1, Number(profile.water_interval_minutes) || 30);
    const sleepStart = profile.sleep_start || profile.notifications?.sleepStart || DEFAULT_SLEEP_START;
    const sleepEnd = profile.sleep_end || profile.notifications?.sleepEnd || DEFAULT_SLEEP_END;

    // Se o horário atual estiver dentro da janela de sono, apenas reagenda para o próximo sleep_end sem acordar o usuário
    const nowZ = getZonedParts(now, DEFAULT_TIMEZONE);
    const startP = parseTimeToMinutes(sleepStart, 22, 0);
    const endP = parseTimeToMinutes(sleepEnd, 7, 0);
    if (isMinutesInSleepWindow(nowZ.hour * 60 + nowZ.minute, startP.total, endP.total)) {
      const wakeDate = calculateNextWaterReminder(now, 0, sleepStart, sleepEnd, DEFAULT_TIMEZONE);
      await supabase
        .from('profiles')
        .update({
          next_water_reminder: wakeDate.toISOString(),
          notifications: { ...(profile.notifications || {}), nextWaterRemindAt: wakeDate.getTime() },
        })
        .eq('id', profile.id);
      deferred++;
      continue;
    }

    const firstName = (profile.nome || profile.email || 'Atleta').split(' ')[0];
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

      const nextDate = calculateNextWaterReminder(now, intervalMin, sleepStart, sleepEnd, DEFAULT_TIMEZONE);
      await supabase
        .from('profiles')
        .update({
          next_water_reminder: nextDate.toISOString(),
          notifications: {
            ...(profile.notifications || {}),
            lastWaterRemindAt: now.getTime(),
            nextWaterRemindAt: nextDate.getTime(),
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
        const retryDate = calculateNextWaterReminder(now, intervalMin, sleepStart, sleepEnd, DEFAULT_TIMEZONE);
        await supabase
          .from('profiles')
          .update({ next_water_reminder: retryDate.toISOString() })
          .eq('id', profile.id);
      }
    }
  }

  return new Response(
    JSON.stringify({
      ok: true,
      checked: (dueProfiles || []).length,
      sent,
      deferred,
      failed,
      cleaned,
      timestamp: nowIso,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
});
