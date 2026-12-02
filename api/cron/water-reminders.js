'use strict';

/**
 * Rota de API (Cron Endpoint) para disparo de Web Push Notifications em segundo plano:
 * - Hidratação: timer por intervalo + Janela de Silêncio (sleep_start -> sleep_end)
 * - Alimentação: despertador nos horários fixos cadastrados (`meal_reminder_times`)
 * - Treino: despertador no horário fixo (`workout_reminder_time`) nos dias de treino
 *
 * Protegida por CRON_SECRET via header:
 *   Authorization: Bearer <CRON_SECRET>
 * (ou query string ?secret=<CRON_SECRET>)
 */

const webpush = require('web-push');
const { createClient } = require('@supabase/supabase-js');

const DEFAULT_TIMEZONE = 'America/Sao_Paulo';
const DEFAULT_SLEEP_START = '22:00:00';
const DEFAULT_SLEEP_END = '07:00:00';
const DEFAULT_ICON = 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png';

const MOTIVATIONAL_WATER_MESSAGES = [
  'Hora de beber água! Um copo agora mantém sua energia e foco lá em cima.',
  'Pausa rápida para se hidratar. Seu corpo e seus treinos agradecem!',
  'Beba 250 ml de água agora e fique cada vez mais perto da sua meta diária.',
  'Hidratação em dia = mais disposição! Tome um copo de água agora.',
];

function parseTimeToMinutes(timeStr, fallbackH, fallbackM) {
  const parts = String(timeStr || '').trim().split(':').map(Number);
  const h = Number.isFinite(parts[0]) && parts[0] >= 0 && parts[0] <= 23 ? parts[0] : fallbackH;
  const m = Number.isFinite(parts[1]) && parts[1] >= 0 && parts[1] <= 59 ? parts[1] : fallbackM;
  return { h, m, total: h * 60 + m, hhmm: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` };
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
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour);
  const minute = Number(map.minute);
  const second = Number(map.second);
  const dkey = `${map.year}-${map.month}-${map.day}`;
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
  return { year, month, day, hour, minute, second, dkey, dayOfWeek, totalMin: hour * 60 + minute };
}

function zonedDateTimeToUtc(year, month, day, hour, minute, timeZone = DEFAULT_TIMEZONE) {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const zp = getZonedParts(new Date(utcGuess), timeZone);
  const asUtc = Date.UTC(zp.year, zp.month - 1, zp.day, zp.hour, zp.minute, zp.second, 0);
  return new Date(utcGuess - (asUtc - utcGuess));
}

function isMinutesInSleepWindow(localMin, startMin, endMin) {
  if (startMin === endMin) return false;
  if (startMin > endMin) return localMin >= startMin || localMin < endMin;
  return localMin >= startMin && localMin < endMin;
}

function calculateNextWaterReminder(
  currentTime,
  intervalMinutes,
  sleepStart = DEFAULT_SLEEP_START,
  sleepEnd = DEFAULT_SLEEP_END,
  timeZone = DEFAULT_TIMEZONE
) {
  const baseMs = currentTime instanceof Date ? currentTime.getTime() : new Date(currentTime || Date.now()).getTime();
  const safeInterval = Math.max(0, Number(intervalMinutes) || 0);
  const next = new Date(baseMs + safeInterval * 60 * 1000);

  const start = parseTimeToMinutes(sleepStart, 22, 0);
  const end = parseTimeToMinutes(sleepEnd, 7, 0);
  const zp = getZonedParts(next, timeZone);

  if (!isMinutesInSleepWindow(zp.totalMin, start.total, end.total)) {
    return next;
  }

  let targetYear = zp.year;
  let targetMonth = zp.month;
  let targetDay = zp.day;
  if (start.total > end.total && zp.totalMin >= start.total) {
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
  const nowZ = getZonedParts(now, DEFAULT_TIMEZONE);

  const { data: profiles, error } = await supabase
    .from('profiles')
    .select(
      'id, nome, email, push_subscription, training_days, ' +
      'water_reminder_enabled, water_interval_minutes, next_water_reminder, sleep_start, sleep_end, ' +
      'meal_reminder_enabled, meal_reminder_times, last_meal_alarm_key, ' +
      'workout_reminder_enabled, workout_reminder_time, last_workout_alarm_key, ' +
      'notifications'
    )
    .not('push_subscription', 'is', null)
    .or('water_reminder_enabled.eq.true,meal_reminder_enabled.eq.true,workout_reminder_enabled.eq.true');

  if (error) {
    return res.status(500).json({ error: `Erro ao consultar profiles: ${error.message}` });
  }

  let sentWater = 0;
  let sentMeal = 0;
  let sentWorkout = 0;
  let deferred = 0;
  let failed = 0;
  let cleaned = 0;

  for (const profile of profiles || []) {
    const sub = profile.push_subscription;
    if (!sub || !sub.endpoint) continue;

    const firstName = (profile.nome || profile.email || 'Atleta').split(' ')[0];
    const notif = { ...(profile.notifications || {}) };
    const updates = {};
    let subscriptionExpired = false;

    const sendPush = async payloadObj => {
      try {
        await webpush.sendNotification(sub, JSON.stringify({
          icon: DEFAULT_ICON,
          badge: DEFAULT_ICON,
          ...payloadObj,
        }));
        return true;
      } catch (err) {
        failed++;
        if (err && (err.statusCode === 404 || err.statusCode === 410)) {
          subscriptionExpired = true;
        }
        return false;
      }
    };

    // 1. Hidratação (Timer + Janela de Sono)
    if (profile.water_reminder_enabled && profile.next_water_reminder) {
      const dueMs = new Date(profile.next_water_reminder).getTime();
      if (Number.isFinite(dueMs) && dueMs <= now.getTime()) {
        const intervalMin = Math.max(1, Number(profile.water_interval_minutes) || 30);
        const sleepStart = profile.sleep_start || notif.sleepStart || DEFAULT_SLEEP_START;
        const sleepEnd = profile.sleep_end || notif.sleepEnd || DEFAULT_SLEEP_END;
        const startP = parseTimeToMinutes(sleepStart, 22, 0);
        const endP = parseTimeToMinutes(sleepEnd, 7, 0);

        if (isMinutesInSleepWindow(nowZ.totalMin, startP.total, endP.total)) {
          const wakeDate = calculateNextWaterReminder(now, 0, sleepStart, sleepEnd, DEFAULT_TIMEZONE);
          updates.next_water_reminder = wakeDate.toISOString();
          notif.nextWaterRemindAt = wakeDate.getTime();
          deferred++;
        } else {
          const msgText = MOTIVATIONAL_WATER_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_WATER_MESSAGES.length)];
          const ok = await sendPush({
            title: `Hora de beber água, ${firstName}`,
            body: msgText,
            tag: 'pulso-water-reminder',
            type: 'water',
            url: './index.html#/app/nutricao',
            actions: [{ action: 'open', title: 'Registrar água' }],
          });
          if (ok) sentWater++;
          const nextDate = calculateNextWaterReminder(now, intervalMin, sleepStart, sleepEnd, DEFAULT_TIMEZONE);
          updates.next_water_reminder = nextDate.toISOString();
          notif.lastWaterRemindAt = now.getTime();
          notif.nextWaterRemindAt = nextDate.getTime();
        }
      }
    }

    // 2. Alimentação (Despertador com horários fixos)
    if (!subscriptionExpired && profile.meal_reminder_enabled) {
      const rawTimes = Array.isArray(profile.meal_reminder_times)
        ? profile.meal_reminder_times
        : (Array.isArray(notif.mealTimes) ? notif.mealTimes : []);
      const lastMealKey = String(profile.last_meal_alarm_key || notif.lastMealAlarmKey || '');

      for (const rawT of rawTimes) {
        if (typeof rawT !== 'string' || !/^\d{2}:\d{2}/.test(rawT.trim())) continue;
        const t = parseTimeToMinutes(rawT, -1, -1);
        const alarmKey = `${nowZ.dkey}-${t.hhmm}`;
        if (nowZ.totalMin >= t.total && nowZ.totalMin < t.total + 5 && lastMealKey !== alarmKey) {
          const ok = await sendPush({
            title: `Hora de se alimentar (${t.hhmm}), ${firstName}`,
            body: 'Seu despertador de refeição tocou! Registre o que comeu para manter sua meta calórica em dia.',
            tag: `pulso-meal-alarm-${t.hhmm}`,
            type: 'meal',
            url: './index.html#/app/nutricao',
            actions: [{ action: 'open', title: 'Registrar refeição' }],
          });
          if (ok) sentMeal++;
          updates.last_meal_alarm_key = alarmKey;
          notif.lastMealAlarmKey = alarmKey;
          break;
        }
      }
    }

    // 3. Treino (Despertador com horário fixo)
    if (!subscriptionExpired && profile.workout_reminder_enabled) {
      const trainingDays = Array.isArray(profile.training_days) && profile.training_days.length
        ? profile.training_days.map(Number)
        : [1, 2, 3, 4, 5, 6];
      const isTrainDay = trainingDays.includes(nowZ.dayOfWeek);
      const rawWorkoutTime = profile.workout_reminder_time || notif.workoutTime || '18:00';
      const wt = parseTimeToMinutes(rawWorkoutTime, 18, 0);
      const alarmKey = `${nowZ.dkey}-${wt.hhmm}`;
      const lastWorkoutKey = String(profile.last_workout_alarm_key || notif.lastWorkoutAlarmKey || '');

      if (isTrainDay && nowZ.totalMin >= wt.total && nowZ.totalMin < wt.total + 5 && lastWorkoutKey !== alarmKey) {
        const ok = await sendPush({
          title: `Hora do treino (${wt.hhmm}), ${firstName}`,
          body: 'Seu despertador de treino tocou! Abra sua ficha e comece o treino agora.',
          tag: 'pulso-workout-alarm',
          type: 'workout',
          url: './index.html#/app/treinos',
          actions: [{ action: 'open', title: 'Abrir treino' }],
        });
        if (ok) sentWorkout++;
        updates.last_workout_alarm_key = alarmKey;
        notif.lastWorkoutAlarmKey = alarmKey;
      }
    }

    if (subscriptionExpired) {
      cleaned++;
      await supabase
        .from('profiles')
        .update({
          push_subscription: null,
          water_reminder_enabled: false,
          next_water_reminder: null,
          meal_reminder_enabled: false,
          workout_reminder_enabled: false,
        })
        .eq('id', profile.id);
    } else if (Object.keys(updates).length > 0) {
      updates.notifications = notif;
      await supabase.from('profiles').update(updates).eq('id', profile.id);
    }
  }

  return res.status(200).json({
    ok: true,
    checked: (profiles || []).length,
    sent: { water: sentWater, meal: sentMeal, workout: sentWorkout },
    deferred,
    failed,
    cleaned,
    timestamp: nowIso,
  });
};

module.exports.calculateNextWaterReminder = calculateNextWaterReminder;
