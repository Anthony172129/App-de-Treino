'use strict';

/**
 * Rota de API (Cron Endpoint) para disparo de Web Push Notifications de Hidratação
 * Compatível com Vercel Serverless Functions (api/cron/water-reminders.js) e Node.js.
 *
 * Protegida por CRON_SECRET via header:
 *   Authorization: Bearer <CRON_SECRET>
 * (ou query string ?secret=<CRON_SECRET>)
 *
 * Fluxo (executado a cada 1 minuto por um agendador externo ou Vercel Cron):
 * 1. Busca em `profiles` onde:
 *      water_reminder_enabled = true
 *      AND next_water_reminder <= now()
 *      AND push_subscription IS NOT NULL
 * 2. Envia Web Push Notification real com `web-push` usando as chaves VAPID.
 * 3. Atualiza `next_water_reminder` para `now() + water_interval_minutes`
 *    (respeitando horário de silêncio noturno se QUIET_HOURS_ENABLED=true).
 */

const webpush = require('web-push');
const { createClient } = require('@supabase/supabase-js');

const MOTIVATIONAL_MESSAGES = [
  'Hora de beber água! Um copo agora mantém sua energia e foco lá em cima.',
  'Pausa rápida para se hidratar. Seu corpo e seus treinos agradecem!',
  'Beba 250 ml de água agora e fique cada vez mais perto da sua meta diária.',
  'Hidratação em dia = mais disposição! Tome um copo de água agora.',
];

function computeNextReminderIso(nowDate, intervalMinutes, quietHoursEnabled = false) {
  const safeInterval = Math.max(1, Number(intervalMinutes) || 30);
  const next = new Date(nowDate.getTime() + safeInterval * 60 * 1000);

  if (quietHoursEnabled) {
    // Horário de Brasília (UTC-3): silêncio entre 23:00 e 07:00
    const brHour = Number(
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        hour12: false,
      }).format(next)
    );
    if (brHour >= 23 || brHour < 7) {
      // Agenda para as 07:00 (UTC-3 = 10:00 UTC) do próximo amanhecer
      const nextMorning = new Date(next);
      if (brHour >= 23) nextMorning.setUTCDate(nextMorning.getUTCDate() + 1);
      nextMorning.setUTCHours(10, 0, 0, 0);
      return nextMorning.toISOString();
    }
  }

  return next.toISOString();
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
  const QUIET_HOURS_ENABLED = process.env.QUIET_HOURS_ENABLED === 'true';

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
    .select('id, nome, email, push_subscription, water_interval_minutes, next_water_reminder, notifications')
    .eq('water_reminder_enabled', true)
    .not('push_subscription', 'is', null)
    .lte('next_water_reminder', nowIso);

  if (error) {
    return res.status(500).json({ error: `Erro ao consultar profiles: ${error.message}` });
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
      // 2. Disparar notificação Web Push real
      await webpush.sendNotification(sub, payload);
      sent++;

      // 3. Reagendar próximo ciclo: now() + water_interval_minutes
      const nextIso = computeNextReminderIso(now, intervalMin, QUIET_HOURS_ENABLED);
      const nextNotif = {
        ...(profile.notifications || {}),
        lastWaterRemindAt: now.getTime(),
        nextWaterRemindAt: new Date(nextIso).getTime(),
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
      // Se a inscrição expirou ou foi revogada pelo navegador (404 / 410), limpa no banco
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
        // Evita loop infinito em falhas transitórias reagendando o próximo ciclo
        const retryIso = computeNextReminderIso(now, intervalMin, QUIET_HOURS_ENABLED);
        await supabase
          .from('profiles')
          .update({ next_water_reminder: retryIso })
          .eq('id', profile.id);
      }
    }
  }

  return res.status(200).json({
    ok: true,
    checked: (dueProfiles || []).length,
    sent,
    failed,
    cleaned,
    timestamp: nowIso,
  });
};
