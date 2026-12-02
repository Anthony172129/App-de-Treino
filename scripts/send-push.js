'use strict';

/**
 * Disparador de Web Push Notifications (GitHub Actions -> Barra de Notificações do Celular via Supabase)
 * Lê os usuários inscritos nas tabelas do Supabase (`profiles`, `hydration_logs`, `nutrition_logs`, `workout_sessions`),
 * verifica o Timer exato de Hidratação (nextWaterRemindAt / waterIntervalMin),
 * Alimentação e Cobrança de 24h de Treino e envia Web Push real criptografado
 * com chaves VAPID mesmo com o app/navegador fechado, atualizando o próximo
 * ciclo do timer na tabela `profiles` do Supabase.
 */

const webpush = require('web-push');
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  'https://fowevndykefesdozdxwd.supabase.co';

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_6eo4lSgqSXX2qaEt9tpT_g_ZunKz8x1';

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BEmI96gfPYNcIpSLzN8IcN3H9wboiPLorx2JobpFh4XSZWpH-LmLV3RuiLTwg7KulkAfgbWr5G6pDMtEppZIER8';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:anthonysantoslima788@gmail.com';
const FORCE_TEST = process.env.FORCE_TEST === 'true';

if (!VAPID_PRIVATE_KEY) {
  console.error('Erro: O secret VAPID_PRIVATE_KEY não está configurado nos Secrets do GitHub.');
  process.exit(1);
}

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false },
});

function getBrazilNow() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  const dkey = `${map.year}-${map.month}-${map.day}`;
  const hour = Number(map.hour);
  const minute = Number(map.minute);
  const brDate = new Date(`${dkey}T${map.hour}:${map.minute}:00-03:00`);
  return { dkey, hour, minute, dayOfWeek: brDate.getDay(), timestamp: now.getTime() };
}

function calcKcalGoal(p) {
  const bmr = Math.round(10 * (p.peso || 75) + 6.25 * (p.altura || 175) - 5 * (p.idade || 25) + (p.sexo === 'f' ? -161 : 5));
  const tdee = Math.round(bmr * Number(p.atividade || 1.55));
  const adj = { perder: -500, manter: 0, ganhar: 300 }[p.objetivo] || 0;
  return Math.max(p.sexo === 'f' ? 1200 : 1500, tdee + adj);
}

function calcWaterGoal(p, sessions) {
  const basal = Math.round(((p.peso || 75) * 35) / 50) * 50;
  const sweat = (sessions || []).reduce((acc, s) => {
    const min = Number(s.min) || 60;
    return acc + Math.max(200, Math.round(((p.peso || 75) * 0.12 * min) / 50) * 50);
  }, 0);
  return basal + sweat;
}

async function run() {
  const br = getBrazilNow();
  console.log(`Verificando timers e metas no Supabase em ${br.dkey} às ${br.hour}:${String(br.minute).padStart(2, '0')} (Horário de Brasília)...`);

  const { data: profiles, error: profErr } = await supabase.from('profiles').select('*');
  if (profErr) {
    throw new Error(`Falha ao consultar tabela profiles no Supabase: ${profErr.message}`);
  }

  console.log(`Total de perfis encontrados no Supabase: ${(profiles || []).length}`);

  let sentCount = 0;

  for (const p of profiles || []) {
    const notif = p.notifications || {};
    const sub = p.push_subscription || notif.pushSubscription;
    if (!sub || !sub.endpoint) continue;

    const [waterRes, mealsRes, sessionsRes] = await Promise.all([
      supabase.from('hydration_logs').select('ml').eq('user_id', p.id).eq('data', br.dkey),
      supabase.from('nutrition_logs').select('kcal, tipo').eq('user_id', p.id).eq('data', br.dkey),
      supabase.from('workout_sessions').select('min, kcal').eq('user_id', p.id).eq('data', br.dkey),
    ]);

    const waterRows = waterRes.data || [];
    const mealRows = mealsRes.data || [];
    const sessionRows = sessionsRes.data || [];

    const nome = (p.nome || p.email || 'Atleta').split(' ')[0];
    const drankMl = waterRows.reduce((acc, w) => acc + (Number(w.ml) || 0), 0);
    const waterGoal = calcWaterGoal(p, sessionRows);
    const eatenKcal = mealRows.reduce((acc, m) => acc + (Number(m.kcal) || 0), 0);
    const kcalGoal = p.meta_calorias || calcKcalGoal(p);
    const trainedToday = sessionRows.length > 0;
    const isTrainDay = (p.training_days || [1, 2, 3, 4, 5, 6]).includes(br.dayOfWeek);

    const messagesToSend = [];
    let notifModified = false;
    let nextWaterReminderIso = null;

    if (FORCE_TEST) {
      messagesToSend.push({
        title: `Teste de Notificação · Olá, ${nome}`,
        body: `Suas notificações de Água (${drankMl}/${waterGoal} ml), Alimentação (${eatenKcal}/${kcalGoal} kcal) e Treino estão funcionando.`,
        tag: 'pulso-test',
        url: './index.html#/app/inicio',
      });
    } else {
      const nowMinutes = br.hour * 60 + br.minute;
      const toMinutes = hhmm => {
        const [h, m] = String(hhmm || '').split(':').map(Number);
        return Number.isFinite(h) && Number.isFinite(m) ? (h * 60 + m) : -1;
      };

      // 1. Cobrança de Hidratação via colunas dedicadas + Janela de Silêncio (sleep_start -> sleep_end)
      const waterOn = p.water_reminder_enabled === true || (p.water_reminder_enabled == null && notif.waterEnabled !== false);
      if (waterOn) {
        const intervalMin = Math.max(1, Number(p.water_interval_minutes || notif.waterIntervalMin) || 30);
        const sleepStart = p.sleep_start || notif.sleepStart || '22:00:00';
        const sleepEnd = p.sleep_end || notif.sleepEnd || '07:00:00';
        const nextDueMs = p.next_water_reminder
          ? new Date(p.next_water_reminder).getTime()
          : (Number(notif.nextWaterRemindAt) || 0);

        const isDue = nextDueMs > 0 ? (br.timestamp >= nextDueMs) : true;
        const parseMin = (t, fh, fm) => {
          const [h, m] = String(t || '').split(':').map(Number);
          return (Number.isFinite(h) ? h : fh) * 60 + (Number.isFinite(m) ? m : fm);
        };
        const sMin = parseMin(sleepStart, 22, 0);
        const eMin = parseMin(sleepEnd, 7, 0);
        const inSleep = sMin > eMin ? (nowMinutes >= sMin || nowMinutes < eMin) : (sMin < eMin && nowMinutes >= sMin && nowMinutes < eMin);

        if (isDue && !inSleep) {
          const falta = Math.max(0, waterGoal - drankMl);
          messagesToSend.push({
            title: `Hora de beber água, ${nome}`,
            body: falta > 0
              ? `Pausa para se hidratar! Você registrou ${drankMl} ml de ${waterGoal} ml hoje (faltam ${falta} ml). Beba 250 ml agora.`
              : 'Hora de beber água! Mantenha sua hidratação em dia para o resto do dia.',
            tag: 'pulso-water-reminder',
            url: './index.html#/app/nutricao',
          });
          const { calculateNextWaterReminder } = require('../api/cron/water-reminders');
          const nextDate = calculateNextWaterReminder(new Date(br.timestamp), intervalMin, sleepStart, sleepEnd);
          nextWaterReminderIso = nextDate.toISOString();
          notif.lastWaterRemindAt = br.timestamp;
          notif.nextWaterRemindAt = nextDate.getTime();
          notifModified = true;
        }
      }

      // 2. Despertador de Treino + Cobrança de 24h após o último treino
      if (notif.workoutEnabled !== false) {
        const workoutTime = notif.workoutTime || '18:00';
        const workoutMin = toMinutes(workoutTime);
        const workoutAlarmKey = `${br.dkey}-${workoutTime}`;
        if (
          workoutMin >= 0 &&
          nowMinutes >= workoutMin &&
          nowMinutes < workoutMin + 20 &&
          !trainedToday &&
          isTrainDay &&
          notif.lastWorkoutAlarmKey !== workoutAlarmKey
        ) {
          messagesToSend.push({
            title: `Hora do treino (${workoutTime}), ${nome}`,
            body: 'Seu despertador de treino tocou. Toque para iniciar sua ficha de hoje.',
            tag: 'pulso-workout-alarm',
            url: './index.html#/app/treinos',
          });
          notif.lastWorkoutAlarmKey = workoutAlarmKey;
          notifModified = true;
        }

        const lastW = Number(p.last_workout_at) || 0;
        const hoursSinceWorkout = lastW ? (br.timestamp - lastW) / 3600000 : 0;
        const justifiedToday = (p.missed_reasons || []).some(r => r.data === br.dkey);
        const lastMissedPushAt = Number(notif.lastMissedPromptAt) || 0;

        if (
          lastW > 0 &&
          hoursSinceWorkout >= 24 &&
          !trainedToday &&
          isTrainDay &&
          !justifiedToday &&
          br.hour >= 9 &&
          br.hour <= 22 &&
          (br.timestamp - lastMissedPushAt >= 4 * 3600000)
        ) {
          messagesToSend.push({
            title: `${nome}, faz ${Math.floor(hoursSinceWorkout)}h desde o último treino`,
            body: 'Por que você ainda não treinou hoje? Toque para abrir seu treino e preencher suas séries ou justificar.',
            tag: 'pulso-workout-24h',
            url: './index.html#/app/treinos',
          });
          notif.lastMissedPromptAt = br.timestamp;
          notifModified = true;
        }
      }

      // 3. Despertador de Alimentação (horários configurados pelo usuário)
      if (notif.mealEnabled !== false) {
        const mealTimes = Array.isArray(notif.mealTimes) && notif.mealTimes.length
          ? notif.mealTimes
          : ['08:00', '12:00', '16:00', '20:00'];

        for (const t of mealTimes) {
          const targetMin = toMinutes(t);
          const alarmKey = `${br.dkey}-${t}`;
          if (targetMin >= 0 && nowMinutes >= targetMin && nowMinutes < targetMin + 20 && notif.lastMealAlarmKey !== alarmKey) {
            messagesToSend.push({
              title: `Hora de se alimentar (${t}), ${nome}`,
              body: `Lembrete de refeição. Você registrou ${eatenKcal} de ${kcalGoal} kcal hoje. Registre o que comeu.`,
              tag: 'pulso-meal',
              url: './index.html#/app/nutricao',
            });
            notif.lastMealAlarmKey = alarmKey;
            notifModified = true;
            break;
          }
        }
      }
    }

    let subscriptionInvalid = false;
    for (const msg of messagesToSend) {
      try {
        await webpush.sendNotification(sub, JSON.stringify(msg));
        sentCount++;
        console.log(`Push [${msg.tag}] enviado para ${p.email}`);
      } catch (err) {
        console.warn(`Falha ao enviar Push para ${p.email}:`, err.statusCode || err.message);
        if (err && (err.statusCode === 404 || err.statusCode === 410)) {
          subscriptionInvalid = true;
        }
      }
    }

    if (subscriptionInvalid) {
      await supabase.from('profiles').update({
        push_subscription: null,
        water_reminder_enabled: false,
        next_water_reminder: null,
      }).eq('id', p.id);
    } else if (notifModified) {
      const updatePayload = { notifications: notif };
      if (nextWaterReminderIso) updatePayload.next_water_reminder = nextWaterReminderIso;
      const { error: upErr } = await supabase.from('profiles').update(updatePayload).eq('id', p.id);
      if (upErr && /column|schema cache/i.test(upErr.message || '')) {
        await supabase.from('profiles').update({ notifications: notif }).eq('id', p.id);
      }
    }
  }

  console.log(`Finalizado. Total de Web Push Notifications enviadas: ${sentCount}`);
}

run().catch(err => {
  console.error('Erro fatal no disparador de Web Push:', err);
  process.exit(1);
});
