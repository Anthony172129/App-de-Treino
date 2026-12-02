'use strict';

/**
 * Rota de API (Cron Endpoint) para disparo de Web Push Notifications de Hidratação
 * Compatível com Vercel Serverless Functions (api/cron/water-reminders.js) e Node.js.
 *
 * Protegida por CRON_SECRET via header:
 *   Authorization: Bearer <CRON_SECRET>
 * (ou query string ?secret=<CRON_SECRET>)
 *
 * Inclui Janela de Silêncio / Horário de Sono (sleep_start -> sleep_end, padrão 22:00 às 07:00)
 * respeitando o fuso horário America/Sao_Paulo por padrão.
 */

const webpush = require('web-push');
const { createClient } = require('@supabase/supabase-js');

const DEFAULT_TIMEZONE = 'America/Sao_Paulo';
const DEFAULT_SLEEP_START = '22:00:00';
const DEFAULT_SLEEP_END = '07:00:00';

const MOTIVATIONAL_MESSAGES = [
  'Hora de beber água! Um copo agora mantém sua energia e foco lá em cima.',
  'Pausa rápida para se hidratar. Seu corpo e seus treinos agradecem!',
  'Beba 250 ml de água agora e fique cada vez mais perto da sua meta diária.',
  'Hidratação em dia = mais disposição! Tome um copo de água agora.',
];

function parseTimeToMinutes(timeStr, fallbackH, fallbackM) {
  const parts = String(timeStr || '').trim().split(':').map(Number);
  const h = Number.isFinite(parts[0]) && parts[0] >= 0 && parts[0] <= 23 ? parts[0] : fallbackH;
  const m = Number.isFinite(parts[1]) && parts[1] >= 0 && parts[1] <= 59 ? parts[1] : fallbackM;
  return { h, m, total: h * 60 + m };
}

function getZonedParts(date, timeZone = DEFAULT_TIMEZONE) {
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

function zonedDateTimeToUtc(year, month, day, hour, minute, timeZone = DEFAULT_TIMEZONE) {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const zp = getZonedParts(new Date(utcGuess), timeZone);
  const asUtc = Date.UTC(zp.year, zp.month - 1, zp.day, zp.hour, zp.minute, zp.second, 0);
  return new Date(utcGuess - (asUtc - utcGuess));
}

function isMinutesInSleepWindow(localMin, startMin, endMin) {
  if (startMin === endMin) return false;
  if (startMin > endMin) {
    // Cruza a meia-noite (ex.: 22:00 às 07:00)
    return localMin >= startMin || localMin < endMin;
  }
  // Mesmo dia (ex.: 08:00 às 16:00)
  return localMin >= startMin && localMin < endMin;
}

/**
 * Calcula o próximo horário de lembrete de água respeitando a Janela de Silêncio (Horário de Sono).
 */
function calculateNextWaterReminder(
  currentTime,
  intervalMinutes,
  sleepStart = DEFAULT_SLEEP_START,
  sleepEnd = DEFAULT_SLEEP_END,
  timeZone = DEFAULT_TIMEZONE
) {
  const baseMs = currentTime instanceof Date ? currentTime.getTime() : new Date(currentTime || Date.now()).getTime();
  const safeInterval = Math.max(1, Number(intervalMinutes) || 30);
  const next = new Date(baseMs + safeInterval * 60 * 1000);

  const start = parseTimeToMinutes(sleepStart, 22, 0);
  const end = parseTimeToMinutes(sleepEnd, 7, 0);
  const zp = getZonedParts(next, timeZone);
  const localMin = zp.hour * 60 + zp.minute;

  if (!isMinutesInSleepWindow(localMin, start.total, end.total)) {
    return next;
  }

  // Caiu dentro da janela de sono -> remarca para o próximo sleepEnd
  let targetYear = zp.year;
  let targetMonth = zp.month;
  let targetDay = zp.day;
  if (start.total > end.total && localMin >= start.total) {
    // Ex.: 22:15 -> 07:00 da manhã seguinte
    const tomorrow = new Date(Date.UTC(zp.year, zp.month - 1, zp.day + 1));
    targetYear = tomorrow.getUTCFullYear();
    targetMonth = tomorrow.getUTCMonth() + 1;
    targetDay = tomorrow.getUTCDate();
  }
  return zonedDateTimeToUtc(targetYear, targetMonth, targetDay, end.h, end.m, timeZone);
}

function isAuthorized(req) {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const querySecret = req.query?.secret || '';
  return bearer === expected || querySecret === expected;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized: CRON_SECRET inválido ou ausente.' });
  }

  const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY;
  const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
  const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:contato@pulsoapp.com';

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return res.status(500).json({
      error: 'Variáveis de ambiente ausentes (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY).',
    });
  }

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const now = new Date();
  const nowIso = now.toISOString();

  // 1. Buscar perfis elegíveis para lembrete de hidratação
  const { data: dueProfiles, error } = await supabase
    .from('profiles')
    .select('id, nome, email, push_subscription, water_interval_minutes, next_water_reminder, sleep_start, sleep_end, notifications')
    .eq('water_reminder_enabled', true)
    .not('push_subscription', 'is', null)
    .lte('next_water_reminder', nowIso);

  if (error) {
    return res.status(500).json({ error: `Erro ao consultar profiles: ${error.message}` });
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

    // Proteção extra: se o momento atual já está na janela de sono, apenas remarca para sleep_end sem acordar o usuário
    const nowZ = getZonedParts(now, DEFAULT_TIMEZONE);
    const startP = parseTimeToMinutes(sleepStart, 22, 0);
    const endP = parseTimeToMinutes(sleepEnd, 7, 0);
    if (isMinutesInSleepWindow(nowZ.hour * 60 + nowZ.minute, startP.total, endP.total)) {
      const wakeDate = calculateNextWaterReminder(now, 0, sleepStart, sleepEnd, DEFAULT_TIMEZONE);
      const wakeIso = wakeDate.toISOString();
      await supabase
        .from('profiles')
        .update({
          next_water_reminder: wakeIso,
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
      // 2. Disparar notificação Web Push real
      await webpush.sendNotification(sub, payload);
      sent++;

      // 3. Reagendar próximo ciclo respeitando a Janela de Silêncio (sleep_start -> sleep_end)
      const nextDate = calculateNextWaterReminder(now, intervalMin, sleepStart, sleepEnd, DEFAULT_TIMEZONE);
      const nextIso = nextDate.toISOString();
      const nextNotif = {
        ...(profile.notifications || {}),
        lastWaterRemindAt: now.getTime(),
        nextWaterRemindAt: nextDate.getTime(),
      };

      await supabase
        .from('profiles')
        .update({
          next_water_reminder: nextIso,
          notifications: nextNotif,
        })
        .eq('id', profile.id);
    } catch (err) {
      failed++;
      if (err && (err.statusCode === 404 || err.statusCode === 410)) {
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

  return res.status(200).json({
    ok: true,
    checked: (dueProfiles || []).length,
    sent,
    deferred,
    failed,
    cleaned,
    timestamp: nowIso,
  });
};

module.exports.calculateNextWaterReminder = calculateNextWaterReminder;
