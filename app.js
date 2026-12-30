'use strict';

/* =========================================================
   Pulso — App de Treino (Infraestrutura 100% Supabase + RBAC + IA Ready)
   - Login exclusivo (criação de contas restrita ao Administrador em /admin)
   - Ícones minimalistas monocromáticos (zero emojis na interface)
   - Notificações de Água e Alimentação: enviadas apenas para a barra de
     notificações do celular (Web Push) + pontinho em destaque (.nav-dot)
     nos botões de navegação "Água" e "Calorias" (sem banners na tela inicial).
   ========================================================= */

const ACCOUNTS_KEY = 'pulso-accounts-v2';
const SESSION_KEY = 'pulso-session-v2';
const CATALOG_CACHE_KEY = 'pulso-exercises-catalog-v1';
const AI_SETTINGS_CACHE_KEY = 'pulso-ai-settings-v1';
const SPORTS_CACHE_KEY = 'pulso-sports-catalog-v1';
const SPORT_WORKOUTS_CACHE_KEY = 'pulso-sport-workouts-v1';
const CLASSES_CACHE_KEY = 'pulso-training-classes-v1';
const CLASS_WORKOUTS_CACHE_KEY = 'pulso-class-workouts-v1';

const DEFAULT_SPORTS_NAMES = [
  'Atletismo', 'Badminton', 'Basquete', 'Beach Tennis', 'Beisebol', 'Boxe',
  'Calistenia', 'Caminhada', 'Canoagem', 'Capoeira', 'Ciclismo', 'Corrida de Rua',
  'CrossFit', 'Dança', 'Escalada', 'Esgrima', 'Fisiculturismo', 'Futebol',
  'Futebol Americano', 'Futevôlei', 'Futsal', 'Ginástica Artística',
  'Ginástica Rítmica', 'Golfe', 'Handebol', 'Hidroginástica', 'Hipismo', 'Hóquei',
  'Jiu-Jitsu', 'Judô', 'Karatê', 'Kickboxing', 'Kitesurf', 'Krav Maga', 'Kung Fu',
  'Levantamento de Peso Olímpico (LPO)', 'Luta Livre / Wrestling', 'MMA',
  'Mountain Bike (MTB)', 'Muay Thai', 'Musculação', 'Natação', 'Padel', 'Parkour',
  'Patinação', 'Pilates', 'Pole Dance', 'Polo Aquático', 'Powerlifting', 'Remo',
  'Rugby', 'Skate', 'Spinning / Bike Indoor', 'Squash', 'Stand Up Paddle (SUP)',
  'Surfe', 'Taekwondo', 'Tênis', 'Tênis de Mesa', 'Tiro com Arco', 'Trail Running',
  'Treinamento Funcional', 'Triatlo', 'Vela', 'Vôlei', 'Vôlei de Praia', 'Yoga', 'Zumba',
];

const DEFAULT_CATALOG = [
  { id: 'cat-1', nome: 'Supino reto com barra', grupo_muscular: 'Peito', equipamento: 'Barra e Banco', nivel: 'intermediario', media_url: '', ativo_ia: true },
  { id: 'cat-2', nome: 'Supino inclinado com halteres', grupo_muscular: 'Peito', equipamento: 'Halteres e Banco 30°', nivel: 'intermediario', media_url: '', ativo_ia: true },
  { id: 'cat-3', nome: 'Crucifixo na máquina (Peck Deck)', grupo_muscular: 'Peito', equipamento: 'Máquina', nivel: 'iniciante', media_url: '', ativo_ia: true },
  { id: 'cat-4', nome: 'Puxada frontal aberta', grupo_muscular: 'Costas', equipamento: 'Polia Alta', nivel: 'iniciante', media_url: '', ativo_ia: true },
  { id: 'cat-5', nome: 'Remada curvada pronada', grupo_muscular: 'Costas', equipamento: 'Barra Livre', nivel: 'avancado', media_url: '', ativo_ia: true },
  { id: 'cat-6', nome: 'Agachamento livre com barra', grupo_muscular: 'Pernas', equipamento: 'Barra e Gaiola', nivel: 'avancado', media_url: '', ativo_ia: true },
  { id: 'cat-7', nome: 'Leg press 45°', grupo_muscular: 'Pernas', equipamento: 'Máquina Leg Press', nivel: 'intermediario', media_url: '', ativo_ia: true },
  { id: 'cat-8', nome: 'Cadeira extensora', grupo_muscular: 'Pernas', equipamento: 'Máquina', nivel: 'iniciante', media_url: '', ativo_ia: true },
  { id: 'cat-9', nome: 'Desenvolvimento com halteres', grupo_muscular: 'Ombros', equipamento: 'Halteres', nivel: 'intermediario', media_url: '', ativo_ia: true },
  { id: 'cat-10', nome: 'Tríceps corda na polia', grupo_muscular: 'Tríceps', equipamento: 'Polia Alta', nivel: 'iniciante', media_url: '', ativo_ia: true },
  { id: 'cat-11', nome: 'Rosca direta com barra W', grupo_muscular: 'Bíceps', equipamento: 'Barra W', nivel: 'iniciante', media_url: '', ativo_ia: true },
];

const DEFAULT_AI_SETTINGS = {
  modelo: 'gemini-2.5-flash',
  temperatura: 0.4,
  max_exercicios_por_treino: 6,
  priorizar_catalogo: true,
  prompt_sistema: 'Você é um fisiologista do exercício e personal trainer especialista. Monte fichas de treino personalizadas usando exclusivamente os exercícios ativos na tabela exercises_catalog.',
};

const DEFAULT_STATE = {
  profile: {
    id: null,
    nome: '',
    email: '',
    avatarUrl: '',
    esporte: '',
    sportPlanEnabled: false,
    role: 'user', // cargo principal
    roles: ['user'], // múltiplos cargos ilimitados
    trainer_id: null,
    trainerName: '',
    trainerPixKey: '',
    trainerPixKeyType: 'aleatoria',
    phone: '',
    pixKey: '',
    pixKeyType: 'aleatoria',
    planDueDate: '',
    planAmount: null,
    proPlanStatus: 'trial',
    nascimento: null,
    sexo: '',
    idade: null,
    altura: null,
    altura_m: null,
    peso: null,
    atividade: null,
    objetivo: '',
    meta_agua: null,
    pontuacao: 0,
    configurado: false,
  },
  notifications: {
    enabled: true,
    waterEnabled: true,
    waterIntervalMin: 90,
    lastWaterRemindAt: 0,
    nextWaterRemindAt: 0,
    mealEnabled: true,
    mealTimes: ['08:00', '12:00', '16:00', '20:00'],
    lastMealAlarmKey: '',
    workoutEnabled: true,
    workoutTime: '18:00',
    lastWorkoutAlarmKey: '',
    lastMissedPromptAt: 0,
  },
  lastWorkoutAt: 0,
  missedReasons: [],
  trainingDays: [1, 2, 3, 4, 5, 6],
  bestStreak: 0,
  workouts: [],
  sportWorkouts: [],
  myClasses: [],
  measures: [],
  log: {},
};

const ACTIVITIES = {
  musculacao: { nome: 'Musculação', met: 5 },
  corrida: { nome: 'Corrida', met: 9.8 },
  caminhada: { nome: 'Caminhada', met: 3.8 },
  bike: { nome: 'Bicicleta', met: 7.5 },
  hiit: { nome: 'HIIT / Funcional', met: 8 },
  natacao: { nome: 'Natação', met: 7 },
  outro: { nome: 'Outro', met: 4.5 },
};

const FOODS = [
  ['Arroz branco (100g)', 130, 2.5], ['Arroz integral (100g)', 124, 2.6], ['Feijão (100g)', 76, 4.8],
  ['Frango grelhado (100g)', 165, 31], ['Carne bovina magra (100g)', 220, 26], ['Ovo cozido (1 un)', 78, 6.3],
  ['Pão francês (1 un)', 135, 4.5], ['Banana (1 un)', 89, 1.1], ['Maçã (1 un)', 72, 0.4],
  ['Aveia (30g)', 117, 4.2], ['Whey protein (30g)', 120, 24], ['Batata-doce (100g)', 86, 1.6],
  ['Leite integral (200ml)', 124, 6.4], ['Iogurte natural (170g)', 105, 6], ['Queijo branco (30g)', 80, 5.3],
  ['Salada verde (1 prato)', 25, 1.5], ['Tapioca (1 un)', 140, 0], ['Café com açúcar (1 xíc.)', 40, 0],
];

const MEAL_TYPES = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Ceia'];
const PLANNED_MEAL_TYPES = [
  'Café da manhã',
  'Lanche da manhã',
  'Almoço',
  'Lanche da tarde',
  'Jantar',
  'Ceia',
  'Pré-treino',
  'Pós-treino',
];
const FOODS_CATALOG_CACHE_KEY = 'fitpulso.foodsCatalog.v1';
const DEFAULT_FOODS_CATALOG = [
  { id: 'f-1', nome: 'Arroz branco cozido', categoria: 'Carboidratos', kcal_100g: 128, proteina_100g: 2.5 },
  { id: 'f-2', nome: 'Arroz integral cozido', categoria: 'Carboidratos', kcal_100g: 124, proteina_100g: 2.6 },
  { id: 'f-3', nome: 'Feijão carioca cozido', categoria: 'Leguminosas', kcal_100g: 76, proteina_100g: 4.8 },
  { id: 'f-4', nome: 'Peito de frango grelhado', categoria: 'Proteínas', kcal_100g: 159, proteina_100g: 32.0 },
  { id: 'f-5', nome: 'Patinho bovino moído cozido', categoria: 'Proteínas', kcal_100g: 219, proteina_100g: 35.9 },
  { id: 'f-6', nome: 'Ovo de galinha cozido', categoria: 'Proteínas', kcal_100g: 146, proteina_100g: 13.3 },
  { id: 'f-7', nome: 'Tilápia grelhada', categoria: 'Proteínas', kcal_100g: 128, proteina_100g: 26.2 },
  { id: 'f-8', nome: 'Atum em água', categoria: 'Proteínas', kcal_100g: 116, proteina_100g: 25.5 },
  { id: 'f-9', nome: 'Whey Protein concentrado', categoria: 'Suplementos', kcal_100g: 400, proteina_100g: 80.0 },
  { id: 'f-10', nome: 'Batata-doce cozida', categoria: 'Carboidratos', kcal_100g: 77, proteina_100g: 0.6 },
  { id: 'f-11', nome: 'Batata inglesa cozida', categoria: 'Carboidratos', kcal_100g: 52, proteina_100g: 1.2 },
  { id: 'f-12', nome: 'Mandioca cozida', categoria: 'Carboidratos', kcal_100g: 125, proteina_100g: 0.6 },
  { id: 'f-13', nome: 'Macarrão cozido', categoria: 'Carboidratos', kcal_100g: 131, proteina_100g: 5.0 },
  { id: 'f-14', nome: 'Pão integral', categoria: 'Carboidratos', kcal_100g: 253, proteina_100g: 9.4 },
  { id: 'f-15', nome: 'Pão francês', categoria: 'Carboidratos', kcal_100g: 300, proteina_100g: 8.0 },
  { id: 'f-16', nome: 'Aveia em flocos', categoria: 'Carboidratos', kcal_100g: 394, proteina_100g: 13.9 },
  { id: 'f-17', nome: 'Tapioca (goma hidratada)', categoria: 'Carboidratos', kcal_100g: 240, proteina_100g: 0.0 },
  { id: 'f-18', nome: 'Banana prata', categoria: 'Frutas', kcal_100g: 98, proteina_100g: 1.3 },
  { id: 'f-19', nome: 'Maçã', categoria: 'Frutas', kcal_100g: 56, proteina_100g: 0.3 },
  { id: 'f-20', nome: 'Mamão papaia', categoria: 'Frutas', kcal_100g: 40, proteina_100g: 0.5 },
  { id: 'f-21', nome: 'Leite desnatado', categoria: 'Laticínios', kcal_100g: 35, proteina_100g: 3.4 },
  { id: 'f-22', nome: 'Leite integral', categoria: 'Laticínios', kcal_100g: 61, proteina_100g: 3.2 },
  { id: 'f-23', nome: 'Iogurte natural integral', categoria: 'Laticínios', kcal_100g: 51, proteina_100g: 4.1 },
  { id: 'f-24', nome: 'Queijo minas frescal', categoria: 'Laticínios', kcal_100g: 264, proteina_100g: 17.4 },
  { id: 'f-25', nome: 'Pasta de amendoim integral', categoria: 'Gorduras boas', kcal_100g: 588, proteina_100g: 25.0 },
  { id: 'f-26', nome: 'Abacate', categoria: 'Gorduras boas', kcal_100g: 96, proteina_100g: 1.2 },
  { id: 'f-27', nome: 'Azeite de oliva extravirgem', categoria: 'Gorduras boas', kcal_100g: 884, proteina_100g: 0.0 },
  { id: 'f-28', nome: 'Salada verde mista', categoria: 'Vegetais', kcal_100g: 18, proteina_100g: 1.4 },
  { id: 'f-29', nome: 'Brócolis cozido', categoria: 'Vegetais', kcal_100g: 25, proteina_100g: 2.1 },
];
let foodsCatalog = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(FOODS_CATALOG_CACHE_KEY));
    if (Array.isArray(raw) && raw.length) return raw;
  } catch (e) { /* fallback */ }
  return [...DEFAULT_FOODS_CATALOG];
})();
function saveLocalFoodsCatalog(list) {
  if (Array.isArray(list) && list.length) {
    foodsCatalog = list;
    try { localStorage.setItem(FOODS_CATALOG_CACHE_KEY, JSON.stringify(foodsCatalog)); } catch (e) { /* ignora */ }
  }
}
const DAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const TITLES = {
  inicio: 'Início',
  treinos: 'Meus treinos',
  nutricao: 'Nutrição & Hidratação',
  medidas: 'Medidas do corpo',
  protocolos: 'Protocolos de Treino',
  alunos: 'Meus Alunos',
  configuracoes: 'Configurações',
};
const ADMIN_TITLES = {
  users: 'Gestão de Usuários e Funções',
  catalog: 'Catálogo de Exercícios Base',
  sports: 'Catálogo de Esportes',
  foods: 'Catálogo de Alimentos',
  ai: 'Configurações do Motor de IA',
  configuracoes: 'Configurações',
};
const POINTS = { treino: 40, agua: 30, alim: 30 };

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2, 10));
const sum = (arr, f) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);
const fmt = n => Math.round(n).toLocaleString('pt-BR');
const clamp01 = n => Math.max(0, Math.min(1, n));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const timeNow = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const hhmmNow = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const EMPTY_DAY = () => ({ water: [], meals: [], sessions: [] });
const isValidEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());

/* ---------- Biblioteca de Ícones Minimalistas Monocromáticos (Preto e Branco) ---------- */
const ICON = {
  trash: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 2h4v2H4V5h4zm-3 6h12l-1 12H7z"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  dumbbell: '<svg viewBox="0 0 24 24"><path d="M2 10h2V8h2v8H4v-2H2zm4-4h3v12H6zm9 0h3v12h-3zm3 2h2v2h2v4h-2v2h-2zM9 11h6v2H9z"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 2s7 7.5 7 13a7 7 0 0 1-14 0c0-5.5 7-13 7-13z"/></svg>',
  fire: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/></svg>',
  ruler: '<svg viewBox="0 0 24 24"><path d="M3 7h18v10H3zm3 0v4m3-4v2m3-2v4m3-4v2m3-2v4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  rulerInline: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M3 7h18v10H3zm3 0v4m3-4v2m3-2v4m3-4v2m3-2v4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  trophy: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/></svg>',
  bell: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>',
  check: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
  alert: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
  clock: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 11h4v2h-6V7h2z"/></svg>',
  users: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>',
  user: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
  sparkle: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>',
  db: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12 3C7.58 3 4 4.79 4 7v10c0 2.21 3.58 4 8 4s8-1.79 8-4V7c0-2.21-3.58-4-8-4zm0 2c3.87 0 6 1.5 6 2s-2.13 2-6 2-6-1.5-6-2 2.13-2 6-2zm6 12c0 .5-2.13 2-6 2s-6-1.5-6-2v-2.23c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23V17zm0-5c0 .5-2.13 2-6 2s-6-1.5-6-2V9.77C7.61 10.55 9.72 11 12 11s4.39-.45 6-1.23V12z"/></svg>',
  refresh: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>',
  plus: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>',
  dropInline: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12 2s7 7.5 7 13a7 7 0 0 1-14 0c0-5.5 7-13 7-13z"/></svg>',
  fireInline: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/></svg>',
  dumbbellInline: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M2 10h2V8h2v8H4v-2H2zm4-4h3v12H6zm9 0h3v12h-3zm3 2h2v2h2v4h-2v2h-2zM9 11h6v2H9z"/></svg>',
  logout: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>',
  moreVert: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>',
  edit: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1.003 1.003 0 0 0 0-1.42l-2.34-2.34a1.003 1.003 0 0 0-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z"/></svg>',
  shield: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>',
  wallet: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M21 7H5a2 2 0 0 1 0-4h14v2H5v14h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zm-3 8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
  link: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>',
  whatsapp: '<svg class="ic-mono" viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.81 14.07c-.24.68-1.41 1.3-1.96 1.38-.51.08-1.16.11-1.88-.12-.44-.14-1-.33-1.71-.64-3.01-1.3-4.97-4.33-5.12-4.53-.15-.2-1.22-1.63-1.22-3.11 0-1.48.77-2.21 1.05-2.51.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.68.52.25.61.85 2.09.92 2.24.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.3 1.69 2.11 1.16 1.04 2.14 1.36 2.44 1.51.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.73-.17 1.41z"/></svg>',
};

/* ---------- Cálculo de Idade por Dia, Mês e Ano ---------- */
function calcAgeFromDOB(dia, mes, ano) {
  const d = Number(dia), m = Number(mes), y = Number(ano);
  if (!d || !m || !y || y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(y, m - 1, d);
  if (check.getFullYear() !== y || check.getMonth() !== m - 1 || check.getDate() !== d) return null;
  const now = new Date();
  let age = now.getFullYear() - y;
  const mDiff = (now.getMonth() + 1) - m;
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < d)) age--;
  return age >= 5 && age <= 115 ? age : null;
}

function normalizeMeters(val) {
  let num = Number(String(val).replace(',', '.'));
  if (!num || isNaN(num)) return null;
  if (num >= 100 && num <= 250) num = +(num / 100).toFixed(2);
  if (num < 1.0 || num > 2.5) return null;
  return +num.toFixed(2);
}

/* ---------- Estado Global, Supabase e RBAC ---------- */
let currentUserEmail = null;
let currentUserId = null;
let S = structuredClone(DEFAULT_STATE);
let sb = null;
let activeExecution = null;

let allProfilesList = [];
let catalogExercises = [];
let sportsList = [];
let aiSettings = structuredClone(DEFAULT_AI_SETTINGS);
let selectedStudentId = null;

let currentArea = 'app';
let route = 'inicio';
let adminRoute = 'users';
let adminPreviewRole = 'user'; // 'user' | 'trainer' — ponto de vista selecionado pelo Admin no /app
let settingsTab = null;        // null (lista de opções) | 'lembretes' | 'conta'
let previousRouteBeforeSettings = 'inicio';
let previousAdminRouteBeforeSettings = 'users';
let nutriTab = 'resumo';       // 'resumo' | 'agua' | 'calorias'
let medidasTab = 'resumo';     // 'resumo' | 'perfil' | 'medidas'
const collapsedProtocols = new Set();
let studentMeasuresMap = {};
let activeStudentMeasuresId = null;
let editingStudentId = null;      // aluno selecionado na visão do Personal (Meus Alunos -> Editar)
let editingStudentSection = 'dados'; // 'dados' | 'medidas' | 'treinos' (sempre abre em Dados)
let studentTrainingTab = 'resumo'; // 'resumo' | 'fisico' | 'esportivo'
let myTrainingTab = 'resumo';      // 'resumo' | 'fisico' | 'esportivo' (visão do Aluno quando habilitado)
let showNewClassForm = false;     // controla abertura do formulário "Criar Turma"
let editingClassId = null;        // turma em edição na visão do Personal
let editingSportId = null;        // esporte em edição no /admin/sports
let sportWorkoutsCatalog = [];    // modelos gerais de treinos esportivos (user_id == null)
let studentSportWorkoutsMap = {}; // { [studentId]: [sportWorkout, ...] }
let trainerClasses = [];          // turmas criadas pelo Personal
let classWorkoutsMap = {};        // { [classId]: [classWorkout, ...] }
let editingClassWorkoutsId = null; // turma sendo aberta/editada na área interna da turma
let selectedClassWorkoutId = '';   // aba (quantidade de alunos) selecionada na área interna da turma
let classStudentsExpanded = false; // lista expansível de alunos da turma (normalmente fechada)
let classTabMenuOpen = false;      // caixa de configurações (3 pontos verticais) aberta na aba atual
let studentSelectedClassId = '';          // turma selecionada na tela de Treinos do aluno
let studentSelectedClassWorkoutId = '';   // aba selecionada na tela de Treinos do aluno

const PROTOCOLS_CACHE_KEY = 'pulso-protocols-v1';
let workoutProtocols = [];        // protocolos prontos do Personal Trainer

function loadLocalProtocols() {
  try {
    const raw = localStorage.getItem(PROTOCOLS_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveLocalProtocols(list) {
  workoutProtocols = Array.isArray(list) ? list : [];
  try { localStorage.setItem(PROTOCOLS_CACHE_KEY, JSON.stringify(workoutProtocols)); } catch (e) { /* ignora */ }
}

function resetAlunosViewState() {
  editingStudentId = null;
  editingStudentSection = 'dados';
  editingClassWorkoutsId = null;
  classStudentsExpanded = false;
  classTabMenuOpen = false;
  showNewClassForm = false;
  editingClassId = null;
}

function getCatalogPool(tipo = 'fisico', esporte = '') {
  const targetTipo = tipo === 'esportivo' ? 'esportivo' : 'fisico';
  const targetSport = String(esporte || '').trim().toLowerCase();
  return (catalogExercises || []).filter(ex => {
    const exTipo = ex.tipo === 'esportivo' ? 'esportivo' : 'fisico';
    if (exTipo !== targetTipo) return false;
    if (targetTipo === 'esportivo' && targetSport) {
      const exSport = String(ex.esporte || '').trim().toLowerCase();
      return !exSport || exSport === targetSport;
    }
    return true;
  });
}

function getCatalogGroups(tipo = 'fisico', esporte = '') {
  const pool = getCatalogPool(tipo, esporte);
  const set = new Set();
  pool.forEach(ex => {
    const g = String(ex.grupo_muscular || '').trim();
    if (g) set.add(g);
  });
  return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
}

function getCatalogExercisesByGroup(tipo = 'fisico', esporte = '', grupo = '') {
  const pool = getCatalogPool(tipo, esporte);
  const gNorm = String(grupo || '').trim().toLowerCase();
  return pool
    .filter(ex => !gNorm || String(ex.grupo_muscular || '').trim().toLowerCase() === gNorm)
    .sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR', { sensitivity: 'base' }));
}

let editingCatalogId = null;
let editingFoodId = null;

function extractYouTubeId(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  const m = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  return m ? m[1] : '';
}

function renderExerciseMediaFallback(message = 'Demonstração indisponível') {
  return `<div class="emp-fallback" role="img" aria-label="${esc(message)}">
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 10h2V8h2v8H4v-2H2zm4-4h3v12H6zm9 0h3v12h-3zm3 2h2v2h2v4h-2v2h-2zM9 11h6v2H9z"/></svg>
    <span>${esc(message)}</span>
  </div>`;
}

window.handleExerciseMediaError = function handleExerciseMediaError(el) {
  const box = el?.closest?.('.emp-box');
  if (!box) return;
  box.classList.remove('emp-16x9');
  box.innerHTML = renderExerciseMediaFallback('Demonstração indisponível');
};

/**
 * Componente reutilizável ExerciseMediaPlayer
 * Detecta automaticamente YouTube (watch/youtu.be/shorts/embed), vídeos diretos (.mp4/.webm/.ogg)
 * e imagens/GIFs (.gif/.webp/.png/.jpg), com fallback limpo em caso de URL vazia ou erro.
 */
function ExerciseMediaPlayer(url, title = 'Demonstração do exercício') {
  const cleanUrl = String(url || '').trim();
  const safeTitle = String(title || 'Demonstração do exercício').trim();

  if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) {
    return `<div class="emp-box">${renderExerciseMediaFallback('Demonstração indisponível')}</div>`;
  }

  // A) Links do YouTube (watch?v=, youtu.be/, shorts/, embed/)
  const ytId = extractYouTubeId(cleanUrl);
  if (ytId) {
    const embedUrl = `https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1`;
    return `<div class="emp-box emp-16x9">
      <iframe
        class="emp-iframe"
        src="${esc(embedUrl)}"
        title="${esc(safeTitle)}"
        frameborder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
        loading="lazy"
      ></iframe>
    </div>`;
  }

  // B) Vídeos diretos (.mp4, .webm, .ogg, .mov, .m4v — inclusive Supabase Storage e Pexels)
  if (/\.(mp4|webm|ogg|mov|m4v)(?:$|[?#])/i.test(cleanUrl)) {
    return `<div class="emp-box">
      <video
        class="emp-video"
        src="${esc(cleanUrl)}"
        aria-label="${esc(safeTitle)}"
        autoplay
        loop
        muted
        playsinline
        preload="metadata"
        onerror="window.handleExerciseMediaError(this)"
      ></video>
    </div>`;
  }

  // C) Imagens e GIFs animados (.gif, .webp, .png, .jpg, .jpeg, .avif, .svg ou URL de imagem direta)
  return `<div class="emp-box">
    <img
      class="emp-img"
      src="${esc(cleanUrl)}"
      alt="${esc(safeTitle)}"
      loading="lazy"
      onerror="window.handleExerciseMediaError(this)"
    />
  </div>`;
}

function findCatalogExerciseByName(name) {
  const target = String(name || '').trim().toLowerCase();
  if (!target) return null;
  return (catalogExercises || []).find(ex => String(ex.nome || '').trim().toLowerCase() === target) || null;
}

function openExerciseMediaModal({ nome = '', media_url = '', instrucoes = '', observacoes = '', grupo_muscular = '', equipamento = '' } = {}) {
  const dlg = $('#exercise-media-dialog');
  const content = $('#exercise-media-dialog-content');
  if (!dlg || !content) return;

  const cat = findCatalogExerciseByName(nome);
  const resolvedUrl = media_url || cat?.media_url || '';
  const resolvedGroup = grupo_muscular || cat?.grupo_muscular || '';
  const resolvedEquip = equipamento || cat?.equipamento || '';
  const resolvedInstr = instrucoes || cat?.instrucoes || '';

  content.innerHTML = `
    <div style="display:grid;gap:12px">
      <div>
        <h2 style="margin:0 0 6px">${esc(nome || 'Detalhes do exercício')}</h2>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${resolvedGroup ? `<span class="role-chip user">${esc(resolvedGroup)}</span>` : ''}
          ${resolvedEquip ? `<span class="role-chip">${esc(resolvedEquip)}</span>` : ''}
        </div>
      </div>
      ${ExerciseMediaPlayer(resolvedUrl, nome || 'Demonstração do exercício')}
      ${resolvedInstr ? `
        <div style="padding:10px 12px;border-radius:12px;background:var(--bg-2);border:1px solid var(--line)">
          <div class="eyebrow" style="margin:0 0 4px">Instruções de execução</div>
          <p class="note" style="margin:0;color:var(--text)">${esc(resolvedInstr)}</p>
        </div>` : ''}
      ${observacoes ? `
        <div style="padding:10px 12px;border-radius:12px;background:var(--bg-2);border:1px solid var(--line)">
          <div class="eyebrow" style="margin:0 0 4px;color:var(--lime)">Observações do Personal</div>
          <p class="note" style="margin:0;color:var(--text)">${esc(observacoes)}</p>
        </div>` : ''}
    </div>`;
  dlg.showModal();
}

const PROTO_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function protocolDayLetter(idx) {
  return PROTO_LETTERS[idx] || String(idx + 1);
}

function normalizeProtocolTreinos(pr) {
  if (!pr) return [];
  let raw = null;
  if (Array.isArray(pr.treinos) && pr.treinos.length) {
    raw = pr.treinos;
  } else if (pr.exercicios && !Array.isArray(pr.exercicios) && Array.isArray(pr.exercicios.treinos)) {
    raw = pr.exercicios.treinos;
  } else if (Array.isArray(pr.exercicios) && pr.exercicios.length) {
    raw = [{
      letra: 'A',
      nome: 'Treino A',
      foco: pr.foco || '',
      exercicios: pr.exercicios,
    }];
  }
  if (!raw || !raw.length) return [];
  return raw.map((t, idx) => {
    const letra = String(t.letra || protocolDayLetter(idx)).trim().toUpperCase();
    return {
      letra,
      nome: String(t.nome || `Treino ${letra}`).trim(),
      foco: String(t.foco || '').trim(),
      exercicios: Array.isArray(t.exercicios) ? t.exercicios.map(ex => ({
        grupo_muscular: String(ex.grupo_muscular || '').trim(),
        nome: String(ex.nome || '').trim(),
        series: Math.max(1, Number(ex.series) || 3),
        reps: String(ex.reps || '10-12').trim(),
        observacoes: String(ex.observacoes || '').trim(),
      })).filter(ex => ex.nome) : [],
    };
  }).filter(t => t.exercicios.length > 0);
}

async function insertWorkoutExercisesSafe(workoutId, exercicios) {
  if (!sb || !workoutId || !exercicios.length) return;
  const fullPayload = exercicios.map((ex, idx) => ({
    workout_id: workoutId,
    nome: ex.nome,
    series: ex.series,
    reps: ex.reps,
    carga: ex.carga || '',
    observacoes: ex.observacoes || '',
    ordem: idx + 1,
  }));
  const { error } = await sb.from('workout_exercises').insert(fullPayload);
  if (error && /column|schema cache/i.test(error.message || '')) {
    const basePayload = exercicios.map((ex, idx) => ({
      workout_id: workoutId,
      nome: ex.nome,
      series: ex.series,
      reps: ex.reps,
      carga: ex.carga || '',
      ordem: idx + 1,
    }));
    await sb.from('workout_exercises').insert(basePayload);
  }
}

async function applyProtocolToStudent(protocolId, studentId) {
  const proto = workoutProtocols.find(p => String(p.id) === String(protocolId));
  if (!proto) return toast('Protocolo não encontrado.');
  if (!studentId) return toast('Selecione para quem aplicar o protocolo.');

  const treinos = normalizeProtocolTreinos(proto);
  if (!treinos.length) return toast('Este protocolo não possui treinos cadastrados.');

  const isSelf = studentId === '__self__' || (currentUserId && String(studentId) === String(currentUserId));
  const resolvedUserId = isSelf ? (currentUserId || '') : String(studentId);
  const stProfile = isSelf ? null : allProfilesList.find(u => String(u.id) === String(studentId));
  const isSport = proto.tipo === 'esportivo';

  if (isSport) {
    const targetList = isSelf ? (S.sportWorkouts ||= []) : (studentSportWorkoutsMap[String(studentId)] ||= []);
    for (const tr of treinos) {
      const itens = (tr.exercicios || []).map(ex => ({
        nome: ex.nome,
        grupo_muscular: ex.grupo_muscular || '',
        series: Math.max(1, Number(ex.series) || 3),
        reps: String(ex.reps || '10 min'),
        observacoes: ex.observacoes || '',
      }));
      const newSw = {
        id: uid(),
        user_id: resolvedUserId || null,
        trainer_id: isSelf ? null : (currentUserId || null),
        esporte: proto.esporte || (isSelf ? (S.profile.esporte || '') : (stProfile?.esporte || '')),
        nome: `${proto.nome} — ${tr.nome}`,
        foco: tr.foco || proto.foco || '',
        descricao: '',
        itens,
      };
      if (sb && resolvedUserId && String(resolvedUserId).length > 10) {
        try {
          const { data: row } = await sb.from('sport_workouts').insert({
            user_id: resolvedUserId,
            trainer_id: isSelf ? null : (currentUserId || null),
            esporte: newSw.esporte,
            nome: newSw.nome,
            foco: newSw.foco,
            descricao: '',
            itens,
            ordem: targetList.length + 1,
          }).select().single();
          if (row?.id) newSw.id = row.id;
        } catch (e) { /* salva local */ }
      }
      targetList.push(newSw);
    }
    const labelCount = `${treinos.length} ${treinos.length === 1 ? 'treino' : 'treinos'}`;
    if (isSelf) {
      commit(`Protocolo esportivo "${proto.nome}" (${labelCount}) aplicado aos seus treinos`);
      return;
    }
    if (stProfile?.email) {
      const localSt = loadUserState(stProfile.email);
      localSt.sportWorkouts = targetList;
      localStorage.setItem(userStorageKey(stProfile.email), JSON.stringify(localSt));
    }
    render();
    toast(`Protocolo esportivo "${proto.nome}" (${labelCount}) aplicado para ${stProfile?.nome || 'o aluno'}`);
    return;
  }

  const targetList = isSelf ? (S.workouts ||= []) : (studentWorkoutsMap[String(studentId)] ||= []);
  for (const tr of treinos) {
    const exercicios = (tr.exercicios || []).map(ex => ({
      nome: ex.nome,
      grupo_muscular: ex.grupo_muscular || '',
      series: Math.max(1, Number(ex.series) || 3),
      reps: String(ex.reps || '10-12'),
      carga: '',
      observacoes: ex.observacoes || '',
    }));

    const newW = {
      id: uid(),
      user_id: resolvedUserId || null,
      trainer_id: isSelf ? null : (currentUserId || null),
      nome: tr.nome || `${proto.nome}`,
      foco: tr.foco || proto.foco || '',
      exercicios,
    };

    if (sb && resolvedUserId && String(resolvedUserId).length > 10) {
      try {
        const { data: wRow } = await sb.from('workouts').insert({
          user_id: resolvedUserId,
          trainer_id: isSelf ? null : (currentUserId || null),
          nome: newW.nome,
          foco: newW.foco,
          ordem: targetList.length + 1,
        }).select().single();
        if (wRow?.id) {
          newW.id = wRow.id;
          await insertWorkoutExercisesSafe(wRow.id, exercicios);
        }
      } catch (e) { /* salva local */ }
    }

    targetList.push(newW);
  }

  const labelCount = `${treinos.length} ${treinos.length === 1 ? 'treino' : 'treinos'}`;
  if (isSelf) {
    commit(`Protocolo "${proto.nome}" (${labelCount}) aplicado aos seus treinos`);
    return;
  }
  if (stProfile?.email) {
    const localSt = loadUserState(stProfile.email);
    localSt.workouts = targetList;
    localStorage.setItem(userStorageKey(stProfile.email), JSON.stringify(localSt));
  }
  render();
  toast(`Protocolo "${proto.nome}" (${labelCount}) aplicado para ${stProfile?.nome || 'o aluno'}`);
}

function formatGroupSizeLabel(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'Turma';
  if (/^\d+$/.test(s)) return `${s} ${Number(s) === 1 ? 'aluno' : 'alunos'}`;
  if (s === '4+') return '4 ou mais';
  return s;
}

function getClassTabs(classId) {
  const saved = classWorkoutsMap[String(classId)];
  const list = Array.isArray(saved) ? [...saved] : [];
  if (!list.length) {
    return [
      { id: `default-${classId}-2`, class_id: String(classId), group_size: '2 alunos', nome: '2 alunos', foco: '', descricao: '', itens: [], ordem: 1, isVirtual: true },
      { id: `default-${classId}-3`, class_id: String(classId), group_size: '3 alunos', nome: '3 alunos', foco: '', descricao: '', itens: [], ordem: 2, isVirtual: true },
      { id: `default-${classId}-4`, class_id: String(classId), group_size: '4 alunos', nome: '4 alunos', foco: '', descricao: '', itens: [], ordem: 3, isVirtual: true },
    ];
  }
  return list.sort((a, b) => {
    const na = parseInt(String(a.nome || a.group_size || '').match(/\d+/)?.[0] || '999', 10);
    const nb = parseInt(String(b.nome || b.group_size || '').match(/\d+/)?.[0] || '999', 10);
    if (na !== nb) return na - nb;
    return (a.ordem || 0) - (b.ordem || 0);
  });
}

async function persistClassWorkoutTab(classId, tabObj) {
  const cid = String(classId);
  const currentList = Array.isArray(classWorkoutsMap[cid]) ? [...classWorkoutsMap[cid]] : [];
  const isVirtual = Boolean(tabObj.isVirtual) || String(tabObj.id || '').startsWith('default-');
  const existing = !isVirtual ? currentList.find(x => String(x.id) === String(tabObj.id)) : null;

  const cleanLabel = formatGroupSizeLabel(tabObj.nome || tabObj.group_size);
  const payload = {
    class_id: cid,
    trainer_id: currentUserId || null,
    group_size: cleanLabel,
    nome: cleanLabel,
    foco: tabObj.foco || '',
    descricao: tabObj.descricao || '',
    itens: Array.isArray(tabObj.itens) ? tabObj.itens : [],
    ordem: tabObj.ordem || (currentList.length + 1),
  };

  let savedId = existing ? existing.id : uid();
  if (sb && cid.length > 10) {
    try {
      if (existing && String(existing.id).length > 10) {
        await sb.from('class_workouts').update({
          group_size: payload.group_size,
          nome: payload.nome,
          foco: payload.foco,
          descricao: payload.descricao,
          itens: payload.itens,
        }).eq('id', existing.id);
      } else {
        const { data: row } = await sb.from('class_workouts').insert(payload).select().single();
        if (row?.id) savedId = row.id;
      }
    } catch (e) { /* salva local */ }
  }

  const savedObj = { id: savedId, ...payload };
  let nextList;
  if (existing) {
    nextList = currentList.map(x => (String(x.id) === String(existing.id) ? savedObj : x));
  } else if (!currentList.length) {
    const defaults = getClassTabs(cid).filter(d => String(d.id) !== String(tabObj.id));
    const materialized = [];
    for (const d of defaults) {
      let defId = uid();
      const defPayload = {
        class_id: cid,
        trainer_id: currentUserId || null,
        group_size: d.group_size,
        nome: d.nome,
        foco: '',
        descricao: '',
        itens: [],
        ordem: d.ordem,
      };
      if (sb && cid.length > 10) {
        try {
          const { data: r } = await sb.from('class_workouts').insert(defPayload).select().single();
          if (r?.id) defId = r.id;
        } catch (e) { /* salva local */ }
      }
      materialized.push({ id: defId, ...defPayload });
    }
    nextList = [...materialized, savedObj];
  } else {
    nextList = [...currentList, savedObj];
  }
  saveLocalClassWorkouts({ ...classWorkoutsMap, [cid]: nextList });
  return savedObj;
}

let settingsDropdownOpen = false;
let adminPreviewRoles = ['user'];

const ALL_ROLES = ['user', 'particular', 'trainer', 'coach', 'nutritionist', 'admin'];
const APP_PREVIEWABLE_ROLES = ['user', 'particular', 'trainer', 'coach', 'nutritionist'];

const ROLE_LABELS = {
  user: 'Aluno',
  particular: 'User (Particular)',
  trainer: 'Personal Trainer',
  coach: 'Técnico',
  nutritionist: 'Nutricionista',
  admin: 'Administrador',
};

const ROLE_SHORT_LABELS = {
  user: 'Aluno',
  particular: 'Particular',
  trainer: 'Personal',
  coach: 'Técnico',
  nutritionist: 'Nutri',
  admin: 'Admin',
};

function normalizeRoles(inputRole, inputRoles) {
  const list = [];
  if (Array.isArray(inputRoles)) {
    inputRoles.forEach(r => {
      const clean = String(r || '').trim().toLowerCase();
      if (ALL_ROLES.includes(clean) && !list.includes(clean)) list.push(clean);
    });
  }
  const primary = String(inputRole || '').trim().toLowerCase();
  if (ALL_ROLES.includes(primary) && !list.includes(primary)) {
    list.push(primary);
  }
  return list.length ? list : ['user'];
}

function getPrimaryRole(roles) {
  const arr = normalizeRoles(null, roles);
  for (const r of ['admin', 'trainer', 'coach', 'nutritionist', 'particular', 'user']) {
    if (arr.includes(r)) return r;
  }
  return 'user';
}

function getUserRoles(profileObj) {
  if (!profileObj) return ['user'];
  const fromNotif = Array.isArray(profileObj.notifications?.roles) ? profileObj.notifications.roles : null;
  const fromCol = Array.isArray(profileObj.roles) && profileObj.roles.length ? profileObj.roles : fromNotif;
  return normalizeRoles(profileObj.role, fromCol);
}

function formatRolesLabels(roles, short = false) {
  const map = short ? ROLE_SHORT_LABELS : ROLE_LABELS;
  return normalizeRoles(null, roles).map(r => map[r] || r).join(' · ');
}

function isRealAdmin() {
  return getUserRoles(S.profile).includes('admin');
}

// Retorna o conjunto de cargos efetivos no /app (permite ao Admin simular qualquer combinação de cargos)
function getEffectiveRoles() {
  if (isRealAdmin() && currentArea === 'app') {
    const valid = (Array.isArray(adminPreviewRoles) ? adminPreviewRoles : [adminPreviewRole])
      .filter(r => APP_PREVIEWABLE_ROLES.includes(r));
    return valid.length ? [...new Set(valid)] : ['user'];
  }
  return getUserRoles(S.profile);
}

// Retorna o cargo principal efetivo (mantido para compatibilidade com estilos e labels)
function getEffectiveRole() {
  return getPrimaryRole(getEffectiveRoles());
}

const toRolesArr = r => (Array.isArray(r) ? r : (typeof r === 'string' ? [r] : getEffectiveRoles()));
const hasAnyRole = (allowed, r) => toRolesArr(r).some(x => allowed.includes(x));

// Aluno puro: apenas cargo 'user' (nenhum cargo profissional/particular/admin)
const isPureStudent = (r = getEffectiveRoles()) => {
  const arr = toRolesArr(r);
  return arr.length > 0 && arr.every(x => x === 'user');
};

// Gestão de alunos: Personal, Técnico, Nutricionista (ou Admin)
const canManageStudents = (r = getEffectiveRoles()) => hasAnyRole(['trainer', 'coach', 'nutritionist', 'admin'], r);

// Treinos FÍSICOS de alunos: apenas Personal (ou Admin)
const canManagePhysicalStudentWorkouts = (r = getEffectiveRoles()) => hasAnyRole(['trainer', 'admin'], r);

// Treinos ESPORTIVOS de alunos: apenas Técnico (ou Admin) — Personal NÃO cria treinos esportivos
const canManageSportStudentWorkouts = (r = getEffectiveRoles()) => hasAnyRole(['coach', 'admin'], r);

// Turmas: apenas Técnico (ou Admin) — Personal NÃO cria turmas
const canManageClasses = (r = getEffectiveRoles()) => hasAnyRole(['coach', 'admin'], r);

// Prescrever Dieta/Nutrição para alunos: apenas Nutricionista (ou Admin) — Personal NÃO prescreve dieta
const canPrescribeStudentNutrition = (r = getEffectiveRoles()) => hasAnyRole(['nutritionist', 'admin'], r);

// Próprios treinos físicos: Personal, User (Particular) ou Admin
const canManageOwnPhysicalWorkouts = (r = getEffectiveRoles()) => hasAnyRole(['trainer', 'particular', 'admin'], r);

// Próprios treinos esportivos: Técnico, User (Particular) ou Admin
const canManageOwnSportWorkouts = (r = getEffectiveRoles()) => hasAnyRole(['coach', 'particular', 'admin'], r);

// Helpers agregados
const canManageOwnWorkouts = (r = getEffectiveRoles()) => canManageOwnPhysicalWorkouts(r) || canManageOwnSportWorkouts(r);
const canManageStudentWorkouts = (r = getEffectiveRoles()) => canManagePhysicalStudentWorkouts(r) || canManageSportStudentWorkouts(r);
const canAccessProtocols = (r = getEffectiveRoles()) => canManagePhysicalStudentWorkouts(r) || canManageSportStudentWorkouts(r);

// Protocolos são estritamente particulares ao profissional que os criou
const isMyProtocol = p => Boolean(p && p.trainer_id && currentUserId && String(p.trainer_id) === String(currentUserId));

let inicioProTab = null;
let activeInicioProTabs = [];

/* ---------- Convites Únicos (24h, Uso Único) & Cobrança / PIX ---------- */
const INVITES_CACHE_KEY = 'fitpulso.invites.v1';
const PIX_KEY_TYPES = {
  cpf: 'CPF',
  cnpj: 'CNPJ',
  email: 'E-mail',
  telefone: 'Telefone',
  aleatoria: 'Chave aleatória',
};

function loadLocalInvites() {
  try {
    const raw = JSON.parse(localStorage.getItem(INVITES_CACHE_KEY) || '[]');
    const nowMs = Date.now();
    const valid = Array.isArray(raw) ? raw.filter(i => i && !i.used_at && Number(i.expires_at_ms || 0) > nowMs) : [];
    localStorage.setItem(INVITES_CACHE_KEY, JSON.stringify(valid));
    return valid;
  } catch (e) { return []; }
}
function saveLocalInvites(list) {
  try { localStorage.setItem(INVITES_CACHE_KEY, JSON.stringify(list || [])); } catch (e) { /* ignora */ }
}

function randomCode(len, alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') {
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

function buildInviteUrl(token) {
  try {
    const base = `${location.origin}${location.pathname}`;
    return `${base}#/convite?token=${encodeURIComponent(token)}`;
  } catch (e) {
    return `#/convite?token=${encodeURIComponent(token)}`;
  }
}

async function generateUniqueInvite() {
  const token = randomCode(14, 'abcdefghjkmnpqrstuvwxyz23456789');
  const verificationKey = `PULSO-${randomCode(4)}`;
  const expiresAtMs = Date.now() + 24 * 60 * 60 * 1000;
  const expiresAtIso = new Date(expiresAtMs).toISOString();
  const trainerName = S.profile.nome || currentUserEmail || 'Seu Profissional';

  if (sb && currentUserId && String(currentUserId).length > 10) {
    try {
      await sb.from('invite_tokens').delete().lt('expires_at', new Date().toISOString());
      await sb.from('invite_tokens').insert({
        token,
        verification_key: verificationKey,
        trainer_id: currentUserId,
        trainer_name: trainerName,
        expires_at: expiresAtIso,
      });
    } catch (e) { /* fallback local */ }
  }

  const inv = {
    token,
    verification_key: verificationKey,
    trainer_id: currentUserId,
    trainer_name: trainerName,
    expires_at: expiresAtIso,
    expires_at_ms: expiresAtMs,
    used_at: null,
  };
  const existing = loadLocalInvites();
  saveLocalInvites([inv, ...existing]);
  return { ...inv, url: buildInviteUrl(token) };
}

async function openInviteStudentDialog() {
  if (!canManageStudents()) return toast('Apenas profissionais podem gerar links de convite.');
  const dlg = $('#invite-student-dialog');
  const body = $('#invite-student-dialog-body');
  if (!dlg || !body) return;

  body.innerHTML = '<p class="note" style="margin:0">Gerando link e chave única válida por 24 horas...</p>';
  if (!dlg.open) dlg.showModal();

  const inv = await generateUniqueInvite();
  const waMessage = `Olá! Te convidei para o Pulso.\n\nAcesse o link para fazer seu cadastro:\n${inv.url}\n\nChave de verificação única (válida por 24h):\n${inv.verification_key}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(waMessage)}`;

  body.innerHTML = `
    <div>
      <h2 style="margin:0">${ICON.link} Convidar Aluno</h2>
      <p class="note" style="margin:4px 0 0">Este convite é de <b>uso único</b> e expira automaticamente em <b>24 horas</b>.</p>
    </div>

    <div class="invite-key-box">
      <div class="eyebrow" style="margin:0;text-align:center">Chave de verificação única</div>
      <div class="invite-key-code">${esc(inv.verification_key)}</div>
      <button type="button" class="btn ghost small" data-action="copy-text" data-id="${esc(inv.verification_key)}" style="width:100%;justify-content:center">Copiar chave</button>
    </div>

    <label class="field">
      <span>Link de convite</span>
      <div style="display:flex;gap:8px">
        <input type="text" readonly value="${esc(inv.url)}" style="font-size:.82rem" />
        <button type="button" class="btn ghost small" data-action="copy-text" data-id="${esc(inv.url)}" style="flex:none">Copiar</button>
      </div>
    </label>

    <a href="${esc(waHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp" style="text-decoration:none;justify-content:center">
      ${ICON.whatsapp}<span>Chamar no WhatsApp</span>
    </a>`;
}

function setAuthMode(mode = 'login', inviteMeta = null) {
  const loginP = $('#auth-panel-login');
  const proP = $('#auth-panel-pro');
  const invP = $('#auth-panel-invite');
  if (!loginP || !proP || !invP) return;
  loginP.style.display = mode === 'login' ? '' : 'none';
  proP.style.display = mode === 'pro' ? '' : 'none';
  invP.style.display = mode === 'invite' ? '' : 'none';

  const errs = ['#login-error', '#pro-signup-error', '#invite-signup-error'];
  errs.forEach(s => { const el = $(s); if (el) el.textContent = ''; });

  if (mode === 'invite') {
    const banner = $('#invite-trainer-banner');
    const tokInput = $('#inv-token-input');
    if (inviteMeta?.token && tokInput) tokInput.value = inviteMeta.token;
    if (banner) {
      banner.textContent = inviteMeta?.trainer_name
        ? `Convite de ${inviteMeta.trainer_name} · Informe a chave única para concluir.`
        : 'Informe a chave única enviada pelo seu profissional.';
    }
  }
}

function extractInviteTokenFromUrl() {
  try {
    const searchParams = new URLSearchParams(location.search || '');
    if (searchParams.get('invite')) return searchParams.get('invite').trim();
    if (searchParams.get('token')) return searchParams.get('token').trim();
    const h = String(location.hash || '');
    const qIdx = h.indexOf('?');
    if (qIdx >= 0) {
      const hp = new URLSearchParams(h.slice(qIdx + 1));
      if (hp.get('token')) return hp.get('token').trim();
      if (hp.get('invite')) return hp.get('invite').trim();
    }
  } catch (e) { /* ignora */ }
  return '';
}

async function checkIncomingInviteUrl() {
  const token = extractInviteTokenFromUrl();
  if (!token) return false;
  let meta = { token, trainer_name: '' };

  if (sb) {
    try {
      const { data } = await sb.rpc('validate_invite', { p_token: token, p_key: null });
      if (data && data.valid) {
        meta.trainer_name = data.trainer_name || '';
      } else if (data && data.error) {
        setAuthMode('invite', meta);
        const errEl = $('#invite-signup-error');
        if (errEl) errEl.textContent = data.error;
        return true;
      }
    } catch (e) { /* fallback local */ }
  }
  if (!meta.trainer_name) {
    const localInv = loadLocalInvites().find(i => i.token === token);
    if (localInv) meta.trainer_name = localInv.trainer_name || '';
  }
  setAuthMode('invite', meta);
  return true;
}

function getDaysUntilDue(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(String(dateStr))) return null;
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  const due = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((due.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

function addDaysToDateStr(baseDateStr, days = 30) {
  let base;
  if (baseDateStr && /^\d{4}-\d{2}-\d{2}/.test(String(baseDateStr))) {
    const [y, m, d] = String(baseDateStr).slice(0, 10).split('-').map(Number);
    base = new Date(y, m - 1, d);
    const today = new Date();
    const todayFloor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (base < todayFloor) base = todayFloor;
  } else {
    base = new Date();
  }
  base.setDate(base.getDate() + days);
  return `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}`;
}

function formatDateBR(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(String(dateStr))) return 'Não definido';
  const [y, m, d] = String(dateStr).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

function formatCurrencyBR(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return '';
  return `R$ ${n.toFixed(2).replace('.', ',')}`;
}

function sortSports(list) {
  return [...(list || [])].sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR', { sensitivity: 'base' }));
}
function loadLocalSports() {
  try {
    const raw = localStorage.getItem(SPORTS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return sortSports(parsed);
    }
  } catch (e) { /* ignora */ }
  return sortSports(DEFAULT_SPORTS_NAMES.map((nome, idx) => ({ id: `sp-${idx + 1}`, nome })));
}
function saveLocalSports(list) {
  sportsList = sortSports(list);
  localStorage.setItem(SPORTS_CACHE_KEY, JSON.stringify(sportsList));
}
function loadLocalSportWorkouts() {
  try {
    const raw = localStorage.getItem(SPORT_WORKOUTS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignora */ }
  return [];
}
function saveLocalSportWorkouts(list) {
  sportWorkoutsCatalog = Array.isArray(list) ? list : [];
  localStorage.setItem(SPORT_WORKOUTS_CACHE_KEY, JSON.stringify(sportWorkoutsCatalog));
}
function loadLocalClasses() {
  try {
    const raw = localStorage.getItem(CLASSES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignora */ }
  return [];
}
function saveLocalClasses(list) {
  trainerClasses = Array.isArray(list) ? list : [];
  localStorage.setItem(CLASSES_CACHE_KEY, JSON.stringify(trainerClasses));
}
function loadLocalClassWorkouts() {
  try {
    const raw = localStorage.getItem(CLASS_WORKOUTS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) { /* ignora */ }
  return {};
}
function saveLocalClassWorkouts(map) {
  classWorkoutsMap = map && typeof map === 'object' ? map : {};
  localStorage.setItem(CLASS_WORKOUTS_CACHE_KEY, JSON.stringify(classWorkoutsMap));
}

// Detecta se existem campos em branco em Dados, Medidas ou Treinos de um aluno
function getStudentMissingInfo(st, stMeasures = [], stWorkouts = [], stSportWorkouts = []) {
  const dob = st?.nascimento;
  const hasDob = Boolean(dob && dob.dia && dob.mes && dob.ano);
  const dadosMissing = !st?.nome || !hasDob || !st?.sexo || !st?.altura_m || !st?.peso || !st?.atividade || !st?.objetivo;

  const measureKeys = ['peso', 'cintura', 'quadril', 'peito', 'braco', 'coxa', 'gordura'];
  const latestMeasure = [...(stMeasures || [])].sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')))[0];
  const medidasMissing = !latestMeasure || measureKeys.some(k => latestMeasure[k] == null || latestMeasure[k] === '');

  const sportEnabled = Boolean(st?.sport_plan_enabled ?? st?.notifications?.sportPlanEnabled ?? false);
  const treinosMissing = !(stWorkouts || []).length || (sportEnabled && !(stSportWorkouts || []).length);

  return {
    dadosMissing,
    medidasMissing,
    treinosMissing,
    anyMissing: dadosMissing || medidasMissing || treinosMissing,
  };
}

function formatStopwatch(ms) {
  const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const hh = Math.floor(totalSec / 3600);
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  return `${pad(hh)}:${pad(mm)}:${pad(ss)}`;
}

function resizePhotoFile(file, maxDim = 540) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Imagem inválida'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });
}

function loadAccounts() {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {}; }
  catch (e) { return {}; }
}
function saveAccounts(accs) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accs));
}
function userStorageKey(email) {
  return `pulso-user-data-${String(email || '').toLowerCase().trim()}`;
}

function loadLocalCatalog() {
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignora */ }
  return structuredClone(DEFAULT_CATALOG);
}
function saveLocalCatalog(list) {
  catalogExercises = list;
  localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(list));
}

function loadLocalAiSettings() {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_CACHE_KEY);
    if (raw) return { ...DEFAULT_AI_SETTINGS, ...JSON.parse(raw) };
  } catch (e) { /* ignora */ }
  return structuredClone(DEFAULT_AI_SETTINGS);
}
function saveLocalAiSettings(cfg) {
  aiSettings = { ...DEFAULT_AI_SETTINGS, ...cfg };
  localStorage.setItem(AI_SETTINGS_CACHE_KEY, JSON.stringify(aiSettings));
}

function hydrateState(saved) {
  const base = structuredClone(DEFAULT_STATE);
  if (!saved) return base;
  const merged = {
    ...base,
    ...saved,
    profile: { ...base.profile, ...(saved.profile || {}) },
    notifications: { ...base.notifications, ...(saved.notifications || {}) },
    missedReasons: saved.missedReasons || [],
  };
  // Remove treinos demonstrativos antigos ('a', 'b', 'c') que possam estar no localStorage
  if (Array.isArray(merged.workouts)) {
    merged.workouts = merged.workouts.filter(w => !['a', 'b', 'c'].includes(String(w.id)));
  }
  if (!['admin', 'trainer', 'user'].includes(merged.profile.role)) {
    merged.profile.role = 'user';
  }
  if (merged.profile.nascimento) {
    const calc = calcAgeFromDOB(merged.profile.nascimento.dia, merged.profile.nascimento.mes, merged.profile.nascimento.ano);
    if (calc != null) merged.profile.idade = calc;
  }
  if (!merged.profile.altura_m && merged.profile.altura) {
    merged.profile.altura_m = +(merged.profile.altura / 100).toFixed(2);
  }
  return merged;
}

function loadUserState(email) {
  try {
    const raw = localStorage.getItem(userStorageKey(email));
    if (raw) return hydrateState(JSON.parse(raw));
  } catch (e) { /* ignora */ }
  return structuredClone(DEFAULT_STATE);
}

function saveLocalState() {
  if (!currentUserEmail) return;
  S.bestStreak = Math.max(S.bestStreak || 0, streak());
  if (S.profile.nascimento) {
    const calc = calcAgeFromDOB(S.profile.nascimento.dia, S.profile.nascimento.mes, S.profile.nascimento.ano);
    if (calc != null) S.profile.idade = calc;
  }
  S.profile.meta_agua = waterGoal();
  S.profile.pontuacao = totalPoints();
  localStorage.setItem(userStorageKey(currentUserEmail), JSON.stringify(S));

  const accs = loadAccounts();
  if (accs[currentUserEmail]) {
    accs[currentUserEmail].role = S.profile.role;
    accs[currentUserEmail].nome = S.profile.nome;
    accs[currentUserEmail].peso = S.profile.peso;
    accs[currentUserEmail].meta_agua = S.profile.meta_agua;
    accs[currentUserEmail].pontuacao = S.profile.pontuacao;
    accs[currentUserEmail].trainer_id = S.profile.trainer_id || null;
    saveAccounts(accs);
  }
}

function save() {
  saveLocalState();
  syncProfileToSupabase();
}

/* ---------- Inicialização e Queries do Supabase (@supabase/supabase-js) ---------- */
async function initSupabase() {
  const badge = $('#cloud-status-badge');
  sb = window.PulsoSupabase ? window.PulsoSupabase.init() : null;
  if (!sb) {
    if (badge) {
      badge.textContent = 'Modo offline';
      badge.classList.remove('online');
    }
    catalogExercises = loadLocalCatalog();
    aiSettings = loadLocalAiSettings();
    return false;
  }
  if (badge) {
    badge.textContent = 'Conectado';
    badge.classList.add('online');
  }
  return true;
}

// Cache dos planos de treino dos alunos do Personal Trainer: { [studentId]: [workout, ...] }
let studentWorkoutsMap = {};

// Cria conta de novo usuário em segundo plano (sem desconectar o Admin ou Profissional atual)
async function adminCreateNewAccount({ email, password, nome, role, roles = null, trainerId = null }) {
  const cleanEmail = email.toLowerCase().trim();
  const cleanRoles = normalizeRoles(role, roles);
  const cleanRole = getPrimaryRole(cleanRoles);
  const cleanNome = nome.trim() || cleanEmail.split('@')[0];

  if (sb && window.PulsoSupabase && window.supabase?.createClient) {
    const creds = window.PulsoSupabase.getCredentials();
    // Instância isolada com persistSession: false para não sobrescrever a sessão do Admin/Profissional logado
    const tempClient = window.supabase.createClient(creds.url, creds.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data, error } = await tempClient.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          nome: cleanNome,
          role: cleanRole,
          roles: cleanRoles,
          trainer_id: trainerId || '',
          sexo: 'm',
          nascimento: { dia: 1, mes: 1, ano: 2000 },
          idade: 25,
          altura_m: 1.75,
          peso: 75,
          atividade: 1.55,
          objetivo: 'manter',
        },
      },
    });

    if (error) throw error;
    const newUserId = data?.user?.id || uid();

    const baseUpsert = {
      id: newUserId,
      email: cleanEmail,
      nome: cleanNome,
      role: cleanRole,
      trainer_id: trainerId || null,
      notifications: { roles: cleanRoles },
      configurado: false,
    };
    const { error: upErr } = await sb.from('profiles').upsert({ ...baseUpsert, roles: cleanRoles });
    if (upErr && /column|schema cache/i.test(upErr.message || '')) {
      await sb.from('profiles').upsert(baseUpsert);
    }

    const accs = loadAccounts();
    accs[cleanEmail] = {
      id: newUserId,
      email: cleanEmail,
      senha: password,
      nome: cleanNome,
      role: cleanRole,
      roles: cleanRoles,
      trainer_id: trainerId || null,
    };
    saveAccounts(accs);
    await fetchAllProfilesForAdminOrTrainer();
    return { id: newUserId, email: cleanEmail, role: cleanRole, roles: cleanRoles, trainer_id: trainerId };
  }

  // Fallback local se estiver offline
  const accs = loadAccounts();
  if (accs[cleanEmail]) throw new Error('Este Gmail já está cadastrado.');
  const newUserId = uid();
  accs[cleanEmail] = {
    id: newUserId,
    email: cleanEmail,
    senha: password,
    nome: cleanNome,
    role: cleanRole,
    roles: cleanRoles,
    trainer_id: trainerId || null,
  };
  saveAccounts(accs);
  // Inicializa o estado local do novo usuário
  const studentSt = structuredClone(DEFAULT_STATE);
  studentSt.profile.id = newUserId;
  studentSt.profile.email = cleanEmail;
  studentSt.profile.nome = cleanNome;
  studentSt.profile.role = cleanRole;
  studentSt.profile.roles = cleanRoles;
  studentSt.profile.trainer_id = trainerId || null;
  localStorage.setItem(userStorageKey(cleanEmail), JSON.stringify(studentSt));

  await fetchAllProfilesForAdminOrTrainer();
  return { id: newUserId, email: cleanEmail, role: cleanRole, roles: cleanRoles, trainer_id: trainerId };
}

async function syncProfileToSupabase() {
  if (!sb || !currentUserId) return;
  try {
    const p = S.profile;
    const pRoles = getUserRoles(p);
    const basePayload = {
      id: currentUserId,
      email: currentUserEmail,
      nome: p.nome || '',
      role: getPrimaryRole(pRoles),
      trainer_id: p.trainer_id || null,
      sexo: p.sexo || null,
      nascimento: p.nascimento || null,
      idade: p.idade != null && p.idade !== '' ? Number(p.idade) : null,
      altura: p.altura != null && p.altura !== '' ? Number(p.altura) : null,
      altura_m: p.altura_m != null && p.altura_m !== '' ? Number(p.altura_m) : null,
      peso: p.peso != null && p.peso !== '' ? Number(p.peso) : null,
      atividade: p.atividade != null && p.atividade !== '' ? Number(p.atividade) : null,
      objetivo: p.objetivo || null,
      meta_agua: waterGoal(),
      meta_calorias: kcalGoal(),
      pontuacao: totalPoints(),
      best_streak: Number(S.bestStreak) || 0,
      training_days: S.trainingDays || [1, 2, 3, 4, 5, 6],
      last_workout_at: Number(S.lastWorkoutAt) || 0,
      missed_reasons: S.missedReasons || [],
      notifications: {
        ...(S.notifications || {}),
        roles: pRoles,
        phone: p.phone || '',
        pixKey: p.pixKey || '',
        pixKeyType: p.pixKeyType || 'aleatoria',
        planDueDate: p.planDueDate || '',
        planAmount: p.planAmount ?? null,
        proPlanStatus: p.proPlanStatus || 'trial',
        avatarUrl: p.avatarUrl || '',
        esporte: p.esporte || '',
        sportPlanEnabled: Boolean(p.sportPlanEnabled),
        waterGoalCustom: p.waterGoalCustom || null,
        mealPlan: p.mealPlan || {},
        studentPermissions: getStudentPermissions(p),
      },
      configurado: Boolean(p.configurado),
    };
    const notif = S.notifications || {};
    const waterIntervalMinutes = Math.max(1, Number(notif.waterIntervalMin) || 30);
    const waterEnabled = Boolean(notif.waterEnabled);
    const nextWaterReminderIso = waterEnabled && notif.nextWaterRemindAt
      ? new Date(Number(notif.nextWaterRemindAt)).toISOString()
      : null;
    const sleepStartSql = normalizeTimeSql(notif.sleepStart, '22:00:00');
    const sleepEndSql = normalizeTimeSql(notif.sleepEnd, '07:00:00');
    const mealEnabled = Boolean(notif.mealEnabled);
    const mealTimes = Array.isArray(notif.mealTimes) && notif.mealTimes.length
      ? [...notif.mealTimes].sort()
      : ['08:00', '12:00', '16:00', '20:00'];
    const workoutEnabled = Boolean(notif.workoutEnabled);
    const workoutTimeSql = normalizeTimeSql(notif.workoutTime, '18:00:00');

    const { error } = await sb.from('profiles').upsert({
      ...basePayload,
      roles: pRoles,
      phone: p.phone || '',
      pix_key: p.pixKey || '',
      pix_key_type: p.pixKeyType || 'aleatoria',
      plan_due_date: p.planDueDate || null,
      plan_amount: p.planAmount != null && p.planAmount !== '' ? Number(p.planAmount) : null,
      pro_plan_status: p.proPlanStatus || 'trial',
      avatar_url: p.avatarUrl || '',
      esporte: p.esporte || '',
      sport_plan_enabled: Boolean(p.sportPlanEnabled),
      push_subscription: notif.pushSubscription || null,
      water_reminder_enabled: waterEnabled,
      water_interval_minutes: waterIntervalMinutes,
      next_water_reminder: nextWaterReminderIso,
      sleep_start: sleepStartSql,
      sleep_end: sleepEndSql,
      meal_reminder_enabled: mealEnabled,
      meal_reminder_times: mealTimes,
      workout_reminder_enabled: workoutEnabled,
      workout_reminder_time: workoutTimeSql,
      trainer_ai_prompt: p.trainerAiPrompt || '',
      water_goal_custom: p.waterGoalCustom ? Number(p.waterGoalCustom) : null,
      meal_plan: p.mealPlan || {},
      student_permissions: getStudentPermissions(p),
    });
    // Fallback caso o usuário ainda não tenha rodado o ALTER TABLE no banco
    if (error && /column|schema cache/i.test(error.message || '')) {
      await sb.from('profiles').upsert(basePayload);
    }
  } catch (err) {
    console.warn('Falha ao atualizar perfil:', err.message || err);
  }
}

async function fetchUserDataFromSupabase(userId, email) {
  if (!sb || !userId) return null;
  try {
    const [
      profileRes,
      workoutsRes,
      sessionsRes,
      mealsRes,
      waterRes,
      measuresRes,
      catalogRes,
      aiRes,
      sportsRes,
      sportWorkoutsRes,
      myClassesRes,
      classWorkoutsRes,
      foodsRes,
    ] = await Promise.all([
      sb.from('profiles').select('*').eq('id', userId).maybeSingle(),
      sb.from('workouts').select('*, workout_exercises(*)').eq('user_id', userId).order('ordem', { ascending: true }),
      sb.from('workout_sessions').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      sb.from('nutrition_logs').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      sb.from('hydration_logs').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      sb.from('body_measurements').select('*').eq('user_id', userId).order('data', { ascending: false }),
      sb.from('exercises_catalog').select('*').order('grupo_muscular', { ascending: true }),
      sb.from('ai_settings').select('*').eq('id', 1).maybeSingle(),
      sb.from('sports_catalog').select('*').order('nome', { ascending: true }),
      sb.from('sport_workouts').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('ordem', { ascending: true }),
      sb.from('training_classes').select('*').order('created_at', { ascending: false }),
      sb.from('class_workouts').select('*').order('ordem', { ascending: true }),
      sb.from('foods_catalog').select('*').eq('ativo', true).order('nome', { ascending: true }),
    ]);

    if (catalogRes.data && catalogRes.data.length) {
      saveLocalCatalog(catalogRes.data);
    }
    if (aiRes.data) {
      saveLocalAiSettings(aiRes.data);
    }
    if (sportsRes && !sportsRes.error && sportsRes.data && sportsRes.data.length) {
      saveLocalSports(sportsRes.data);
    }
    if (foodsRes && !foodsRes.error && foodsRes.data && foodsRes.data.length) {
      saveLocalFoodsCatalog(foodsRes.data);
    }

    const cachedLocal = email ? loadUserState(email) : null;
    const st = structuredClone(DEFAULT_STATE);
    const pf = profileRes.data;
    if (!pf && cachedLocal?.profile) {
      st.profile = { ...st.profile, ...cachedLocal.profile };
    }
    if (pf) {
      const pfRoles = getUserRoles(pf);
      let trainerName = pf.notifications?.trainerName || '';
      let trainerPixKey = pf.notifications?.trainerPixKey || '';
      let trainerPixKeyType = pf.notifications?.trainerPixKeyType || 'aleatoria';
      if (pf.trainer_id) {
        try {
          const { data: billingData } = await sb.rpc('get_my_trainer_billing');
          if (billingData && billingData.trainer_id) {
            trainerName = billingData.trainer_name || trainerName;
            trainerPixKey = billingData.pix_key || trainerPixKey;
            trainerPixKeyType = billingData.pix_key_type || trainerPixKeyType;
          } else {
            const { data: trRow } = await sb.from('profiles').select('id, nome, email, pix_key, pix_key_type').eq('id', pf.trainer_id).maybeSingle();
            if (trRow) {
              trainerName = trRow.nome || trRow.email || trainerName;
              trainerPixKey = trRow.pix_key || trainerPixKey;
              trainerPixKeyType = trRow.pix_key_type || trainerPixKeyType;
            }
          }
        } catch (e) { /* ignora se RPC ainda não foi criada */ }
      }
      st.profile = {
        id: pf.id,
        nome: pf.nome || '',
        email: pf.email || email,
        role: getPrimaryRole(pfRoles),
        roles: pfRoles,
        trainer_id: pf.trainer_id || null,
        trainerName,
        trainerPixKey,
        trainerPixKeyType,
        phone: pf.phone || pf.notifications?.phone || '',
        pixKey: pf.pix_key || pf.notifications?.pixKey || '',
        pixKeyType: pf.pix_key_type || pf.notifications?.pixKeyType || 'aleatoria',
        planDueDate: pf.plan_due_date || pf.notifications?.planDueDate || '',
        planAmount: pf.plan_amount != null ? Number(pf.plan_amount) : (pf.notifications?.planAmount ?? null),
        proPlanStatus: pf.pro_plan_status || pf.notifications?.proPlanStatus || 'trial',
        avatarUrl: pf.avatar_url || pf.notifications?.avatarUrl || '',
        esporte: pf.esporte || pf.notifications?.esporte || '',
        sportPlanEnabled: Boolean(pf.sport_plan_enabled ?? pf.notifications?.sportPlanEnabled ?? false),
        trainerAiPrompt: pf.trainer_ai_prompt || pf.notifications?.trainerAiPrompt || '',
        waterGoalCustom: pf.water_goal_custom != null ? Number(pf.water_goal_custom) : (pf.notifications?.waterGoalCustom ? Number(pf.notifications.waterGoalCustom) : null),
        mealPlan: (pf.meal_plan && Object.keys(pf.meal_plan).length) ? pf.meal_plan : (pf.notifications?.mealPlan || {}),
        studentPermissions: getStudentPermissions(pf),
        nascimento: pf.nascimento && pf.nascimento.dia && pf.nascimento.mes && pf.nascimento.ano ? pf.nascimento : null,
        sexo: pf.sexo || '',
        idade: pf.idade != null ? Number(pf.idade) : null,
        altura: pf.altura != null ? Number(pf.altura) : null,
        altura_m: pf.altura_m != null ? Number(pf.altura_m) : null,
        peso: pf.peso != null ? Number(pf.peso) : null,
        atividade: pf.atividade != null ? Number(pf.atividade) : null,
        objetivo: pf.objetivo || '',
        meta_agua: pf.meta_agua != null ? Number(pf.meta_agua) : null,
        pontuacao: Number(pf.pontuacao) || 0,
        configurado: Boolean(pf.configurado),
      };
      st.notifications = {
        ...st.notifications,
        ...(pf.notifications || {}),
        ...(pf.push_subscription ? { pushSubscription: pf.push_subscription } : {}),
        ...(pf.water_reminder_enabled != null ? { waterEnabled: Boolean(pf.water_reminder_enabled) } : {}),
        ...(pf.water_interval_minutes != null ? { waterIntervalMin: Number(pf.water_interval_minutes) } : {}),
        ...(pf.next_water_reminder ? { nextWaterRemindAt: new Date(pf.next_water_reminder).getTime() } : {}),
        sleepStart: String(pf.sleep_start || pf.notifications?.sleepStart || '22:00').slice(0, 5),
        sleepEnd: String(pf.sleep_end || pf.notifications?.sleepEnd || '07:00').slice(0, 5),
        ...(pf.meal_reminder_enabled != null ? { mealEnabled: Boolean(pf.meal_reminder_enabled) } : {}),
        ...(Array.isArray(pf.meal_reminder_times) ? { mealTimes: pf.meal_reminder_times } : {}),
        ...(pf.workout_reminder_enabled != null ? { workoutEnabled: Boolean(pf.workout_reminder_enabled) } : {}),
        ...(pf.workout_reminder_time ? { workoutTime: String(pf.workout_reminder_time).slice(0, 5) } : {}),
      };
      st.trainingDays = Array.isArray(pf.training_days) ? pf.training_days : [1, 2, 3, 4, 5, 6];
      st.bestStreak = Number(pf.best_streak) || 0;
      st.lastWorkoutAt = Number(pf.last_workout_at) || 0;
      st.missedReasons = Array.isArray(pf.missed_reasons) ? pf.missed_reasons : [];
    }
    if (myClassesRes && !myClassesRes.error && Array.isArray(myClassesRes.data)) {
      st.myClasses = myClassesRes.data.map(c => ({
        id: c.id,
        trainer_id: c.trainer_id,
        nome: c.nome,
        esporte: c.esporte || '',
        descricao: c.descricao || '',
      }));
    }
    if (classWorkoutsRes && !classWorkoutsRes.error && Array.isArray(classWorkoutsRes.data)) {
      const cwMap = {};
      classWorkoutsRes.data.forEach(cw => {
        (cwMap[String(cw.class_id)] ||= []).push({
          id: cw.id,
          class_id: cw.class_id,
          trainer_id: cw.trainer_id || null,
          group_size: cw.group_size || '2',
          nome: cw.nome,
          foco: cw.foco || '',
          descricao: cw.descricao || '',
          itens: Array.isArray(cw.itens) ? cw.itens : [],
        });
      });
      saveLocalClassWorkouts(cwMap);
    }

    st.workouts = (workoutsRes.data || []).map(w => ({
      id: w.id,
      nome: w.nome,
      foco: w.foco || '',
      trainer_id: w.trainer_id || null,
      gerado_por_ia: Boolean(w.gerado_por_ia),
      exercicios: (w.workout_exercises || [])
        .sort((a, b) => (a.ordem || 0) - (b.ordem || 0))
        .map(ex => ({
          id: ex.id,
          nome: ex.nome,
          series: Number(ex.series) || 3,
          reps: String(ex.reps || '10'),
          carga: String(ex.carga || ''),
          observacoes: String(ex.observacoes || ''),
        })),
    }));

    if (sportWorkoutsRes && !sportWorkoutsRes.error && Array.isArray(sportWorkoutsRes.data)) {
      const templates = sportWorkoutsRes.data.filter(sw => !sw.user_id);
      if (templates.length) saveLocalSportWorkouts(templates);
      st.sportWorkouts = sportWorkoutsRes.data
        .filter(sw => String(sw.user_id) === String(userId))
        .map(sw => ({
          id: sw.id,
          esporte: sw.esporte || '',
          user_id: sw.user_id,
          trainer_id: sw.trainer_id || null,
          nome: sw.nome,
          foco: sw.foco || '',
          descricao: sw.descricao || '',
          itens: Array.isArray(sw.itens) ? sw.itens : [],
        }));
    }

    st.log = {};
    const ensureDay = k => (st.log[k] ||= EMPTY_DAY());

    (waterRes.data || []).forEach(w => {
      const k = String(w.data);
      ensureDay(k).water.push({
        id: w.id,
        ml: Number(w.ml),
        hora: w.hora || '12:00',
        duranteTreino: Boolean(w.durante_treino),
      });
    });

    (mealsRes.data || []).forEach(m => {
      const k = String(m.data);
      ensureDay(k).meals.push({
        id: m.id,
        tipo: m.tipo || 'Almoço',
        nome: m.nome,
        kcal: Number(m.kcal) || 0,
        prot: Number(m.prot) || 0,
        hora: m.hora || '12:00',
      });
    });

    (sessionsRes.data || []).forEach(s => {
      const k = String(s.data);
      ensureDay(k).sessions.push({
        id: s.id,
        workoutId: s.workout_id,
        nome: s.nome,
        tipo: s.tipo || 'musculacao',
        min: Number(s.min) || 60,
        kcal: Number(s.kcal) || 300,
        hora: s.hora || '12:00',
        detalhes: Array.isArray(s.detalhes) ? s.detalhes : [],
      });
    });

    if (measuresRes.data) {
      st.measures = measuresRes.data.map(m => ({
        id: m.id,
        data: String(m.data),
        peso: m.peso != null ? Number(m.peso) : undefined,
        cintura: m.cintura != null ? Number(m.cintura) : undefined,
        quadril: m.quadril != null ? Number(m.quadril) : undefined,
        peito: m.peito != null ? Number(m.peito) : undefined,
        braco: m.braco != null ? Number(m.braco) : undefined,
        coxa: m.coxa != null ? Number(m.coxa) : undefined,
        gordura: m.gordura != null ? Number(m.gordura) : undefined,
      }));
    }

    return hydrateState(st);
  } catch (err) {
    console.warn('Erro ao buscar dados do Supabase:', err.message || err);
    return null;
  }
}

async function fetchAllProfilesForAdminOrTrainer() {
  if (sb && currentUserId) {
    try {
      const { data, error } = await sb.from('profiles').select('*').order('created_at', { ascending: false });
      if (!error && data) {
        allProfilesList = data;
      }
      const { data: allP, error: pErr } = await sb
        .from('workout_protocols')
        .select('*')
        .eq('trainer_id', currentUserId)
        .order('created_at', { ascending: false });
      if (!pErr && Array.isArray(allP)) {
        saveLocalProtocols(allP.map(pr => ({
          id: pr.id,
          trainer_id: pr.trainer_id,
          tipo: pr.tipo || 'fisico',
          esporte: pr.esporte || '',
          nome: pr.nome,
          foco: pr.foco || '',
          treinos: normalizeProtocolTreinos(pr),
          exercicios: Array.isArray(pr.exercicios) ? pr.exercicios : [],
        })));
      }
      const { data: allW, error: wErr } = await sb
        .from('workouts')
        .select('*, workout_exercises(*)')
        .order('ordem', { ascending: true });
      if (!wErr && allW) {
        const grouped = {};
        allW.forEach(w => {
          const uidKey = String(w.user_id);
          (grouped[uidKey] ||= []).push({
            id: w.id,
            user_id: w.user_id,
            nome: w.nome,
            foco: w.foco || '',
            trainer_id: w.trainer_id || null,
            gerado_por_ia: Boolean(w.gerado_por_ia),
            exercicios: (w.workout_exercises || [])
              .sort((a, b) => (a.ordem || 0) - (b.ordem || 0))
              .map(ex => ({
                id: ex.id,
                nome: ex.nome,
                series: Number(ex.series) || 3,
                reps: String(ex.reps || '10'),
                carga: String(ex.carga || ''),
                observacoes: String(ex.observacoes || ''),
              })),
          });
        });
        studentWorkoutsMap = grouped;
      }
      const { data: allM, error: mErr } = await sb
        .from('body_measurements')
        .select('*')
        .order('data', { ascending: false });
      if (!mErr && allM) {
        const mGrouped = {};
        allM.forEach(m => {
          const uidKey = String(m.user_id);
          (mGrouped[uidKey] ||= []).push({
            id: m.id,
            user_id: m.user_id,
            data: String(m.data),
            peso: m.peso != null ? Number(m.peso) : undefined,
            cintura: m.cintura != null ? Number(m.cintura) : undefined,
            quadril: m.quadril != null ? Number(m.quadril) : undefined,
            peito: m.peito != null ? Number(m.peito) : undefined,
            braco: m.braco != null ? Number(m.braco) : undefined,
            coxa: m.coxa != null ? Number(m.coxa) : undefined,
            gordura: m.gordura != null ? Number(m.gordura) : undefined,
          });
        });
        studentMeasuresMap = mGrouped;
      }
      const { data: allS, error: sErr } = await sb
        .from('sports_catalog')
        .select('*')
        .order('nome', { ascending: true });
      if (!sErr && allS && allS.length) {
        saveLocalSports(allS);
      }

      const { data: allSW, error: swErr } = await sb
        .from('sport_workouts')
        .select('*')
        .order('ordem', { ascending: true });
      if (!swErr && Array.isArray(allSW)) {
        const templates = allSW.filter(x => !x.user_id);
        saveLocalSportWorkouts(templates);
        const swGrouped = {};
        allSW.filter(x => x.user_id).forEach(x => {
          const uidKey = String(x.user_id);
          (swGrouped[uidKey] ||= []).push({
            id: x.id,
            esporte: x.esporte || '',
            user_id: x.user_id,
            trainer_id: x.trainer_id || null,
            nome: x.nome,
            foco: x.foco || '',
            descricao: x.descricao || '',
            itens: Array.isArray(x.itens) ? x.itens : [],
          });
        });
        studentSportWorkoutsMap = swGrouped;
      }

      const { data: allCls, error: clsErr } = await sb
        .from('training_classes')
        .select('*')
        .order('created_at', { ascending: false });
      const { data: allMem, error: memErr } = await sb
        .from('training_class_members')
        .select('*');
      if (!clsErr && Array.isArray(allCls)) {
        const memMap = {};
        if (!memErr && Array.isArray(allMem)) {
          allMem.forEach(m => {
            (memMap[String(m.class_id)] ||= []).push(String(m.student_id));
          });
        }
        saveLocalClasses(allCls.map(c => ({
          id: c.id,
          trainer_id: c.trainer_id,
          nome: c.nome,
          esporte: c.esporte || '',
          descricao: c.descricao || '',
          member_ids: memMap[String(c.id)] || [],
        })));
      }

      const { data: allCW, error: cwErr } = await sb
        .from('class_workouts')
        .select('*')
        .order('ordem', { ascending: true });
      if (!cwErr && Array.isArray(allCW)) {
        const cwMap = {};
        allCW.forEach(cw => {
          (cwMap[String(cw.class_id)] ||= []).push({
            id: cw.id,
            class_id: cw.class_id,
            trainer_id: cw.trainer_id || null,
            group_size: cw.group_size || '2',
            nome: cw.nome,
            foco: cw.foco || '',
            descricao: cw.descricao || '',
            itens: Array.isArray(cw.itens) ? cw.itens : [],
          });
        });
        saveLocalClassWorkouts(cwMap);
      }

      if (allProfilesList.length) return allProfilesList;
    } catch (e) { /* fallback local */ }
  }

  const accs = loadAccounts();
  allProfilesList = Object.values(accs).map(a => ({
    id: a.id || a.email,
    email: a.email,
    nome: a.nome || a.email.split('@')[0],
    role: a.role || 'user',
    trainer_id: a.trainer_id || null,
    peso: a.peso ?? null,
    altura_m: a.altura_m ?? null,
    meta_agua: a.meta_agua ?? null,
    pontuacao: a.pontuacao || 0,
  }));

  const localMap = {};
  const localMeasures = {};
  const localSW = {};
  allProfilesList.forEach(u => {
    const st = loadUserState(u.email);
    localMap[String(u.id)] = st.workouts || [];
    localMeasures[String(u.id)] = st.measures || [];
    localSW[String(u.id)] = st.sportWorkouts || [];
  });
  studentWorkoutsMap = localMap;
  studentMeasuresMap = localMeasures;
  studentSportWorkoutsMap = localSW;
  trainerClasses = loadLocalClasses();
  classWorkoutsMap = loadLocalClassWorkouts();
  return allProfilesList;
}

const peek = (k = dkey()) => S.log[k] || EMPTY_DAY();
const today = () => (S.log[dkey()] ||= EMPTY_DAY());

/* ---------- Permissões do Aluno (gerenciadas pelo Personal) ---------- */
const DEFAULT_STUDENT_PERMISSIONS = {
  canEditWaterGoal: false,      // Alterar meta diária de água (Configurações → Nutrição)
  canEditMealPlan: false,       // Registrar/editar plano alimentar e metas nutricionais (Configurações → Nutrição)
  canEditTrainingDays: true,    // Alterar dias de treino na semana (Configurações → Treinos)
  canLogMeals: true,            // Registrar refeições/alimentos do dia (aba Nutrição)
  canAddMeasures: false,        // Registrar novas medidas corporais (aba Medidas)
  canEditProfileData: false,    // Editar dados pessoais / perfil
};

function getStudentPermissions(profileObj) {
  const raw = profileObj?.studentPermissions
    || profileObj?.student_permissions
    || profileObj?.notifications?.studentPermissions
    || {};
  return { ...DEFAULT_STUDENT_PERMISSIONS, ...(typeof raw === 'object' && raw ? raw : {}) };
}

function hasStudentPermission(key) {
  if (getEffectiveRole() !== 'user') return true;
  const perms = getStudentPermissions(S.profile);
  return Boolean(perms[key]);
}

/* ---------- Cálculos & Hidratação Científica ---------- */
const P = () => S.profile;
function bmr() {
  const p = P();
  const peso = Number(p.peso) || 70;
  const altura = Number(p.altura) || (p.altura_m ? Math.round(Number(p.altura_m) * 100) : 170);
  const idade = Number(p.idade) || 25;
  return Math.round(10 * peso + 6.25 * altura - 5 * idade + (p.sexo === 'f' ? -161 : 5));
}
const tdee = () => Math.round(bmr() * (Number(P().atividade) || 1.55));
function kcalGoal() {
  const customKcal = Number(P().mealPlan?.kcal_meta);
  if (customKcal >= 800 && customKcal <= 10000) return Math.round(customKcal);
  const adj = { perder: -500, manter: 0, ganhar: 300 }[P().objetivo] || 0;
  return Math.max(P().sexo === 'f' ? 1200 : 1500, tdee() + adj);
}
const proteinGoal = () => {
  const customProt = Number(P().mealPlan?.proteina_meta);
  if (customProt >= 20 && customProt <= 600) return Math.round(customProt);
  return Math.round((Number(P().peso) || 70) * (P().objetivo === 'manter' ? 1.6 : 2));
};
const basalWaterGoal = () => {
  const customWater = Number(P().waterGoalCustom);
  if (customWater >= 500 && customWater <= 15000) return Math.round(customWater);
  return Math.round(((Number(P().peso) || 70) * 35) / 50) * 50;
};

function workoutSweatWaterMl(min = 60, met = 5) {
  const intensityFactor = met >= 7.5 ? 0.15 : 0.12;
  const raw = (Number(P().peso) || 70) * intensityFactor * min;
  return Math.max(200, Math.round(raw / 50) * 50);
}

function todayWorkoutWaterNeed(k = dkey()) {
  const sessions = peek(k).sessions;
  if (sessions.length) {
    return sum(sessions, s => workoutSweatWaterMl(s.min || 60, ACTIVITIES[s.tipo]?.met || 5));
  }
  return 0;
}

const waterGoal = (k = dkey()) => basalWaterGoal() + todayWorkoutWaterNeed(k);
const waterOf = k => sum(peek(k).water, x => x.ml);
const workoutWaterOf = k => sum(peek(k).water.filter(w => w.duranteTreino), x => x.ml);

const kcalIn = k => sum(peek(k).meals, x => x.kcal);
const protIn = k => sum(peek(k).meals, x => x.prot);
const kcalOut = k => sum(peek(k).sessions, x => x.kcal);
const trained = k => peek(k).sessions.length > 0;
const isTrainingDay = d => S.trainingDays.includes(d.getDay());
const sessionKcal = (tipo, min) => Math.round((ACTIVITIES[tipo]?.met || 5) * P().peso * (min / 60));

function streak() {
  let d = new Date(), n = 0;
  if (trained(dkey(d))) n++;
  d = addDays(d, -1);
  for (let i = 0; i < 1000; i++) {
    const k = dkey(d);
    if (trained(k)) n++;
    else if (isTrainingDay(d)) break;
    d = addDays(d, -1);
  }
  return n;
}

function score(k = dkey()) {
  const date = parseKey(k);
  const rest = !isTrainingDay(date);
  const tr = trained(k) ? 1 : rest ? 1 : 0;
  const w = clamp01(waterOf(k) / waterGoal(k));
  const ci = kcalIn(k), g = kcalGoal();
  let f = 0;
  if (ci > 0) {
    const r = ci / g;
    f = r < 0.9 ? r / 0.9 : r <= 1.1 ? 1 : clamp01(1 - (r - 1.1) / 0.4);
  }
  const pts = { treino: Math.round(tr * POINTS.treino), agua: Math.round(w * POINTS.agua), alim: Math.round(f * POINTS.alim) };
  return { ...pts, total: pts.treino + pts.agua + pts.alim, tr, w, f, rest, ratio: ci / g };
}

function totalPoints() {
  return Object.keys(S.log).filter(k => {
    const d = S.log[k];
    return d.water.length || d.meals.length || d.sessions.length;
  }).reduce((s, k) => s + score(k).total, 0);
}

function bmi() {
  const p = P();
  const h = (Number(p.altura) || (p.altura_m ? Number(p.altura_m) * 100 : 0)) / 100;
  const w = Number(p.peso) || 0;
  return (h > 0 && w > 0) ? (w / (h * h)) : 0;
}
function bmiClass(v) {
  if (v < 18.5) return ['Abaixo do peso', 'c-water'];
  if (v < 25) return ['Peso normal', 'c-lime'];
  if (v < 30) return ['Sobrepeso', 'c-body'];
  return ['Obesidade', 'c-food'];
}

/* ---------- Sistema de Web Push Notifications Reais (Service Worker + VAPID + Agendamento Backend) ---------- */
const DEFAULT_VAPID_PUBLIC_KEY = 'BEmI96gfPYNcIpSLzN8IcN3H9wboiPLorx2JobpFh4XSZWpH-LmLV3RuiLTwg7KulkAfgbWr5G6pDMtEppZIER8';

function getVapidPublicKey() {
  const fromEnv = typeof resolveEnvVar === 'function'
    ? resolveEnvVar(['VITE_VAPID_PUBLIC_KEY', 'NEXT_PUBLIC_VAPID_PUBLIC_KEY', 'VAPID_PUBLIC_KEY'])
    : '';
  return (fromEnv && !fromEnv.includes('sua_chave')) ? fromEnv : DEFAULT_VAPID_PUBLIC_KEY;
}
const VAPID_PUBLIC_KEY = getVapidPublicKey();

let swRegistration = null;
let waterExactTimeout = null;

const DEFAULT_USER_TIMEZONE = 'America/Sao_Paulo';

function normalizeTimeSql(val, fallback = '22:00:00') {
  const s = String(val || '').trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(s)) return s;
  if (/^\d{2}:\d{2}$/.test(s)) return `${s}:00`;
  return fallback;
}

function parseTimeToMinutes(timeStr, fallbackH, fallbackM) {
  const parts = String(timeStr || '').trim().split(':').map(Number);
  const h = Number.isFinite(parts[0]) && parts[0] >= 0 && parts[0] <= 23 ? parts[0] : fallbackH;
  const m = Number.isFinite(parts[1]) && parts[1] >= 0 && parts[1] <= 59 ? parts[1] : fallbackM;
  return { h, m, total: h * 60 + m };
}

function getZonedDateParts(date, timeZone = DEFAULT_USER_TIMEZONE) {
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

function zonedDateTimeToUtc(year, month, day, hour, minute, timeZone = DEFAULT_USER_TIMEZONE) {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const zp = getZonedDateParts(new Date(utcGuess), timeZone);
  const asUtc = Date.UTC(zp.year, zp.month - 1, zp.day, zp.hour, zp.minute, zp.second, 0);
  return new Date(utcGuess - (asUtc - utcGuess));
}

function calculateNextWaterReminder(
  currentTime,
  intervalMinutes,
  sleepStart = '22:00:00',
  sleepEnd = '07:00:00',
  timeZone = DEFAULT_USER_TIMEZONE
) {
  const baseMs = currentTime instanceof Date ? currentTime.getTime() : new Date(currentTime || Date.now()).getTime();
  const safeInterval = Math.max(0, Number(intervalMinutes) || 0);
  const next = new Date(baseMs + safeInterval * 60000);

  const start = parseTimeToMinutes(sleepStart, 22, 0);
  const end = parseTimeToMinutes(sleepEnd, 7, 0);
  if (start.total === end.total) return next;

  const zp = getZonedDateParts(next, timeZone);
  const localMin = zp.hour * 60 + zp.minute;
  const inSleep = start.total > end.total
    ? (localMin >= start.total || localMin < end.total)
    : (localMin >= start.total && localMin < end.total);

  if (!inSleep) return next;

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

async function enableAndSyncWaterPush({ enabled, intervalMin, sleepStart, sleepEnd }) {
  const safeMin = Math.max(1, Math.min(720, Math.round(Number(intervalMin) || Number(S.notifications?.waterIntervalMin) || 30)));
  const safeSleepStart = String(sleepStart || S.notifications?.sleepStart || '22:00').slice(0, 5);
  const safeSleepEnd = String(sleepEnd || S.notifications?.sleepEnd || '07:00').slice(0, 5);
  S.notifications.waterIntervalMin = safeMin;
  S.notifications.waterEnabled = Boolean(enabled);
  S.notifications.sleepStart = safeSleepStart;
  S.notifications.sleepEnd = safeSleepEnd;

  if (!enabled) {
    S.notifications.nextWaterRemindAt = 0;
    if (sb && currentUserId) {
      try {
        await sb.from('profiles').update({
          water_reminder_enabled: false,
          water_interval_minutes: safeMin,
          next_water_reminder: null,
          sleep_start: normalizeTimeSql(safeSleepStart, '22:00:00'),
          sleep_end: normalizeTimeSql(safeSleepEnd, '07:00:00'),
        }).eq('id', currentUserId);
      } catch (e) { /* fallback via syncProfileToSupabase */ }
    }
    return { ok: true, enabled: false };
  }

  // 1. Solicita permissão nativa do navegador/SO
  if ('Notification' in window && Notification.permission !== 'granted') {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      toast('Permissão de notificações negada. Ative nas configurações do navegador para receber em segundo plano.');
    } else {
      S.notifications.enabled = true;
    }
  } else if ('Notification' in window && Notification.permission === 'granted') {
    S.notifications.enabled = true;
  }

  // 2. Registra Service Worker e gera inscrição via pushManager.subscribe (VAPID)
  let subJson = S.notifications.pushSubscription || null;
  if ('Notification' in window && Notification.permission === 'granted') {
    const freshSub = await subscribeUserToWebPush();
    if (freshSub) subJson = freshSub;
  }

  // 3. Calcula imediatamente o próximo horário respeitando a Janela de Silêncio (sleep_start -> sleep_end)
  const now = new Date();
  const nextDate = calculateNextWaterReminder(now, safeMin, safeSleepStart, safeSleepEnd, DEFAULT_USER_TIMEZONE);
  const nextIso = nextDate.toISOString();
  S.notifications.lastWaterRemindAt = now.getTime();
  S.notifications.nextWaterRemindAt = nextDate.getTime();

  // 4. Salva diretamente na tabela profiles
  if (sb && currentUserId) {
    const payload = {
      push_subscription: subJson,
      water_reminder_enabled: true,
      water_interval_minutes: safeMin,
      next_water_reminder: nextIso,
      sleep_start: normalizeTimeSql(safeSleepStart, '22:00:00'),
      sleep_end: normalizeTimeSql(safeSleepEnd, '07:00:00'),
    };
    try {
      const { error } = await sb.from('profiles').update(payload).eq('id', currentUserId);
      if (error && /column|schema cache/i.test(error.message || '')) {
        await sb.from('profiles').update({
          push_subscription: subJson,
          water_reminder_enabled: true,
          water_interval_minutes: safeMin,
          next_water_reminder: nextIso,
        }).eq('id', currentUserId);
      }
    } catch (e) { /* fallback via syncProfileToSupabase */ }
  }
  return { ok: true, enabled: true, nextIso, nextDate, hasPush: Boolean(subJson) };
}

async function syncAlarmPushSettingsToSupabase({ ensureSubscription = false } = {}) {
  const notif = S.notifications || {};
  const mealEnabled = Boolean(notif.mealEnabled);
  const workoutEnabled = Boolean(notif.workoutEnabled);
  const mealTimes = Array.isArray(notif.mealTimes) && notif.mealTimes.length
    ? [...notif.mealTimes].sort()
    : [];
  const workoutTime = String(notif.workoutTime || '18:00').slice(0, 5);

  let subJson = notif.pushSubscription || null;
  if (ensureSubscription && (mealEnabled || workoutEnabled)) {
    if ('Notification' in window && Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        toast('Permissão de notificações negada. Ative nas configurações do navegador para receber em segundo plano.');
      } else {
        S.notifications.enabled = true;
      }
    } else if ('Notification' in window && Notification.permission === 'granted') {
      S.notifications.enabled = true;
    }

    if ('Notification' in window && Notification.permission === 'granted') {
      const freshSub = await subscribeUserToWebPush();
      if (freshSub) subJson = freshSub;
    }
  }

  if (sb && currentUserId) {
    const payload = {
      push_subscription: subJson,
      meal_reminder_enabled: mealEnabled,
      meal_reminder_times: mealTimes,
      workout_reminder_enabled: workoutEnabled,
      workout_reminder_time: normalizeTimeSql(workoutTime, '18:00:00'),
    };
    try {
      await sb.from('profiles').update(payload).eq('id', currentUserId);
    } catch (e) { /* fallback via syncProfileToSupabase */ }
  }
  return { ok: true, hasPush: Boolean(subJson) };
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
    await reg.update().catch(() => {});
    swRegistration = await navigator.serviceWorker.ready;
    return swRegistration || reg;
  } catch (e) {
    console.warn('Falha ao registrar Service Worker:', e);
    return null;
  }
}

function getWaterIntervalMs() {
  return (Number(S.notifications?.waterIntervalMin) || 90) * 60000;
}

function formatWaterCountdown(ms) {
  if (ms <= 0) return '00:00 (disparando agora)';
  const totalSec = Math.ceil(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

async function scheduleExactWaterTimer(resetCycle = false) {
  if (!currentUserEmail) return;
  if (waterExactTimeout) {
    clearTimeout(waterExactTimeout);
    waterExactTimeout = null;
  }

  const k = dkey();
  const drank = waterOf(k);
  const goal = waterGoal(k);
  const intervalMs = getWaterIntervalMs();
  const now = Date.now();

  if (!S.notifications?.enabled || S.notifications.waterEnabled === false || drank >= goal) {
    const reg = swRegistration || (await registerServiceWorker());
    reg?.active?.postMessage({ type: 'CANCEL_WATER_TIMER' });
    return;
  }

  if (resetCycle || !S.notifications.nextWaterRemindAt || S.notifications.nextWaterRemindAt <= now) {
    S.notifications.lastWaterRemindAt = now;
    S.notifications.nextWaterRemindAt = now + intervalMs;
    save();
  }

  const dueAt = Number(S.notifications.nextWaterRemindAt);
  const delayMs = Math.max(0, dueAt - now);
  const falta = Math.max(0, goal - drank);
  const nome = (S.profile?.nome || currentUserEmail || 'Atleta').split(' ')[0];

  const payload = {
    enabled: true,
    dueAt,
    intervalMs,
    title: `O timer de água fechou, ${nome}`,
    body: `Hora de beber água. Você bebeu ${fmt(drank)} ml de ${fmt(goal)} ml hoje (faltam ${fmt(falta)} ml). Beba 250 ml agora.`,
    tag: 'pulso-water-timer',
    url: './index.html#/app/nutricao',
  };

  try {
    const reg = swRegistration || (await registerServiceWorker());
    const sw = reg?.active || navigator.serviceWorker?.controller;
    if (sw) {
      sw.postMessage({ type: 'SCHEDULE_WATER_TIMER', payload });
    }
  } catch (e) { /* ignora */ }

  waterExactTimeout = setTimeout(() => {
    onWaterTimerClosed();
  }, delayMs);
}

function onWaterTimerClosed() {
  if (!currentUserEmail || !S.notifications?.enabled || S.notifications.waterEnabled === false) return;
  const k = dkey();
  const drank = waterOf(k);
  const goal = waterGoal(k);
  if (drank >= goal) return;

  const now = Date.now();
  const intervalMs = getWaterIntervalMs();
  if (now - (S.notifications.lastWaterFiredAt || 0) > 3000) {
    S.notifications.lastWaterFiredAt = now;
    const falta = Math.max(0, goal - drank);
    const nome = (S.profile?.nome || currentUserEmail || 'Atleta').split(' ')[0];
    sendBrowserNotification(
      `O timer de água fechou, ${nome}`,
      `Hora de beber água. Você bebeu ${fmt(drank)} ml de ${fmt(goal)} ml hoje (faltam ${fmt(falta)} ml). Beba 250 ml agora.`,
      'pulso-water-timer',
      './index.html#/app/nutricao'
    );
  }
  S.notifications.lastWaterRemindAt = now;
  S.notifications.nextWaterRemindAt = now + intervalMs;
  save();
  scheduleExactWaterTimer(false);
  updateNavigationDots();
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type === 'WATER_TIMER_FIRED' && currentUserEmail) {
      const now = Date.now();
      S.notifications.lastWaterFiredAt = now;
      S.notifications.lastWaterRemindAt = now;
      S.notifications.nextWaterRemindAt = now + getWaterIntervalMs();
      save();
      scheduleExactWaterTimer(false);
      updateNavigationDots();
    }
  });
}

async function subscribeUserToWebPush() {
  let reg = swRegistration || (await registerServiceWorker());
  if (!reg && 'serviceWorker' in navigator) {
    try { reg = await navigator.serviceWorker.ready; } catch (e) { /* ignora */ }
  }
  if (!reg || !('pushManager' in reg)) return null;

  try {
    const targetKey = urlBase64ToUint8Array(getVapidPublicKey());
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options?.applicationServerKey) {
      const existingKey = new Uint8Array(sub.options.applicationServerKey);
      const sameKey = existingKey.length === targetKey.length && existingKey.every((b, i) => b === targetKey[i]);
      if (!sameKey) {
        try { await sub.unsubscribe(); } catch (e) { /* ignora */ }
        sub = null;
      }
    }
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: targetKey,
      });
    }
    const subJson = sub.toJSON();
    S.notifications.pushSubscription = subJson;
    S.notifications.pushSubscribedAt = Date.now();
    S.notifications.timezoneOffset = new Date().getTimezoneOffset();
    if (S.notifications.waterEnabled !== false && (!S.notifications.nextWaterRemindAt || S.notifications.nextWaterRemindAt <= Date.now())) {
      S.notifications.lastWaterRemindAt = Date.now();
      S.notifications.nextWaterRemindAt = Date.now() + getWaterIntervalMs();
    }
    save();
    scheduleExactWaterTimer(false);
    return subJson;
  } catch (err) {
    console.warn('Não foi possível criar assinatura de notificação:', err);
    toast(`Erro ao ativar notificações em segundo plano: ${err?.message || err}`);
    return null;
  }
}

async function sendBrowserNotification(title, body, tag, url = './index.html#/app/inicio') {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = swRegistration || (await registerServiceWorker());
    if (reg && reg.showNotification) {
      await reg.showNotification(title, {
        body,
        tag,
        renotify: true,
        vibrate: [200, 100, 200],
        icon: 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png',
        badge: 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png',
        data: { url },
      });
      return;
    }
    new Notification(title, { body, tag, icon: 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png' });
  } catch (e) { /* fallback */ }
}

async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    toast('Neste dispositivo, adicione o aplicativo à Tela de Início para ativar as notificações.');
    return;
  }
  const perm = await Notification.requestPermission();
  S.notifications.enabled = true;
  if (perm === 'granted') {
    const sub = await subscribeUserToWebPush();
    scheduleExactWaterTimer(true);
    await sendBrowserNotification(
      'Pulso · Notificações Ativadas',
      'Seus lembretes ativos serão enviados diretamente na barra de notificações do celular.',
      'pulso-welcome'
    );
    render();
    toast('Notificações ativadas com sucesso');
  } else {
    save();
    render();
    toast('Permissão negada no navegador. Libere nas configurações do site.');
  }
}

function getLastWorkoutTimestamp() {
  if (S.lastWorkoutAt) return S.lastWorkoutAt;
  const days = Object.keys(S.log).filter(k => S.log[k]?.sessions?.length).sort();
  if (!days.length) return 0;
  const lastDayKey = days[days.length - 1];
  const d = parseKey(lastDayKey);
  d.setHours(18, 0, 0, 0);
  return d.getTime();
}

// Destaca apenas com um pontinho (.nav-dot) nos botões das abas Nutrição e Treinos
function updateNavigationDots() {
  if (!currentUserEmail) return;
  const k = dkey();
  const now = new Date();
  const notif = S.notifications || {};

  const waterPending = notif.waterEnabled !== false && waterOf(k) < waterGoal(k);
  const meals = peek(k).meals;
  const foodPending = notif.mealEnabled !== false && (meals.length === 0 || kcalIn(k) < kcalGoal() * 0.9);

  const dotNutricao = $('#dot-nutricao');
  if (dotNutricao) dotNutricao.style.display = (waterPending || foodPending) ? 'inline-block' : 'none';

  const trainPending = notif.workoutEnabled !== false && isTrainingDay(now) && !trained(k);
  const dotTreinos = $('#dot-treinos');
  if (dotTreinos) dotTreinos.style.display = trainPending ? 'inline-block' : 'none';

  const myMissing = getStudentMissingInfo(S.profile, S.measures, S.workouts, S.sportWorkouts);
  const dotMedidas = $('#dot-medidas');
  if (dotMedidas) dotMedidas.style.display = myMissing.medidasMissing ? 'inline-block' : 'none';
}

// Na visão geral, exibe apenas o alerta crítico de 24h sem treino (se lembrete de treino estiver ativo)
function getActiveReminders() {
  if (!currentUserEmail || S.notifications?.workoutEnabled === false) return [];
  const k = dkey();
  const now = new Date();
  const alerts = [];

  const lastW = getLastWorkoutTimestamp();
  const hoursSinceWorkout = lastW ? (Date.now() - lastW) / 3600000 : 0;
  const alreadyJustifiedToday = (S.missedReasons || []).some(r => r.data === k);

  if (lastW > 0 && hoursSinceWorkout >= 24 && !trained(k) && isTrainingDay(now) && !alreadyJustifiedToday) {
    const hRound = Math.floor(hoursSinceWorkout);
    alerts.push({
      type: 'warn',
      id: 'missed-24h',
      text: `${ICON.alert} Faz <b>${hRound}h</b> desde o seu último treino. Por que você ainda não treinou hoje?`,
      actions: `
        <button class="btn primary small" data-action="go-train-now">Treinar agora</button>
        <button class="btn ghost small" data-action="open-missed-dialog">Explicar motivo</button>
      `,
    });
  }

  return alerts;
}

function checkPeriodicNotifications() {
  if (!currentUserEmail || !S.notifications?.enabled) return;
  const now = Date.now();
  const k = dkey();
  const nowHHMM = hhmmNow();
  const notif = S.notifications;

  updateNavigationDots();

  // 1. Lembrete de Hidratação (Timer por intervalo em minutos escrito pelo usuário)
  if (notif.waterEnabled !== false && waterOf(k) < waterGoal(k)) {
    const dueAt = Number(notif.nextWaterRemindAt) || 0;
    if (!dueAt) {
      scheduleExactWaterTimer(true);
    } else if (now >= dueAt) {
      onWaterTimerClosed();
    }
  }

  // 2. Lembrete de Alimentação / Calorias (Despertador nos horários cadastrados)
  if (notif.mealEnabled !== false) {
    const mealTimes = Array.isArray(notif.mealTimes) ? notif.mealTimes : ['08:00', '12:00', '16:00', '20:00'];
    const alarmKey = `${k}-${nowHHMM}`;
    if (mealTimes.includes(nowHHMM) && notif.lastMealAlarmKey !== alarmKey) {
      notif.lastMealAlarmKey = alarmKey;
      save();
      sendBrowserNotification(
        `Hora de se alimentar (${nowHHMM})`,
        `Registre sua refeição na aba Nutrição (${fmt(kcalIn(k))} de ${fmt(kcalGoal())} kcal hoje).`,
        'pulso-meal-alarm',
        './index.html#/app/nutricao'
      );
    }
  }

  // 3. Lembrete de Treino (Despertador na hora cadastrada + cobrança de 24h)
  if (notif.workoutEnabled !== false) {
    const workoutTime = notif.workoutTime || '18:00';
    const wAlarmKey = `${k}-${workoutTime}`;
    if (isTrainingDay(new Date()) && !trained(k) && nowHHMM === workoutTime && notif.lastWorkoutAlarmKey !== wAlarmKey) {
      notif.lastWorkoutAlarmKey = wAlarmKey;
      save();
      sendBrowserNotification(
        `Hora do treino (${workoutTime})`,
        'Chegou o horário programado do seu treino. Abra o Pulso para registrar suas séries.',
        'pulso-workout-alarm',
        './index.html#/app/treinos'
      );
    }

    const lastW = getLastWorkoutTimestamp();
    const hoursSince = lastW ? (now - lastW) / 3600000 : 0;
    const alreadyJustifiedToday = (S.missedReasons || []).some(r => r.data === k);
    if (lastW > 0 && hoursSince >= 24 && !trained(k) && isTrainingDay(new Date()) && !alreadyJustifiedToday) {
      if (now - (notif.lastMissedPromptAt || 0) > 4 * 3600000) {
        notif.lastMissedPromptAt = now;
        save();
        sendBrowserNotification(
          'Faz 24h desde o seu último treino',
          'Você ainda não registrou seu treino de hoje. Por que você faltou?',
          'pulso-missed-24h',
          './index.html#/app/treinos'
        );
        const dlg = $('#missed-workout-dialog');
        if (dlg && !dlg.open) {
          $('#missed-workout-sub').textContent = `Já se passaram ${Math.floor(hoursSince)} horas desde o seu último treino. Conta pra gente o que houve ou inicie seu treino agora.`;
          dlg.showModal();
        }
      }
    }
  }
}

function renderAlertBanners() {
  updateNavigationDots();
  const box = $('#alert-banners');
  if (!box) return;
  const alerts = getActiveReminders();
  box.innerHTML = alerts.map(a => `
    <div class="alert-banner ${a.type}">
      <div>${a.text}</div>
      <div class="alert-banner-actions">${a.actions}</div>
    </div>
  `).join('');
}

/* ---------- Componentes Visuais ---------- */
function ring(pct, size, stroke, color) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, h = size / 2;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
    <circle class="ring-track" cx="${h}" cy="${h}" r="${r}" stroke-width="${stroke}"/>
    <circle class="ring-bar" cx="${h}" cy="${h}" r="${r}" stroke-width="${stroke}" stroke="${color}"
      style="--c:${c}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - clamp01(pct))}" transform="rotate(-90 ${h} ${h})"/>
  </svg>`;
}
const bar = (pct, color) => `<div class="bar"><i style="width:${clamp01(pct) * 100}%;background:${color}"></i></div>`;
const stat = (k, v, unit = '') => `<div class="stat"><div class="k">${k}</div><div class="v">${v}${unit ? `<small>${unit}</small>` : ''}</div></div>`;
const del = (action, id) => `<button class="icon-btn" data-action="${action}" data-id="${id}" aria-label="Remover">${ICON.trash}</button>`;
const setupBanner = () => P().configurado ? '' : `
  <div class="card setup">
    <div><h2>Configure seu perfil</h2><p class="sub" style="margin:0">Informe altura, peso, data de nascimento e sexo para calcular suas metas.</p></div>
    <a class="btn body" href="#/app/medidas" id="setup-go">Preencher medidas</a>
  </div>`;

/* =========================================================================
   PAINEL ADMINISTRATIVO (/admin — Exclusivo para role === 'admin')
   1. Criar Nova Conta (Gmail + Senha + Role definida pelo Admin) & Gestão RBAC
   2. Catálogo de Exercícios Base (exercises_catalog) para Geração IA
   3. Configurações do Motor de IA (ai_settings) + Gerador de Treino IA
   ========================================================================= */
function renderAdminUsers() {
  const professionals = allProfilesList.filter(u =>
    getUserRoles(u).some(r => ['trainer', 'coach', 'nutritionist', 'admin'].includes(r))
  );
  return `
  <div class="card">
    <h2>${ICON.plus} Criar Nova Conta de Usuário (Exclusivo Administrador)</h2>
    <p class="sub">Cadastre o Gmail, defina a senha inicial e marque um ou mais cargos que essa conta exercerá no sistema (sem limite de cargos).</p>
    <form class="form" data-form="admin-create-user">
      <div class="row">
        <label class="field">
          <span>Nome do usuário</span>
          <input name="nome" type="text" required placeholder="Ex.: Lucas Oliveira" />
        </label>
        <label class="field">
          <span>Gmail da conta *</span>
          <input name="email" type="email" required placeholder="usuario@gmail.com" />
        </label>
        <label class="field">
          <span>Senha inicial * (mín. 6)</span>
          <input name="senha" type="password" minlength="6" required placeholder="Defina a senha" />
        </label>
      </div>
      <div class="field">
        <span>Cargos da conta * (pode selecionar vários)</span>
        <div class="roles-picker">
          ${ALL_ROLES.map(r => `
            <label class="role-toggle-pill">
              <input type="checkbox" name="roles" value="${r}" ${r === 'user' ? 'checked' : ''} />
              <span>${esc(ROLE_LABELS[r])}</span>
            </label>
          `).join('')}
        </div>
      </div>
      <div>
        <button type="submit" class="btn primary">${ICON.plus}<span>Criar conta e definir cargos</span></button>
      </div>
    </form>
  </div>

  <div class="card">
    <div class="card-head">
      <div>
        <h2>${ICON.users} Contas Registradas e Cargos</h2>
        <p class="sub">Marque ou desmarque quantos cargos desejar para cada usuário (ex.: Personal + Técnico, Personal + Nutricionista) e vincule alunos a um profissional.</p>
      </div>
      <button class="btn ghost small" data-action="refresh-admin-data">${ICON.refresh}<span>Atualizar lista</span></button>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nome</th>
            <th>Gmail</th>
            <th>Cargos (Múltiplos)</th>
            <th>Profissional Vinculado</th>
            <th>Peso / Meta Água</th>
            <th>Pontuação</th>
          </tr>
        </thead>
        <tbody>
          ${allProfilesList.length ? allProfilesList.map(u => {
            const uRoles = getUserRoles(u);
            return `
            <tr>
              <td><b>${esc(u.nome || 'Sem nome')}</b></td>
              <td>${esc(u.email || '')}</td>
              <td>
                <div class="roles-picker" style="min-width:250px">
                  ${ALL_ROLES.map(r => `
                    <label class="role-toggle-pill">
                      <input type="checkbox" data-action="toggle-user-role" data-role="${r}" data-user-id="${esc(u.id)}" data-user-email="${esc(u.email)}" ${uRoles.includes(r) ? 'checked' : ''} />
                      <span>${esc(ROLE_SHORT_LABELS[r])}</span>
                    </label>
                  `).join('')}
                </div>
              </td>
              <td>
                <select data-action="assign-user-trainer" data-user-id="${esc(u.id)}" data-user-email="${esc(u.email)}" style="width:195px;padding:6px 8px;font-size:.8rem">
                  <option value="">— Sem vínculo —</option>
                  ${professionals.map(t => `<option value="${esc(t.id)}" ${u.trainer_id === t.id ? 'selected' : ''}>${esc(t.nome || t.email)} (${esc(formatRolesLabels(getUserRoles(t), true))})</option>`).join('')}
                </select>
              </td>
              <td>${u.peso || 75} kg · ${fmt(u.meta_agua || 2650)} ml</td>
              <td><span class="c-lime"><b>${fmt(u.pontuacao || 0)} pts</b></span></td>
            </tr>`;
          }).join('') : '<tr><td colspan="6" class="empty">Nenhum perfil encontrado.</td></tr>'}
        </tbody>
      </table>
    </div>
  </div>`;
}

function renderAdminCatalog() {
  const sortedSports = sortSports(sportsList);
  const groups = [
    'Peito', 'Costas', 'Pernas', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen', 'Glúteos', 'Cardio / Full Body',
    'Finalização', 'Passe', 'Drible / Condução', 'Defesa / Marcação', 'Agilidade / Velocidade', 'Tático / Coletivo', 'Mobilidade / Aquecimento',
  ];
  const editingEx = editingCatalogId
    ? catalogExercises.find(x => String(x.id) === String(editingCatalogId)) || null
    : null;
  const activeGroups = editingEx?.grupo_muscular && !groups.includes(editingEx.grupo_muscular)
    ? [editingEx.grupo_muscular, ...groups]
    : groups;

  return `
  <div class="grid-2">
    <div class="card">
      <h2>${ICON.plus} ${editingEx ? `Editar Exercício: ${esc(editingEx.nome)}` : 'Cadastrar Exercício no Catálogo Base'}</h2>
      <p class="sub">Estes exercícios ficam disponíveis no banco para montar protocolos e treinos. Cole um link do YouTube, vídeo (.mp4/.webm) ou GIF para pré-visualizar ao vivo.</p>
      <form class="form" data-form="admin-catalog">
        <input type="hidden" name="cid" value="${esc(editingEx?.id || '')}" />
        <label class="field">
          <span>Nome do exercício *</span>
          <input name="nome" required value="${esc(editingEx?.nome || '')}" placeholder="Ex.: Supino Reto com Barra ou Arremesso em Movimento" />
        </label>
        <div class="row-2">
          <label class="field">
            <span>Tipo *</span>
            <select name="tipo" required>
              <option value="fisico" ${(editingEx?.tipo || 'fisico') !== 'esportivo' ? 'selected' : ''}>Treino Físico</option>
              <option value="esportivo" ${editingEx?.tipo === 'esportivo' ? 'selected' : ''}>Treino Esportivo</option>
            </select>
          </label>
          <label class="field">
            <span>Esporte (para Esportivo)</span>
            <select name="esporte">
              <option value="">— Geral / Não se aplica —</option>
              ${sortedSports.map(sp => `<option value="${esc(sp.nome)}" ${editingEx?.esporte === sp.nome ? 'selected' : ''}>${esc(sp.nome)}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="row-2">
          <label class="field">
            <span>Grupo muscular / Categoria *</span>
            <select name="grupo_muscular" required>
              ${activeGroups.map(g => `<option value="${esc(g)}" ${editingEx?.grupo_muscular === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>Equipamento *</span>
            <input name="equipamento" required value="${esc(editingEx?.equipamento || '')}" placeholder="Ex.: Barra / Halteres / Quadra" />
          </label>
        </div>
        <div class="row-2">
          <label class="field">
            <span>Nível</span>
            <select name="nivel">
              <option value="iniciante" ${editingEx?.nivel === 'iniciante' ? 'selected' : ''}>Iniciante</option>
              <option value="intermediario" ${(!editingEx || editingEx.nivel === 'intermediario') ? 'selected' : ''}>Intermediário</option>
              <option value="avancado" ${editingEx?.nivel === 'avancado' ? 'selected' : ''}>Avançado</option>
            </select>
          </label>
          <label class="field">
            <span>URL de Mídia / YouTube / Vídeo / GIF (opcional)</span>
            <input name="media_url" id="admin-media-url-input" type="url" value="${esc(editingEx?.media_url || '')}" placeholder="YouTube, .mp4, .webm ou .gif" />
          </label>
        </div>
        <div class="emp-preview-wrap">
          <span class="emp-preview-label">Pré-visualização ao vivo</span>
          <div id="admin-media-preview">
            ${ExerciseMediaPlayer(editingEx?.media_url || '', editingEx?.nome || 'Pré-visualização do exercício')}
          </div>
        </div>
        <label class="field">
          <span>Instruções biomecânicas (opcional)</span>
          <input name="instrucoes" value="${esc(editingEx?.instrucoes || '')}" placeholder="Ex.: Manter escápulas retraídas e controlar a descida." />
        </label>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn primary">${ICON.check}<span>${editingEx ? 'Atualizar Exercício' : 'Salvar no Catálogo'}</span></button>
          ${editingEx ? '<button type="button" class="btn ghost" data-action="cancel-edit-catalog">Cancelar edição</button>' : ''}
        </div>
      </form>
    </div>

    <div class="card">
      <h2>Exercícios Cadastrados (${catalogExercises.length})</h2>
      <p class="sub">Disponíveis para protocolos físicos e esportivos filtrados por grupo.</p>
      <ul class="list" style="max-height:520px;overflow-y:auto">
        ${catalogExercises.length ? catalogExercises.map(ex => `
          <li class="item" style="grid-template-columns:minmax(0,1fr) auto">
            <div>
              <div class="t">${esc(ex.nome)} <span class="role-chip ${ex.tipo === 'esportivo' ? 'trainer' : ''}">${ex.tipo === 'esportivo' ? esc(ex.esporte || 'Esportivo') : 'Físico'}</span></div>
              <div class="m"><b class="c-lime">${esc(ex.grupo_muscular)}</b> · ${esc(ex.equipamento || 'Livre')} · ${esc(ex.nivel || 'intermediario')}</div>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
              ${ex.media_url ? `<button type="button" class="btn ghost small" data-action="open-exercise-media" data-ex-name="${esc(ex.nome)}" data-media-url="${esc(ex.media_url)}" data-instrucoes="${esc(ex.instrucoes || '')}" data-grupo="${esc(ex.grupo_muscular || '')}" data-equip="${esc(ex.equipamento || '')}">Mídia</button>` : ''}
              <button type="button" class="btn ghost small" data-action="edit-catalog-exercise" data-id="${esc(ex.id)}">Editar</button>
              ${del('del-catalog-exercise', ex.id)}
            </div>
          </li>
        `).join('') : '<p class="empty">Nenhum exercício no catálogo.</p>'}
      </ul>
    </div>
  </div>`;
}

function renderAdminFoods() {
  const categories = [
    'Proteínas', 'Carboidratos', 'Leguminosas', 'Frutas', 'Laticínios',
    'Gorduras boas', 'Vegetais', 'Suplementos', 'Bebidas', 'Geral',
  ];
  const editingFood = editingFoodId
    ? foodsCatalog.find(x => String(x.id) === String(editingFoodId)) || null
    : null;
  const activeCats = editingFood?.categoria && !categories.includes(editingFood.categoria)
    ? [editingFood.categoria, ...categories]
    : categories;
  const sortedFoods = [...foodsCatalog].sort((a, b) =>
    String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR', { sensitivity: 'base' })
  );

  return `
  <div class="grid-2">
    <div class="card">
      <h2>${ICON.plus} ${editingFood ? `Editar Alimento: ${esc(editingFood.nome)}` : 'Cadastrar Alimento no Banco de Dados'}</h2>
      <p class="sub">Os valores nutricionais são referentes a <b>100 g</b>. Esses alimentos ficam disponíveis no dropdown de <b>Planejar Refeição</b>.</p>
      <form class="form" data-form="admin-food">
        <input type="hidden" name="fid" value="${esc(editingFood?.id || '')}" />
        <label class="field">
          <span>Nome do alimento *</span>
          <input name="nome" required value="${esc(editingFood?.nome || '')}" placeholder="Ex.: Peito de frango grelhado" />
        </label>
        <label class="field">
          <span>Categoria *</span>
          <select name="categoria" required>
            ${activeCats.map(c => `<option value="${esc(c)}" ${(editingFood?.categoria || 'Geral') === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </label>
        <div class="row-2">
          <label class="field">
            <span>Calorias (kcal / 100g) *</span>
            <input name="kcal_100g" type="number" min="0" max="2000" step="0.1" required value="${esc(editingFood?.kcal_100g ?? '')}" placeholder="Ex.: 159" />
          </label>
          <label class="field">
            <span>Proteína (g / 100g) *</span>
            <input name="proteina_100g" type="number" min="0" max="100" step="0.1" required value="${esc(editingFood?.proteina_100g ?? '')}" placeholder="Ex.: 32" />
          </label>
        </div>
        <div class="row-2">
          <label class="field">
            <span>Carboidratos (g / 100g)</span>
            <input name="carbo_100g" type="number" min="0" max="100" step="0.1" value="${esc(editingFood?.carbo_100g ?? '')}" placeholder="Opcional" />
          </label>
          <label class="field">
            <span>Gorduras (g / 100g)</span>
            <input name="gordura_100g" type="number" min="0" max="100" step="0.1" value="${esc(editingFood?.gordura_100g ?? '')}" placeholder="Opcional" />
          </label>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn primary">${ICON.check}<span>${editingFood ? 'Atualizar Alimento' : 'Salvar no Banco'}</span></button>
          ${editingFood ? '<button type="button" class="btn ghost" data-action="cancel-edit-food">Cancelar edição</button>' : ''}
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2>Alimentos Cadastrados (${sortedFoods.length})</h2>
          <p class="sub" style="margin-bottom:0">Valores por 100 g · ordenados alfabeticamente.</p>
        </div>
        <button type="button" class="btn ghost small" data-action="refresh-admin-data">${ICON.refresh}<span>Atualizar</span></button>
      </div>
      <ul class="list" style="max-height:520px;overflow-y:auto">
        ${sortedFoods.length ? sortedFoods.map(fd => `
          <li class="item" style="grid-template-columns:minmax(0,1fr) auto">
            <div>
              <div class="t">${esc(fd.nome)} <span class="role-chip">${esc(fd.categoria || 'Geral')}</span></div>
              <div class="m"><b class="c-food">${Math.round(Number(fd.kcal_100g) || 0)} kcal</b> · ${Number(fd.proteina_100g) || 0}g prot${Number(fd.carbo_100g) ? ` · ${Number(fd.carbo_100g)}g carb` : ''}${Number(fd.gordura_100g) ? ` · ${Number(fd.gordura_100g)}g gord` : ''} <span style="opacity:.7">/ 100g</span></div>
            </div>
            <div style="display:flex;gap:6px;align-items:center">
              <button type="button" class="btn ghost small" data-action="edit-food" data-id="${esc(fd.id)}">Editar</button>
              ${del('del-food', fd.id)}
            </div>
          </li>
        `).join('') : '<p class="empty">Nenhum alimento cadastrado no banco.</p>'}
      </ul>
    </div>
  </div>`;
}

function renderAdminAi() {
  return `
  <div class="grid-2">
    <div class="card">
      <h2>${ICON.sparkle} Configurações do Motor de Geração de Treinos</h2>
      <p class="sub">Parâmetros que controlam como o gerador automático monta as fichas a partir do catálogo.</p>
      <form class="form" data-form="admin-ai-settings">
        <div class="row-2">
          <label class="field">
            <span>Modelo</span>
            <select name="modelo">
              ${['gemini-2.5-flash', 'gemini-2.5-pro', 'gpt-4o-mini', 'claude-3-5-sonnet'].map(m => `<option value="${m}" ${aiSettings.modelo === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>Máx. exercícios por ficha gerada</span>
            <input name="max_exercicios_por_treino" type="number" min="3" max="12" value="${aiSettings.max_exercicios_por_treino || 6}" required />
          </label>
        </div>
        <label class="field">
          <span>Temperatura criativa (0.0 a 1.0)</span>
          <input name="temperatura" type="number" step="0.05" min="0" max="1" value="${aiSettings.temperatura ?? 0.4}" required />
        </label>
        <label class="field">
          <span>Instruções do gerador</span>
          <textarea name="prompt_sistema" rows="4" required>${esc(aiSettings.prompt_sistema)}</textarea>
        </label>
        <button type="submit" class="btn primary">${ICON.check}<span>Salvar configurações</span></button>
      </form>
    </div>

    <div class="card">
      <h2>${ICON.sparkle} Testar Geração de Ficha a partir do Catálogo</h2>
      <p class="sub">Gera imediatamente uma ficha baseada no objetivo do usuário e nos exercícios ativos no catálogo.</p>
      <form class="form" data-form="generate-ai-workout">
        <label class="field">
          <span>Foco muscular desejado</span>
          <select name="foco_ia">
            <option value="Peito e Tríceps">Peito e Tríceps</option>
            <option value="Costas e Bíceps">Costas e Bíceps</option>
            <option value="Pernas e Ombros">Pernas e Ombros</option>
            <option value="Full Body / Condicionamento">Full Body / Condicionamento</option>
          </select>
        </label>
        <button type="submit" class="btn body">${ICON.sparkle}<span>Gerar Ficha usando Catálogo Base</span></button>
      </form>
      <div class="sweat-box" style="margin-top:14px">
        <b class="c-lime">Status do Catálogo</b>
        <p class="note" style="margin:4px 0 0">${catalogExercises.length} exercícios disponíveis no catálogo.</p>
      </div>
    </div>
  </div>`;
}

function renderAdminSports() {
  const sorted = sortSports(sportsList);
  const editing = editingSportId ? sorted.find(s => String(s.id) === String(editingSportId)) : null;

  return `
  <div class="grid-2">
    <div class="card">
      <h2>${ICON.trophy} ${editing ? 'Editar Esporte' : 'Adicionar Esporte ao Catálogo'}</h2>
      <p class="sub">Gerencie a lista de esportes disponível para os Personal Trainers definirem nos Dados dos alunos. A lista é sempre ordenada alfabeticamente.</p>
      ${editing ? `
      <form class="form" data-form="admin-edit-sport">
        <input type="hidden" name="id" value="${esc(editing.id)}" />
        <label class="field">
          <span>Nome do esporte *</span>
          <input name="nome" type="text" value="${esc(editing.nome)}" required placeholder="Ex.: Atletismo" />
        </label>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn primary">${ICON.check}<span>Salvar alteração</span></button>
          <button type="button" class="btn ghost" data-action="cancel-edit-sport">Cancelar</button>
        </div>
      </form>` : `
      <form class="form" data-form="admin-add-sport">
        <label class="field">
          <span>Nome do esporte *</span>
          <input name="nome" type="text" required placeholder="Ex.: Remo Indoor, Ciclismo de Estrada..." />
        </label>
        <div>
          <button type="submit" class="btn primary">${ICON.plus}<span>Adicionar esporte</span></button>
        </div>
      </form>`}
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2>Esportes Cadastrados (${sorted.length})</h2>
          <p class="sub">Listados em ordem alfabética. Você pode editar ou remover qualquer item.</p>
        </div>
        <button class="btn ghost small" data-action="refresh-admin-data">${ICON.refresh}<span>Atualizar</span></button>
      </div>
      <ul class="list" style="max-height:460px;overflow-y:auto">
        ${sorted.length ? sorted.map(sp => `
          <li class="item" style="grid-template-columns:minmax(0,1fr) auto">
            <div class="t">${esc(sp.nome)}</div>
            <div style="display:flex;gap:6px;align-items:center">
              <button type="button" class="btn ghost small" data-action="edit-sport" data-id="${esc(sp.id)}">Editar</button>
              <button type="button" class="btn danger small" data-action="del-sport" data-id="${esc(sp.id)}">Remover</button>
            </div>
          </li>
        `).join('') : '<p class="empty">Nenhum esporte cadastrado.</p>'}
      </ul>
    </div>
  </div>

  <div class="card">
    <div class="card-head">
      <div>
        <h2>${ICON.dumbbellInline} Banco de Treinos Esportivos (${sportWorkoutsCatalog.length})</h2>
        <p class="sub">Cadastre modelos de treinos esportivos vinculados a um esporte do catálogo. Quando o Personal editar um aluno, os modelos já aparecem filtrados pelo esporte selecionado nos Dados do aluno.</p>
      </div>
      <button type="button" class="btn primary small" data-action="new-sport-workout-template">${ICON.plus}<span>Novo Modelo Esportivo</span></button>
    </div>
    ${sportWorkoutsCatalog.length ? `
      <div style="display:grid;gap:10px;margin-top:8px">
        ${[...sportWorkoutsCatalog].sort((a, b) => String(a.esporte || '').localeCompare(String(b.esporte || ''), 'pt-BR')).map(sw => `
          <div class="item" style="grid-template-columns:minmax(0,1fr) auto;align-items:flex-start;background:var(--bg-2)">
            <div>
              <div class="t"><span class="role-chip trainer" style="margin-right:6px">${esc(sw.esporte || 'Geral')}</span><b>${esc(sw.nome)}</b> ${sw.foco ? `— <span style="color:var(--muted)">${esc(sw.foco)}</span>` : ''}</div>
              ${sw.descricao ? `<div class="m" style="margin-top:3px">${esc(sw.descricao)}</div>` : ''}
              <div class="m" style="margin-top:4px;color:var(--text)">
                ${(sw.itens || []).length
                  ? sw.itens.map(it => `${esc(it.nome)} (${it.series}x ${esc(it.reps)})`).join(' · ')
                  : 'Sem atividades detalhadas.'}
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn ghost small" data-action="edit-sport-workout" data-id="${esc(sw.id)}">Editar</button>
              <button type="button" class="btn danger small" data-action="del-sport-workout" data-id="${esc(sw.id)}">Excluir</button>
            </div>
          </div>
        `).join('')}
      </div>` : '<p class="empty">Nenhum modelo de treino esportivo cadastrado ainda.</p>'}
  </div>`;
}

/* =========================================================================
   ABA EXCLUSIVA DO PERSONAL TRAINER (/app/protocolos — Protocolos Prontos + Prompt IA)
   ========================================================================= */
function renderProtocolos() {
  const allowPhys = canManagePhysicalStudentWorkouts();
  const allowSport = canManageSportStudentWorkouts();
  const myStudents = allProfilesList.filter(u =>
    isRealAdmin()
      ? getUserRoles(u).includes('user')
      : (getUserRoles(u).includes('user') && String(u.trainer_id) === String(currentUserId))
  );
  const myProtocols = workoutProtocols.filter(p => {
    if (!isMyProtocol(p)) return false;
    const isSport = p.tipo === 'esportivo';
    if (isSport && !allowSport) return false;
    if (!isSport && !allowPhys) return false;
    return true;
  });

  return `
  <div class="card">
    <h2>${ICON.sparkle} Gerar Protocolo</h2>
    <p class="sub">Defina suas diretrizes personalizadas de prescrição. Esse prompt será usado sempre que você gerar treinos (para você ou para seus alunos).</p>
    <form class="form" data-form="trainer-save-prompt">
      <label class="field">
        <span>Suas instruções de prescrição</span>
        <textarea name="trainer_ai_prompt" rows="4" placeholder="Ex.: Comece sempre com exercícios compostos multiarticulares, utilize 3 a 4 séries por exercício, priorize segurança articular e ajuste repetições conforme o objetivo do aluno...">${esc(S.profile.trainerAiPrompt || '')}</textarea>
      </label>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="submit" class="btn primary small">${ICON.check}<span>Salvar meu prompt</span></button>
        <button type="button" class="btn body small" data-action="open-ai-workout-dialog">${ICON.sparkle}<span>Gerar Protocolo</span></button>
      </div>
    </form>
  </div>

  <div class="card">
    <div class="card-head">
      <div>
        <h2>${ICON.dumbbellInline} Protocolos de Treino (${myProtocols.length})</h2>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn primary small" data-action="new-protocol">${ICON.plus}<span>Novo Protocolo</span></button>
        <button type="button" class="btn ghost small" data-action="refresh-admin-data">${ICON.refresh}<span>Atualizar</span></button>
      </div>
    </div>

    ${myProtocols.length ? `
      <div style="display:grid;gap:12px;margin-top:10px">
        ${myProtocols.map(pr => {
          const treinos = normalizeProtocolTreinos(pr);
          const isCollapsed = collapsedProtocols.has(String(pr.id));
          return `
          <div class="class-tab-box">
            <div class="class-tab-box-head">
              <div style="min-width:0">
                <div class="plan-name" style="font-size:1.05rem">
                  ${esc(pr.nome)}
                  <span class="role-chip ${pr.tipo === 'esportivo' ? 'trainer' : 'user'}">${pr.tipo === 'esportivo' ? esc(pr.esporte || 'Esportivo') : 'Físico'}</span>
                  <span class="role-chip">${treinos.length} ${treinos.length === 1 ? 'treino' : 'treinos'}</span>
                  ${pr.foco ? ` <span class="role-chip">${esc(pr.foco)}</span>` : ''}
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;flex:none">
                <button type="button" class="btn ghost small" data-action="toggle-protocol-collapse" data-id="${esc(pr.id)}">${isCollapsed ? 'Expandir' : 'Minimizar'}</button>
                ${!isCollapsed ? `
                  <button type="button" class="btn ghost small" data-action="edit-protocol" data-id="${esc(pr.id)}">Editar</button>
                  <button type="button" class="btn danger small" data-action="del-protocol" data-id="${esc(pr.id)}">Excluir</button>
                ` : ''}
              </div>
            </div>

            ${!isCollapsed ? `
              <div style="display:grid;gap:10px">
                ${treinos.length ? treinos.map(tr => `
                  <div style="display:grid;gap:6px;padding:10px 12px;border-radius:12px;background:var(--bg-2);border:1px solid var(--line)">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <span class="proto-day-badge" style="min-width:auto;padding:3px 9px">${esc(tr.nome)}</span>
                      ${tr.foco ? `<span class="m" style="color:var(--muted)">${esc(tr.foco)}</span>` : ''}
                    </div>
                    ${(tr.exercicios || []).map((ex, idx) => `
                      <div class="item" style="grid-template-columns:minmax(0,1fr);background:var(--surface);padding:9px 12px">
                        <div class="t">${idx + 1}. ${esc(ex.nome)} ${ex.grupo_muscular ? `<span class="role-chip" style="margin-left:4px">${esc(ex.grupo_muscular)}</span>` : ''} <span class="m" style="margin-left:6px">${ex.series}x ${esc(ex.reps)}</span></div>
                        ${ex.observacoes ? `<div class="m" style="margin-top:4px;color:var(--muted)">Obs.: ${esc(ex.observacoes)}</div>` : ''}
                      </div>
                    `).join('')}
                  </div>
                `).join('') : '<p class="empty" style="padding:6px 0">Sem treinos cadastrados neste protocolo.</p>'}
              </div>

              <form data-form="apply-protocol-student" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding-top:8px;box-shadow:0 -1px 0 var(--line)">
                <input type="hidden" name="protocol_id" value="${esc(pr.id)}" />
                <select name="student_id" required style="flex:1 1 180px;min-width:0;padding:8px 10px;font-size:.84rem">
                  <option value="">— Aplicar protocolo completo para... —</option>
                  <option value="__self__">Para mim (Meu próprio treino)</option>
                  ${myStudents.map(st => `<option value="${esc(st.id)}">${esc(st.nome || st.email)}</option>`).join('')}
                </select>
                <button type="submit" class="btn primary small">${ICON.check}<span>Aplicar protocolo</span></button>
              </form>
            ` : ''}
          </div>`;
        }).join('')}
      </div>` : '<p class="empty">Nenhum protocolo salvo ainda. Clique em "Novo Protocolo" para montar seu primeiro modelo pronto.</p>'}
  </div>`;
}

/* =========================================================================
   ABA EXCLUSIVA DO PERSONAL TRAINER (/app/alunos — role === 'trainer' ou 'admin')
   - Registra novos alunos (já define role = 'user' e trainer_id = ID do personal logado)
   - Ao clicar em "Editar", abre direto em Top Tabs: [Dados | Medidas | Treinos]
   ========================================================================= */
function renderAlunos() {
  const myStudents = allProfilesList.filter(u =>
    S.profile.role === 'admin'
      ? u.role === 'user'
      : (u.role === 'user' && String(u.trainer_id) === String(currentUserId))
  );

  // 0. Área interna da Turma: lista expansível de alunos (fechada por padrão), Top Tabs dinâmicas com "+" e swipe horizontal suave
  if (editingClassWorkoutsId) {
    const cls = trainerClasses.find(c => String(c.id) === String(editingClassWorkoutsId));
    if (!cls) {
      editingClassWorkoutsId = null;
    } else {
      const members = (cls.member_ids || [])
        .map(mid => myStudents.find(s => String(s.id) === String(mid)) || allProfilesList.find(s => String(s.id) === String(mid)))
        .filter(Boolean);
      const tabs = getClassTabs(cls.id);
      const activeTab = tabs.find(t => String(t.id) === String(selectedClassWorkoutId)) || tabs[0] || null;
      if (activeTab && String(selectedClassWorkoutId) !== String(activeTab.id)) {
        selectedClassWorkoutId = String(activeTab.id);
      }
      const activeIdx = Math.max(0, tabs.findIndex(t => activeTab && String(t.id) === String(activeTab.id)));
      const tabCount = Math.max(1, tabs.length);
      const stepPct = 100 / tabCount;

      return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <button type="button" class="btn ghost small" data-action="close-class-workouts">← Voltar para Início</button>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn ghost small" data-action="edit-class" data-id="${esc(cls.id)}">${ICON.edit}<span>Editar Turma</span></button>
          <button type="button" class="btn danger small" data-action="del-class" data-id="${esc(cls.id)}">Excluir Turma</button>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div>
            <h2>${ICON.trophy} ${esc(cls.nome)}${cls.esporte ? ` <span class="role-chip trainer">${esc(cls.esporte)}</span>` : ''}</h2>
            <p class="sub" style="margin-bottom:0">${members.length} ${members.length === 1 ? 'aluno' : 'alunos'} na turma · Arraste para o lado para alternar entre as quantidades.</p>
          </div>
        </div>

        <!-- Lista expansível de alunos (normalmente fechada) -->
        <div class="class-accordion ${classStudentsExpanded ? 'open' : ''}" style="margin-top:12px">
          <button type="button" class="class-accordion-head" data-action="toggle-class-students" aria-expanded="${classStudentsExpanded ? 'true' : 'false'}">
            <span style="display:inline-flex;align-items:center;gap:8px">${ICON.users} Alunos da turma (${members.length})</span>
            <span class="class-accordion-chevron">${ICON.chev}</span>
          </button>
          ${classStudentsExpanded ? `
            <div class="class-accordion-body">
              ${members.length ? members.map(m => `
                <div class="item" style="grid-template-columns:minmax(0,1fr) auto;padding:10px 12px;background:var(--surface)">
                  <div>
                    <div class="t">${esc(m.nome || 'Aluno')}</div>
                    <div class="m">${esc(m.email || '')}</div>
                  </div>
                  <button type="button" class="btn ghost small" data-action="open-student-editor" data-id="${esc(m.id)}">Ver aluno</button>
                </div>
              `).join('') : '<p class="empty" style="padding:8px 0">Nenhum aluno vinculado a esta turma ainda.</p>'}
              <div>
                <button type="button" class="btn ghost small" data-action="edit-class" data-id="${esc(cls.id)}">Gerenciar alunos da turma</button>
              </div>
            </div>` : ''}
        </div>

        <!-- Top Tabs dinâmicas por quantidade de alunos + botão "+" no final -->
        <div class="class-tabs-bar" id="class-top-tabs" role="tablist" aria-label="Quantidade de alunos presentes">
          <div class="class-tabs-scroll">
            ${tabs.map(tab => {
              const lbl = formatGroupSizeLabel(tab.nome || tab.group_size);
              const isAct = activeTab && String(activeTab.id) === String(tab.id);
              return `<button type="button" class="top-tab ${isAct ? 'active' : ''}" data-action="select-class-tab" data-id="${esc(tab.id)}">${esc(lbl)}</button>`;
            }).join('')}
          </div>
          <button type="button" class="class-tab-add-btn" data-action="open-class-tab-add" data-id="${esc(cls.id)}" title="Adicionar nova quantidade de alunos" aria-label="Adicionar quantidade de alunos">${ICON.plus}</button>
        </div>

        ${tabs.length ? `
          <div class="swipe-viewport" data-swipe-group="class-tabs" data-swipe-count="${tabCount}" data-swipe-index="${activeIdx}">
            <div class="swipe-track" id="class-swipe-track" style="width:${tabCount * 100}%;transform:translate3d(-${activeIdx * stepPct}%,0,0)">
              ${tabs.map(tab => {
                const isThisActive = activeTab && String(activeTab.id) === String(tab.id);
                const lbl = formatGroupSizeLabel(tab.nome || tab.group_size);
                return `
                <div class="swipe-pane" style="width:${stepPct}%">
                  <div class="class-tab-box">
                    <div class="class-tab-box-head">
                      <div style="min-width:0">
                        <h3 style="margin:0;font-size:1.1rem">${esc(lbl)}</h3>
                        ${tab.descricao ? `<p class="note" style="margin:4px 0 0;color:var(--muted)">${esc(tab.descricao)}</p>` : '<p class="note" style="margin:4px 0 0">Sem descrição definida.</p>'}
                      </div>
                      <button type="button" class="kebab-btn ${isThisActive && classTabMenuOpen ? 'active' : ''}" data-action="toggle-class-tab-menu" title="Configurações desta aba" aria-label="Opções do treino">${ICON.moreVert}</button>
                    </div>

                    ${isThisActive && classTabMenuOpen ? `
                      <form class="kebab-panel" data-form="class-tab-settings">
                        <input type="hidden" name="class_id" value="${esc(cls.id)}" />
                        <input type="hidden" name="workout_id" value="${esc(tab.id)}" />
                        <label class="field">
                          <span>Editar Nome (quantidade de alunos)</span>
                          <input name="nome" type="text" required value="${esc(lbl)}" placeholder="Ex.: 2 alunos" />
                        </label>
                        <label class="field">
                          <span>Descrição</span>
                          <input name="descricao" type="text" value="${esc(tab.descricao || '')}" placeholder="Ex.: Treino técnico em dupla" />
                        </label>
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                          <button type="button" class="btn danger small" data-action="delete-class-tab" data-id="${esc(tab.id)}" data-class-id="${esc(cls.id)}">Excluir</button>
                          <div style="display:flex;gap:8px">
                            <button type="button" class="btn ghost small" data-action="toggle-class-tab-menu">Cancelar</button>
                            <button type="submit" class="btn primary small">${ICON.check}<span>Salvar</span></button>
                          </div>
                        </div>
                      </form>` : ''}

                    <div style="display:grid;gap:8px">
                      ${(tab.itens || []).length ? tab.itens.map((it, idx) => `
                        <div class="item" style="grid-template-columns:minmax(0,1fr) auto;background:var(--surface);padding:12px 14px">
                          <div>
                            <div class="t">${idx + 1}. ${esc(it.nome)}</div>
                            <div class="m">${it.series} ${Number(it.series) === 1 ? 'série / bloco' : 'séries / blocos'}${it.reps ? ` · ${esc(it.reps)}` : ''}</div>
                          </div>
                          <div style="display:flex;align-items:center;gap:4px">
                            <button type="button" class="icon-btn" style="color:var(--muted)" data-action="open-edit-class-exercise" data-id="${idx}" data-class-id="${esc(cls.id)}" data-workout-id="${esc(tab.id)}" title="Editar exercício" aria-label="Editar exercício">${ICON.edit}</button>
                            <button type="button" class="icon-btn" data-action="del-class-exercise" data-id="${idx}" data-class-id="${esc(cls.id)}" data-workout-id="${esc(tab.id)}" title="Remover exercício" aria-label="Remover exercício">${ICON.trash}</button>
                          </div>
                        </div>
                      `).join('') : '<p class="empty" style="padding:10px 0">Nenhum exercício cadastrado para esta quantidade. Clique em "Adicionar exercício".</p>'}
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:6px;box-shadow:0 -1px 0 var(--line)">
                      <button type="button" class="btn ghost small" data-action="open-add-class-exercise" data-id="${esc(tab.id)}" data-class-id="${esc(cls.id)}">${ICON.plus}<span>Adicionar exercício</span></button>
                      <button type="button" class="btn primary small" data-action="open-class-workout-exec" data-id="${esc(tab.id)}" data-class-id="${esc(cls.id)}">Começar Treino →</button>
                    </div>
                  </div>
                </div>`;
              }).join('')}
            </div>
          </div>` : '<p class="empty">Clique no botão "+" acima para adicionar uma quantidade de alunos.</p>'}
      </div>`;
    }
  }

  // 1. Se o Personal clicou em "Editar" em um aluno, exibe diretamente as Top Tabs [Dados | Medidas | Treinos] abrindo em Dados
  if (editingStudentId) {
    const st = myStudents.find(u => String(u.id) === String(editingStudentId))
      || allProfilesList.find(u => String(u.id) === String(editingStudentId));
    if (!st) {
      editingStudentId = null;
      editingStudentSection = 'dados';
    } else {
      const stWorkouts = studentWorkoutsMap[String(st.id)] || [];
      const stSportWorkoutsAll = studentSportWorkoutsMap[String(st.id)] || [];
      const stMeasures = [...(studentMeasuresMap[String(st.id)] || [])].sort((a, b) => b.data.localeCompare(a.data));
      const stName = st.nome || st.email || 'Aluno';
      const stSport = st.esporte || st.notifications?.esporte || '';
      const missing = getStudentMissingInfo(st, stMeasures, stWorkouts, stSportWorkoutsAll);
      const activeSection = ['dados', 'medidas', 'treinos', 'permissoes'].includes(editingStudentSection) ? editingStudentSection : 'dados';
      const activeSectionIdx = ['dados', 'medidas', 'treinos', 'permissoes'].indexOf(activeSection);

      // --- Painel 1: DADOS ---
      const dob = st.nascimento && st.nascimento.dia && st.nascimento.mes && st.nascimento.ano ? st.nascimento : null;
      const idade = st.idade != null ? Number(st.idade) : (dob ? calcAgeFromDOB(dob.dia, dob.mes, dob.ano) : null);
      const alturaM = st.altura_m != null && st.altura_m !== ''
        ? Number(st.altura_m).toFixed(2)
        : (st.altura != null && st.altura !== '' ? (Number(st.altura) / 100).toFixed(2) : '');
      const pesoVal = st.peso != null && st.peso !== '' ? Number(st.peso) : '';
      const sortedSports = sortSports(sportsList);
      const sportOptions = [...sortedSports];
      if (stSport && !sportOptions.some(x => x.nome.toLowerCase() === stSport.toLowerCase())) {
        sportOptions.push({ id: 'custom-current', nome: stSport });
        sportOptions.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
      }

      const dadosPane = `
      <div class="card">
        <h2>${ICON.user} Dados do Aluno — ${esc(stName)}</h2>
        <p class="sub">Atualize os dados pessoais, físicos e o esporte praticado por <b>${esc(stName)}</b> (${esc(st.email || '')}).</p>
        <form class="form" data-form="student-profile">
          <input type="hidden" name="student_id" value="${esc(st.id)}" />
          <label class="field">
            <span>Nome completo</span>
            <input name="nome" type="text" value="${esc(st.nome || '')}" placeholder="Nome completo" required />
          </label>
          <div class="field">
            <span>Data de nascimento (Dia / Mês / Ano)${idade != null ? ` — ${idade} anos` : ''}</span>
            <div class="dob-row">
              <input name="dia" type="number" min="1" max="31" value="${dob ? dob.dia : ''}" placeholder="Dia" required aria-label="Dia" />
              <select name="mes" required aria-label="Mês">
                <option value="">Mês</option>
                ${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
                  .map((m, idx) => `<option value="${idx + 1}" ${dob && +dob.mes === idx + 1 ? 'selected' : ''}>${pad(idx + 1)} · ${m}</option>`).join('')}
              </select>
              <input name="ano" type="number" min="1920" max="2020" value="${dob ? dob.ano : ''}" placeholder="Ano" required aria-label="Ano" />
            </div>
          </div>
          <div class="row">
            <label class="field">
              <span>Sexo</span>
              <select name="sexo" required>
                <option value="">— Selecione —</option>
                <option value="m" ${st.sexo === 'm' ? 'selected' : ''}>Masculino</option>
                <option value="f" ${st.sexo === 'f' ? 'selected' : ''}>Feminino</option>
              </select>
            </label>
            <label class="field">
              <span>Altura (m)</span>
              <input name="altura_m" type="number" step="0.01" min="1.00" max="2.50" value="${alturaM}" placeholder="Ex.: 1.75" required />
            </label>
            <label class="field">
              <span>Peso (kg)</span>
              <input name="peso" type="number" step="0.1" min="25" max="300" value="${pesoVal}" placeholder="Ex.: 72.5" required />
            </label>
          </div>
          <div class="row-2">
            <label class="field">
              <span>Nível de atividade</span>
              <select name="atividade" required>
                <option value="">— Selecione —</option>
                ${[[1.2, 'Sedentário (pouco ou nenhum exercício)'], [1.375, 'Leve (1–3 treinos/sem)'], [1.55, 'Moderado (3–5 treinos/sem)'], [1.725, 'Intenso (6–7 treinos/sem)'], [1.9, 'Atleta (treino 2× ao dia)']]
                  .map(([val, t]) => `<option value="${val}" ${st.atividade != null && Number(st.atividade) === val ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </label>
            <label class="field">
              <span>Objetivo</span>
              <select name="objetivo" required>
                <option value="">— Selecione —</option>
                <option value="perder" ${st.objetivo === 'perder' ? 'selected' : ''}>Perder peso</option>
                <option value="manter" ${st.objetivo === 'manter' ? 'selected' : ''}>Manter o peso</option>
                <option value="ganhar" ${st.objetivo === 'ganhar' ? 'selected' : ''}>Ganhar massa</option>
              </select>
            </label>
          </div>
          <label class="field">
            <span>${ICON.trophy} Esporte praticado pelo aluno (ordem alfabética)</span>
            <select name="esporte">
              <option value="">— Selecione o esporte (opcional) —</option>
              ${sportOptions.map(sp => `<option value="${esc(sp.nome)}" ${stSport === sp.nome ? 'selected' : ''}>${esc(sp.nome)}</option>`).join('')}
            </select>
          </label>
          <div>
            <button type="submit" class="btn primary">${ICON.check}<span>Salvar dados do aluno</span></button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-head">
          <h2>${ICON.wallet} Plano & Mensalidade</h2>
          <button type="button" class="btn body small" data-action="renew-student-plan" data-id="${esc(st.id)}">${ICON.plus}<span>Renovar +30 dias</span></button>
        </div>
        <form class="form" data-form="student-billing">
          <input type="hidden" name="student_id" value="${esc(st.id)}" />
          <div class="row-2">
            <label class="field">
              <span>Data de vencimento</span>
              <input name="plan_due_date" type="date" value="${esc(st.plan_due_date || st.notifications?.planDueDate || '')}" />
            </label>
            <label class="field">
              <span>Valor mensal (R$) — opcional</span>
              <input name="plan_amount" type="number" step="0.01" min="0" value="${esc(st.plan_amount ?? st.notifications?.planAmount ?? '')}" placeholder="Ex.: 150.00" />
            </label>
          </div>
          ${st.phone || st.notifications?.phone ? `<p class="note" style="margin:0">Telefone do aluno: <b style="color:var(--text)">${esc(st.phone || st.notifications?.phone)}</b></p>` : ''}
          <div>
            <button type="submit" class="btn primary small">${ICON.check}<span>Salvar vencimento</span></button>
          </div>
        </form>
      </div>`;

      // --- Painel 2: MEDIDAS ---
      const fields = [['peso', 'Peso', 'kg'], ['cintura', 'Cintura', 'cm'], ['quadril', 'Quadril', 'cm'], ['peito', 'Peito', 'cm'], ['braco', 'Braço', 'cm'], ['coxa', 'Coxa', 'cm'], ['gordura', '% Gordura', '%']];
      const cell = (m, i, f) => {
        if (m[f] == null || m[f] === '') return '<td>—</td>';
        const prev = stMeasures.slice(i + 1).find(x => x[f] != null && x[f] !== '');
        let diff = '';
        if (prev) {
          const dlt = +(m[f] - prev[f]).toFixed(1);
          if (dlt) diff = `<span class="${dlt < 0 ? 'diff-down' : 'diff-up'}">${dlt > 0 ? '+' : ''}${dlt}</span>`;
        }
        return `<td>${m[f]}${diff}</td>`;
      };

      const medidasPane = `
      <div class="card">
        <h2>${ICON.rulerInline} Registrar Nova Medida — ${esc(stName)}</h2>
        <p class="sub">As medidas registradas aqui ficam imediatamente visíveis para o aluno na aba <b>Medidas</b> (somente leitura).</p>
        <form class="form" data-form="student-measure">
          <input type="hidden" name="student_id" value="${esc(st.id)}" />
          <label class="field"><span>Data da avaliação</span><input name="data" type="date" value="${dkey()}" max="${dkey()}" required /></label>
          <div class="row">${fields.map(([f, l, u]) => `<label class="field"><span>${l} (${u})</span><input name="${f}" type="number" step="0.1" min="0" max="400" placeholder="—" /></label>`).join('')}</div>
          <div><button type="submit" class="btn body">${ICON.plus}<span>Salvar medidas do aluno</span></button></div>
        </form>
      </div>

      <div class="card">
        <h2>Histórico de Medidas (${stMeasures.length})</h2>
        <p class="sub">Diferenças calculadas em relação à avaliação anterior.</p>
        ${stMeasures.length ? `<div class="table-wrap"><table>
          <thead><tr><th>Data</th>${fields.map(f => `<th>${f[1]}</th>`).join('')}<th></th></tr></thead>
          <tbody>${stMeasures.map((m, i) => `<tr><td>${parseKey(m.data).toLocaleDateString('pt-BR')}</td>${fields.map(f => cell(m, i, f[0])).join('')}<td><button type="button" class="icon-btn" data-action="del-student-measure" data-id="${esc(m.id)}" data-student-id="${esc(st.id)}" aria-label="Remover">${ICON.trash}</button></td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="empty">Nenhuma medida registrada para este aluno ainda.</p>'}
      </div>`;

      // --- Painel 3: TREINOS (Físicos + Esportivos + Protocolos + IA) ---
      const stSportWorkouts = stSport
        ? stSportWorkoutsAll.filter(sw => !sw.esporte || sw.esporte.toLowerCase() === stSport.toLowerCase())
        : stSportWorkoutsAll;
      const sportPlanOn = Boolean(st.sport_plan_enabled ?? st.notifications?.sportPlanEnabled ?? false);
      const matchingTemplates = stSport
        ? sportWorkoutsCatalog.filter(t => String(t.esporte || '').toLowerCase() === stSport.toLowerCase())
        : sportWorkoutsCatalog;
      const activeStTab = ['resumo', 'fisico', 'esportivo'].includes(studentTrainingTab) ? studentTrainingTab : 'fisico';
      const myProtocols = workoutProtocols.filter(p =>
        isMyProtocol(p) && (p.tipo || 'fisico') !== 'esportivo'
      );

      const resumoGeralView = `
      <div class="nutri-summary-grid">
        <div class="card nutri-summary-card">
          <div class="card-head">
            <div style="display:flex;align-items:center;gap:8px">${ICON.dumbbellInline}<h2 style="margin:0">Treinos Físicos</h2></div>
            <b class="c-lime">${stWorkouts.length}</b>
          </div>
          <p class="note" style="margin:0">${stWorkouts.length
            ? `${stWorkouts.length} ${stWorkouts.length === 1 ? 'ficha física ativa' : 'fichas físicas ativas'} para ${esc(stName.split(' ')[0])}.`
            : 'Nenhuma ficha física cadastrada ainda.'}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
            <button type="button" class="btn primary small" data-action="set-student-training-tab" data-id="fisico">Gerenciar Físicos →</button>
          </div>
        </div>

        <div class="card nutri-summary-card">
          <div class="card-head">
            <div style="display:flex;align-items:center;gap:8px">${ICON.trophy}<h2 style="margin:0">Treinos Esportivos</h2></div>
            <span class="role-chip ${sportPlanOn ? 'user' : ''}">${sportPlanOn ? 'Habilitado' : 'Desativado'}</span>
          </div>
          <p class="note" style="margin:0">Esporte do aluno: <b style="color:var(--text)">${esc(stSport || 'Não definido nos Dados')}</b> · ${stSportWorkouts.length} ${stSportWorkouts.length === 1 ? 'treino' : 'treinos'}.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
            <button type="button" class="btn body small" data-action="set-student-training-tab" data-id="esportivo">Gerenciar Esportivos →</button>
          </div>
        </div>
      </div>`;

      const treinosFisicosView = `
      <div class="card">
        <div class="card-head">
          <div>
            <h2>${ICON.dumbbellInline} Treinos Físicos de ${esc(stName)} (${stWorkouts.length})</h2>
            <p class="sub">Acrescente fichas manualmente, aplique um Protocolo pronto ou gere um treino com IA.</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn body small" data-action="open-ai-workout-dialog" data-id="${esc(st.id)}" data-name="${esc(stName)}">${ICON.sparkle}<span>Gerar com IA</span></button>
            <button type="button" class="btn primary small" data-action="prescribe-workout" data-id="${esc(st.id)}" data-name="${esc(stName)}">${ICON.plus}<span>Acrescentar Treino</span></button>
          </div>
        </div>

        ${myProtocols.length ? `
          <form data-form="apply-protocol-student" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0 12px;padding:10px 12px;border-radius:12px;background:var(--bg-2)">
            <input type="hidden" name="student_id" value="${esc(st.id)}" />
            <select name="protocol_id" required style="flex:1 1 180px;min-width:0;padding:8px 10px;font-size:.84rem">
              <option value="">— Aplicar Protocolo pronto neste aluno —</option>
              ${myProtocols.map(pr => `<option value="${esc(pr.id)}">${esc(pr.nome)}${pr.foco ? ` (${esc(pr.foco)})` : ''}</option>`).join('')}
            </select>
            <button type="submit" class="btn ghost small">${ICON.plus}<span>Aplicar Protocolo</span></button>
          </form>` : ''}

        ${stWorkouts.length ? `
          <div style="display:grid;gap:10px;margin-top:8px">
            ${stWorkouts.map(w => `
              <div class="item" style="grid-template-columns:minmax(0,1fr) auto;align-items:flex-start;background:var(--bg-2)">
                <div>
                  <div class="t"><b>${esc(w.nome)}</b> ${w.foco ? `— <span style="color:var(--muted)">${esc(w.foco)}</span>` : ''}</div>
                  <div class="m" style="margin-top:4px;color:var(--text)">
                    ${(w.exercicios || []).length
                      ? w.exercicios.map(ex => `${esc(ex.nome)} (${ex.series}x${esc(ex.reps)})`).join(' · ')
                      : 'Nenhum exercício cadastrado nesta ficha.'}
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="btn ghost small" data-action="edit-student-workout" data-id="${esc(w.id)}" data-student-id="${esc(st.id)}" data-student-name="${esc(stName)}">Editar</button>
                  <button type="button" class="btn danger small" data-action="del-student-workout" data-id="${esc(w.id)}" data-student-id="${esc(st.id)}">Excluir</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : '<p class="empty" style="padding:12px 0">Este aluno ainda não possui fichas de treino físico. Clique em "Acrescentar Treino" ou "Gerar com IA".</p>'}
      </div>`;

      const treinosEsportivosView = `
      <div class="reminder-card ${sportPlanOn ? '' : 'disabled'}">
        <div class="reminder-head">
          <div class="reminder-title-wrap">
            ${ICON.trophy}
            <div>
              <h2 style="margin:0">Planilha de Treinos Esportivos</h2>
              <p class="note" style="margin:2px 0 0">${sportPlanOn
                ? `Habilitada para ${esc(stName.split(' ')[0])} · O aluno verá as abas de Treinos Físicos e Treinos Esportivos.`
                : 'Desabilitada · Ative o botão ao lado para exibir treinos esportivos na tela do aluno.'}</p>
            </div>
          </div>
          <label class="switch" title="Habilitar ou desabilitar planilha de Treinos Esportivos para este aluno">
            <input type="checkbox" data-action="toggle-student-sport-plan" data-id="${esc(st.id)}" ${sportPlanOn ? 'checked' : ''} />
            <span class="switch-track"></span>
          </label>
        </div>

        <div class="reminder-body">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <p class="note" style="margin:0">Filtro automático pelo esporte nos Dados: <b style="color:var(--text)">${esc(stSport || 'Todos os esportes (defina um esporte em Dados)')}</b></p>
            <button type="button" class="btn primary small" data-action="new-student-sport-workout" data-id="${esc(st.id)}" data-sport="${esc(stSport)}" data-name="${esc(stName)}" ${sportPlanOn ? '' : 'disabled'}>${ICON.plus}<span>Novo Treino Esportivo</span></button>
          </div>

          ${stSportWorkouts.length ? `
            <div style="display:grid;gap:10px">
              ${stSportWorkouts.map(sw => `
                <div class="item" style="grid-template-columns:minmax(0,1fr) auto;align-items:flex-start;background:var(--bg-2)">
                  <div>
                    <div class="t"><span class="role-chip trainer" style="margin-right:6px">${esc(sw.esporte || stSport || 'Esporte')}</span><b>${esc(sw.nome)}</b> ${sw.foco ? `— <span style="color:var(--muted)">${esc(sw.foco)}</span>` : ''}</div>
                    ${sw.descricao ? `<div class="m" style="margin-top:3px">${esc(sw.descricao)}</div>` : ''}
                    <div class="m" style="margin-top:4px;color:var(--text)">
                      ${(sw.itens || []).length
                        ? sw.itens.map(it => `${esc(it.nome)} (${it.series}x ${esc(it.reps)})`).join(' · ')
                        : 'Sem atividades detalhadas.'}
                    </div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button type="button" class="btn ghost small" data-action="edit-student-sport-workout" data-id="${esc(sw.id)}" data-student-id="${esc(st.id)}" data-student-name="${esc(stName)}" ${sportPlanOn ? '' : 'disabled'}>Editar</button>
                    <button type="button" class="btn danger small" data-action="del-student-sport-workout" data-id="${esc(sw.id)}" data-student-id="${esc(st.id)}" ${sportPlanOn ? '' : 'disabled'}>Excluir</button>
                  </div>
                </div>
              `).join('')}
            </div>` : `<p class="empty" style="padding:10px 0">Nenhum treino esportivo${stSport ? ` de ${esc(stSport)}` : ''} atribuído a este aluno ainda.</p>`}

          ${matchingTemplates.length ? `
            <div style="padding-top:12px;box-shadow:0 -1px 0 var(--line)">
              <div class="group-title" style="margin-top:0"><span>Modelos prontos${stSport ? ` de ${esc(stSport)}` : ''} (${matchingTemplates.length})</span></div>
              <div style="display:grid;gap:8px">
                ${matchingTemplates.map(tpl => `
                  <div class="item" style="grid-template-columns:minmax(0,1fr) auto;background:var(--bg-2)">
                    <div>
                      <div class="t"><span class="role-chip" style="margin-right:6px">${esc(tpl.esporte)}</span><b>${esc(tpl.nome)}</b></div>
                      <div class="m">${esc(tpl.foco || tpl.descricao || `${(tpl.itens || []).length} atividades`)}</div>
                    </div>
                    <button type="button" class="btn ghost small" data-action="apply-sport-template" data-id="${esc(tpl.id)}" data-student-id="${esc(st.id)}" ${sportPlanOn ? '' : 'disabled'}>+ Aplicar</button>
                  </div>
                `).join('')}
              </div>
            </div>` : ''}
        </div>
      </div>`;

      const allowPhys = canManagePhysicalStudentWorkouts();
      const allowSport = canManageSportStudentWorkouts();
      const allowNutri = canPrescribeStudentNutrition();

      const treinosPane = (allowPhys && allowSport) ? `
      <div class="top-tabs" role="tablist" aria-label="Abas de Treino do Aluno">
        <button type="button" class="top-tab ${activeStTab === 'resumo' ? 'active' : ''}" data-action="set-student-training-tab" data-id="resumo">Resumo</button>
        <button type="button" class="top-tab ${activeStTab === 'fisico' ? 'active' : ''}" data-action="set-student-training-tab" data-id="fisico">${ICON.dumbbellInline}<span>Físicos</span></button>
        <button type="button" class="top-tab ${activeStTab === 'esportivo' ? 'active' : ''}" data-action="set-student-training-tab" data-id="esportivo">${ICON.trophy}<span>Esportivos</span></button>
      </div>
      ${activeStTab === 'resumo' ? resumoGeralView : activeStTab === 'fisico' ? treinosFisicosView : treinosEsportivosView}`
        : (allowPhys ? treinosFisicosView : treinosEsportivosView);

      // --- Painel: PERMISSÕES ---
      const stPerms = getStudentPermissions(st);
      const stWaterCustom = st.water_goal_custom != null ? Number(st.water_goal_custom) : (st.notifications?.waterGoalCustom ? Number(st.notifications.waterGoalCustom) : '');
      const stMealPlan = (st.meal_plan && Object.keys(st.meal_plan).length) ? st.meal_plan : (st.notifications?.mealPlan || {});

      const permItems = [
        ...(allowNutri ? [
          {
            key: 'canEditWaterGoal',
            title: 'Alterar meta diária de Água',
            desc: 'Permite que o aluno edite sua meta de água em Configurações → Nutrição.',
          },
          {
            key: 'canEditMealPlan',
            title: 'Registrar / editar Plano Alimentar',
            desc: 'Permite que o aluno altere o plano alimentar, meta de calorias e meta de proteína em Configurações → Nutrição.',
          },
          {
            key: 'canLogMeals',
            title: 'Registrar refeições do dia',
            desc: 'Permite que o aluno adicione alimentos e calorias na aba Nutrição.',
          },
        ] : []),
        ...((allowPhys || allowSport) ? [
          {
            key: 'canEditTrainingDays',
            title: 'Alterar Dias de Treino na semana',
            desc: 'Permite que o aluno escolha seus dias de treino e descanso em Configurações → Treinos.',
          },
        ] : []),
        {
          key: 'canAddMeasures',
          title: 'Registrar novas Medidas corporais',
          desc: 'Permite que o aluno lance novas avaliações de peso e medidas na aba Medidas.',
        },
        {
          key: 'canEditProfileData',
          title: 'Editar dados pessoais',
          desc: 'Permite que o aluno altere informações do próprio perfil.',
        },
      ];

      const permissoesPane = `
      <div class="card">
        <h2>${ICON.shield} Permissões de ${esc(stName)}</h2>
        <p class="sub">Defina o que este aluno pode editar ou fazer dentro do aplicativo. Alterações bloqueadas ficam em modo somente leitura para o aluno.</p>
        <form class="form" data-form="trainer-save-student-permissions">
          <input type="hidden" name="student_id" value="${esc(st.id)}" />
          <div style="display:grid;gap:10px">
            ${permItems.map(it => `
              <div class="reminder-card" style="padding:12px 14px">
                <div class="reminder-head" style="margin:0">
                  <div style="min-width:0">
                    <div style="font-weight:600;font-size:.92rem">${esc(it.title)}</div>
                    <p class="note" style="margin:2px 0 0">${esc(it.desc)}</p>
                  </div>
                  <label class="switch" title="${esc(it.title)}">
                    <input type="checkbox" name="${esc(it.key)}" ${stPerms[it.key] ? 'checked' : ''} />
                    <span class="switch-track"></span>
                  </label>
                </div>
              </div>
            `).join('')}
          </div>
          <div style="margin-top:4px">
            <button type="submit" class="btn primary">${ICON.check}<span>Salvar permissões do aluno</span></button>
          </div>
        </form>
      </div>`;

      const studentNutritionCard = `
      <div class="card">
        <h2>${ICON.dropInline} Prescrição de Água & Dieta para ${esc(stName)}</h2>
        <p class="sub">Defina diretamente a meta de água, metas nutricionais e o plano alimentar deste aluno. Ele visualizará em <b>Configurações → Nutrição</b> e na aba <b>Nutrição</b>.</p>
        <form class="form" data-form="trainer-save-student-nutrition">
          <input type="hidden" name="student_id" value="${esc(st.id)}" />
          <div class="row-2">
            <label class="field">
              <span>Meta diária de Água (ml) — opcional</span>
              <input name="water_goal_custom" type="number" min="500" max="15000" step="50" value="${esc(stWaterCustom)}" placeholder="Vazio = cálculo automático (35 ml/kg)" />
            </label>
            <label class="field">
              <span>Meta de Calorias (kcal/dia) — opcional</span>
              <input name="kcal_meta" type="number" min="800" max="10000" step="10" value="${esc(stMealPlan.kcal_meta || '')}" placeholder="Vazio = cálculo automático" />
            </label>
          </div>
          <label class="field">
            <span>Meta de Proteína (g/dia) — opcional</span>
            <input name="proteina_meta" type="number" min="20" max="600" step="1" value="${esc(stMealPlan.proteina_meta || '')}" placeholder="Vazio = cálculo automático" />
          </label>
          <label class="field">
            <span>Plano Alimentar / Prescrição Nutricional</span>
            <textarea name="prescricao" rows="6" placeholder="Ex.:\nCafé da manhã: 3 ovos + 2 fatias de pão integral + 1 fruta\nAlmoço: 150g frango + 150g arroz + salada à vontade\nLanche: Iogurte natural + aveia\nJantar: 150g patinho + batata doce">${esc(stMealPlan.prescricao || '')}</textarea>
          </label>
          <div>
            <button type="submit" class="btn food">${ICON.check}<span>Salvar Dieta e Nutrição do aluno</span></button>
          </div>
        </form>
      </div>`;

      // Montagem dinâmica das abas conforme os cargos ativos (Personal, Técnico, Nutricionista ou combinados)
      const editorTabs = [
        { id: 'dados', label: 'Dados', icon: ICON.user, dot: missing.dadosMissing ? '<span class="pending-dot" title="Dados incompletos"></span>' : '', pane: dadosPane },
        { id: 'medidas', label: 'Medidas', icon: ICON.rulerInline, dot: missing.medidasMissing ? '<span class="pending-dot" title="Medidas em branco"></span>' : '', pane: medidasPane },
      ];
      if (allowPhys || allowSport) {
        editorTabs.push({
          id: 'treinos',
          label: allowSport && !allowPhys ? 'Treinos Esportivos' : 'Treinos',
          icon: allowSport && !allowPhys ? ICON.trophy : ICON.dumbbellInline,
          dot: missing.treinosMissing ? '<span class="pending-dot" title="Treinos em branco"></span>' : '',
          pane: treinosPane,
        });
      }
      if (allowNutri) {
        editorTabs.push({
          id: 'dieta',
          label: 'Dieta',
          icon: ICON.fireInline,
          dot: '',
          pane: studentNutritionCard,
        });
      }
      editorTabs.push({
        id: 'permissoes',
        label: 'Permissões',
        icon: ICON.check,
        dot: '',
        pane: permissoesPane,
      });

      activeStudentEditorSections = editorTabs.map(t => t.id);
      const safeSec = activeStudentEditorSections.includes(activeSection) ? activeSection : 'dados';
      const safeIdx = Math.max(0, activeStudentEditorSections.indexOf(safeSec));
      const tabCount = editorTabs.length;
      const panePct = 100 / tabCount;

      return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <button type="button" class="btn ghost small" data-action="close-student-editor">← Voltar para Início</button>
        <div class="note" style="margin:0">Editando: <b style="color:var(--text)">${esc(stName)}</b></div>
      </div>

      <div class="top-tabs admin-top-tabs" id="student-editor-top-tabs" role="tablist" aria-label="Seções do Aluno" style="grid-template-columns:repeat(${tabCount},minmax(0,1fr))">
        ${editorTabs.map(t => `
          <button type="button" class="top-tab ${safeSec === t.id ? 'active' : ''}" data-action="set-student-section" data-id="${t.id}">
            ${t.icon}<span>${t.label}</span>${t.dot}
          </button>
        `).join('')}
      </div>

      <div class="swipe-viewport" data-swipe-group="student-editor" data-swipe-count="${tabCount}" data-swipe-index="${safeIdx}">
        <div class="swipe-track" id="student-editor-swipe-track" style="width:${tabCount * 100}%;transform:translate3d(-${safeIdx * panePct}%,0,0)">
          ${editorTabs.map(t => `<div class="swipe-pane" style="width:${panePct}%">${t.pane}</div>`).join('')}
        </div>
      </div>`;
    }
  }

  // Visão principal de Meus Alunos: Turmas apenas para Técnico (coach) ou Admin
  const myClasses = trainerClasses.filter(c =>
    isRealAdmin() ? true : String(c.trainer_id) === String(currentUserId)
  );
  const editingCls = editingClassId ? myClasses.find(c => String(c.id) === String(editingClassId)) : null;
  const sortedSports = sortSports(sportsList);

  const newClassFormCard = showNewClassForm ? `
  <div class="card">
    <div class="card-head" style="margin-bottom:6px">
      <div>
        <h2>${ICON.users} ${editingCls ? 'Editar Turma' : 'Criar Turma'}</h2>
        <p class="sub" style="margin-bottom:0">Agrupe seus alunos registrados em uma turma para treinos coletivos (ex.: Basquete, Futsal, Corrida).</p>
      </div>
      <button type="button" class="btn ghost small" data-action="toggle-new-class-form">Fechar</button>
    </div>
    <form class="form" data-form="trainer-save-class">
      <input type="hidden" name="class_id" value="${esc(editingCls?.id || '')}" />
      <div class="row-2">
        <label class="field">
          <span>Nome da turma *</span>
          <input name="nome" type="text" required value="${esc(editingCls?.nome || '')}" placeholder="Ex.: Futsal Sub-17" />
        </label>
        <label class="field">
          <span>Esporte / Modalidade</span>
          <select name="esporte">
            <option value="">— Selecione o esporte (opcional) —</option>
            ${sortedSports.map(sp => `<option value="${esc(sp.nome)}" ${editingCls?.esporte === sp.nome ? 'selected' : ''}>${esc(sp.nome)}</option>`).join('')}
          </select>
        </label>
      </div>
      <label class="field">
        <span>Descrição / Horário (opcional)</span>
        <input name="descricao" type="text" value="${esc(editingCls?.descricao || '')}" placeholder="Ex.: Segundas e Quartas às 19h" />
      </label>
      <div class="field">
        <span>Selecione os alunos da turma (${myStudents.length} disponíveis):</span>
        ${myStudents.length ? `
          <div class="student-check-grid">
            ${myStudents.map(st => {
              const checked = (editingCls?.member_ids || []).includes(String(st.id));
              return `
              <label class="student-check-item">
                <input type="checkbox" name="members" value="${esc(st.id)}" ${checked ? 'checked' : ''} />
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(st.nome || 'Aluno')}</div>
                  <div class="m" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(st.email || '')}</div>
                </div>
              </label>`;
            }).join('')}
          </div>` : '<p class="empty" style="padding:8px 0">Convide alunos primeiro para poder adicioná-los a uma turma.</p>'}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="submit" class="btn primary">${ICON.check}<span>${editingCls ? 'Salvar alterações da turma' : 'Criar Turma'}</span></button>
        <button type="button" class="btn ghost" data-action="toggle-new-class-form">Cancelar</button>
      </div>
    </form>
  </div>` : '';

  const classesListCard = myClasses.length ? `
  <div class="card">
    <h2>${ICON.trophy} Minhas Turmas (${myClasses.length})</h2>
    <p class="sub">Toque em <b>Editar</b> para abrir a turma, visualizar alunos e gerenciar treinos por quantidade.</p>
    <div style="display:grid;gap:10px;margin-top:8px">
      ${myClasses.map(cls => {
        const totalMembers = (cls.member_ids || []).length;
        return `
        <div class="class-summary-row">
          <div style="min-width:0">
            <div class="plan-name" style="font-size:1.05rem">${esc(cls.nome)}</div>
            <div class="class-summary-meta">
              ${cls.esporte ? `<span class="role-chip coach">${esc(cls.esporte)}</span>` : '<span>Modalidade não definida</span>'}
              <span>·</span>
              <span>${totalMembers} ${totalMembers === 1 ? 'aluno' : 'alunos'}</span>
            </div>
          </div>
          <button type="button" class="btn primary small" data-action="open-class-workouts" data-id="${esc(cls.id)}">Editar</button>
        </div>`;
      }).join('')}
    </div>
  </div>` : '';

  const allowClasses = canManageClasses();
  const managedAreas = [
    'Dados',
    'Medidas',
    ...(canManageStudentWorkouts() ? ['Treinos'] : []),
    ...(canPrescribeStudentNutrition() ? ['Dieta'] : []),
    'Permissões',
  ].join(', ');
  return `
  ${allowClasses ? newClassFormCard : ''}
  ${allowClasses ? classesListCard : ''}

  <div class="card">
    <div class="card-head">
      <div>
        <h2>${ICON.users} Meus Alunos (${myStudents.length})</h2>
        <p class="sub">Clique em <b>Editar</b> para gerenciar ${managedAreas} de cada aluno.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${allowClasses ? `<button type="button" class="btn body small" data-action="toggle-new-class-form">${ICON.users}<span>${showNewClassForm ? 'Fechar turma' : 'Criar Turma'}</span></button>` : ''}
        <button type="button" class="btn ghost small" data-action="refresh-admin-data">${ICON.refresh}<span>Atualizar</span></button>
      </div>
    </div>

    ${myStudents.length ? `
      <div style="display:grid;gap:12px;margin-top:8px">
        ${myStudents.map(st => {
          const stWorkouts = studentWorkoutsMap[String(st.id)] || [];
          const stMeasures = studentMeasuresMap[String(st.id)] || [];
          const stSportWorkouts = studentSportWorkoutsMap[String(st.id)] || [];
          const stSport = st.esporte || st.notifications?.esporte || '';
          const missing = getStudentMissingInfo(st, stMeasures, stWorkouts, stSportWorkouts);
          const pesoTxt = st.peso != null && st.peso !== '' ? `${st.peso} kg` : 'Peso —';
          const altTxt = st.altura_m != null && st.altura_m !== '' ? `${st.altura_m} m` : 'Altura —';
          return `
          <div class="item" style="grid-template-columns:minmax(0,1fr) auto;background:var(--bg-2);padding:14px 16px">
            <div>
              <div class="plan-name" style="font-size:1.05rem">${esc(st.nome || 'Aluno')} <span class="role-chip user">Aluno</span>${stSport ? ` <span class="role-chip">${esc(stSport)}</span>` : ''}</div>
              <div class="plan-focus">${esc(st.email || '')} · ${pesoTxt} · ${altTxt} · ${stWorkouts.length} ${stWorkouts.length === 1 ? 'treino' : 'treinos'} · <b class="c-lime">${fmt(st.pontuacao || 0)} pts</b></div>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              ${missing.anyMissing ? '<span class="pending-dot" title="Existem dados, medidas ou treinos em branco"></span>' : ''}
              <button type="button" class="btn primary small" data-action="open-student-editor" data-id="${esc(st.id)}">Editar</button>
            </div>
          </div>`;
        }).join('')}
      </div>` : '<p class="empty">Nenhum aluno vinculado ainda. Envie um link de convite na aba Início para convidar seu primeiro aluno.</p>'}
  </div>`;
}

/* ---------- Tela: Início (Top Tabs Profissionais prioritárias + Pessoal) ---------- */
function renderInicio() {
  const k = dkey(), sc = score(k), st = streak();
  const total = totalPoints(), level = Math.floor(total / 500) + 1, inLevel = total % 500;
  const now = new Date();

  const goals = [
    { id: 'treino', icon: ICON.dumbbell, cls: 'lime', color: 'var(--lime)', title: 'Treino',
      targetLabel: 'Abrir Treinos →',
      desc: trained(k) ? `Concluído · ${peek(k).sessions.map(s => esc(s.nome)).join(', ')}` : sc.rest ? 'Dia de descanso — pontos garantidos' : 'Toque para abrir seus treinos e registrar séries',
      pct: sc.tr, pts: sc.treino, max: POINTS.treino },
    { id: 'agua', icon: ICON.drop, cls: 'water', color: 'var(--water)', title: 'Água (Dia + Treino)',
      targetLabel: 'Abrir Hidratação →',
      desc: `${fmt(waterOf(k))} de ${fmt(waterGoal(k))} ml`, pct: sc.w, pts: sc.agua, max: POINTS.agua },
    { id: 'alimentacao', icon: ICON.fire, cls: 'food', color: 'var(--food)', title: 'Alimentação',
      targetLabel: 'Abrir Alimentação →',
      desc: kcalIn(k) ? `${fmt(kcalIn(k))} de ${fmt(kcalGoal())} kcal${sc.ratio > 1.1 ? ' · acima da meta' : ''}` : 'Nenhuma refeição registrada',
      pct: sc.f, pts: sc.alim, max: POINTS.alim },
  ];

  let week = '';
  for (let i = 6; i >= 0; i--) {
    const d = addDays(now, -i), kk = dkey(d), has = !!S.log[kk];
    const t = has ? score(kk).total : 0;
    week += `<div class="week-col"><b>${has ? t : ''}</b>
      <div class="week-bar ${has && t ? 'has' : ''} ${i === 0 ? 'today' : ''}" style="height:${Math.max(4, t)}%"></div>
      <span>${DAYS_SHORT[d.getDay()]}</span></div>`;
  }

  const start = addDays(now, -now.getDay() - 28);
  const firstUse = Object.keys(S.log).sort()[0] || k;
  let heat = DAYS_SHORT.map(d => `<div class="heat-h">${d[0]}</div>`).join('');
  for (let i = 0; i < 35; i++) {
    const d = addDays(start, i), kk = dkey(d);
    const future = d > now && kk !== k;
    let cls = future ? 'future' : trained(kk) ? 'done' : !isTrainingDay(d) ? 'rest' : kk === k || kk < firstUse ? '' : 'miss';
    heat += `<div class="heat-d ${cls} ${kk === k ? 'today' : ''}" title="${d.toLocaleDateString('pt-BR')}">${d.getDate()}</div>`;
  }

  const studentDueDays = getDaysUntilDue(S.profile.planDueDate);
  const studentBillingAlert = (isPureStudent() && studentDueDays !== null && studentDueDays <= 1) ? `
  <div class="billing-alert-card ${studentDueDays <= 0 ? 'urgent' : ''}">
    <div>
      <div style="font-weight:700;font-size:.94rem">${ICON.wallet} ${studentDueDays < 0 ? 'Mensalidade vencida' : studentDueDays === 0 ? 'Sua mensalidade vence hoje' : 'Sua mensalidade vence amanhã'}</div>
      <div class="m" style="margin-top:2px">Vencimento: <b>${formatDateBR(S.profile.planDueDate)}</b>${S.profile.planAmount ? ` · ${formatCurrencyBR(S.profile.planAmount)}` : ''}</div>
    </div>
    <button type="button" class="btn primary small" data-action="open-settings-section" data-id="financeiro">Ver PIX / Pagar →</button>
  </div>` : '';

  const pessoalPane = `
  ${studentBillingAlert}
  ${setupBanner()}
  <div class="card hero">
    <div class="ring-wrap">${ring(sc.total / 100, 190, 16, 'var(--lime)')}
      <div class="ring-center"><div class="big">${sc.total}%</div><div class="lbl">meta do dia</div></div>
    </div>
    <div class="goals">
      ${goals.map(g => `<button type="button" class="goal goal-btn" data-action="go-goal-target" data-id="${g.id}" aria-label="${esc(g.title)} — ${esc(g.targetLabel)}">
        <div class="goal-icon bg-${g.cls} c-${g.cls}">${g.icon}</div>
        <div>
          <div class="goal-title">${g.title}</div>
          <div class="goal-desc">${g.desc}</div>
          ${bar(g.pct, g.color)}
          <div class="goal-cta">${g.targetLabel}</div>
        </div>
        <div class="goal-pts">${g.pts}<small>de ${g.max} pts</small></div>
      </button>`).join('')}
    </div>
  </div>
  <div class="grid-2">
    <div class="card">
      <h2>Pontuação acumulada</h2>
      <div class="grid-3">${stat('Nível', level)}${stat('Pontos', fmt(total))}${stat('Sequência', st, st === 1 ? 'dia' : 'dias')}</div>
      <div class="level-bar"><i style="width:${(inLevel / 500) * 100}%"></i></div>
      <p class="note" style="margin:0">${500 - inLevel} pontos para o nível ${level + 1}</p>
    </div>
    <div class="card">
      <h2>Últimos 7 dias</h2>
      <div class="week">${week}</div>
    </div>
  </div>
  <div class="card">
    <div class="streak">
      <div class="flame ${st ? 'on' : ''}">${ICON.fire}</div>
      <div><div class="num">${st} ${st === 1 ? 'dia' : 'dias'}</div>
        <div class="txt">de treino seguidos sem falta · recorde: ${Math.max(S.bestStreak || 0, st)}</div></div>
    </div>
    <div class="heat">${heat}</div>
    <div class="legend"><span><i style="background:var(--lime)"></i>Treinou</span><span><i style="background:hsl(356 80% 64% / .3)"></i>Faltou</span><span><i style="box-shadow:inset 0 0 0 1px var(--line)"></i>Descanso</span></div>
  </div>`;

  const effRoles = getEffectiveRoles();
  const isPersonal = effRoles.includes('trainer');
  const isCoach = effRoles.includes('coach');
  const isNutri = effRoles.includes('nutritionist');

  // Aluno e User (Particular) veem diretamente o painel Pessoal
  if (!isPersonal && !isCoach && !isNutri) {
    activeInicioProTabs = [];
    return pessoalPane;
  }

  // Se um aluno ou turma estiver aberto para visualização/edição, renderiza diretamente em Início
  if (editingClassWorkoutsId || editingStudentId) {
    return renderAlunos();
  }

  const myStudents = allProfilesList.filter(u =>
    isRealAdmin()
      ? getUserRoles(u).includes('user')
      : (getUserRoles(u).includes('user') && String(u.trainer_id) === String(currentUserId))
  );

  const dueSoonStudents = myStudents.filter(s => {
    const d = getDaysUntilDue(s.plan_due_date || s.notifications?.planDueDate);
    return d !== null && d <= 1;
  });
  const proBillingAlert = dueSoonStudents.length ? `
  <div class="billing-alert-card ${dueSoonStudents.some(s => (getDaysUntilDue(s.plan_due_date || s.notifications?.planDueDate) ?? 9) <= 0) ? 'urgent' : ''}">
    <div>
      <div style="font-weight:700;font-size:.94rem">${ICON.wallet} ${dueSoonStudents.length} ${dueSoonStudents.length === 1 ? 'aluno com vencimento próximo ou hoje' : 'alunos com vencimento próximo ou hoje'}</div>
      <div class="m" style="margin-top:2px">${dueSoonStudents.slice(0, 3).map(s => esc(s.nome || 'Aluno')).join(', ')}${dueSoonStudents.length > 3 ? ` +${dueSoonStudents.length - 3}` : ''}</div>
    </div>
    <button type="button" class="btn primary small" data-action="open-settings-section" data-id="financeiro">Ver Cobranças →</button>
  </div>` : '';

  const inviteBtnHtml = `<button type="button" class="btn body small" data-action="open-invite-modal">${ICON.link}<span>Convidar Aluno</span></button>`;
  const refreshBtnHtml = `<button type="button" class="btn ghost small" data-action="refresh-admin-data">${ICON.refresh}<span>Atualizar</span></button>`;

  const proTabs = [];

  // 1. Personal -> Consultoria
  if (isPersonal) {
    const myPhysProtos = workoutProtocols.filter(p => isMyProtocol(p) && (p.tipo || 'fisico') !== 'esportivo');
    const withPhys = myStudents.filter(s => (studentWorkoutsMap[String(s.id)] || []).length > 0);

    const consultoriaPane = `
    ${proBillingAlert}
    <div class="card">
      <div class="card-head">
        <h2>${ICON.users} Visão Geral da Consultoria</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${inviteBtnHtml}
          <button type="button" class="btn ghost small" data-action="go-nav-shortcut" data-id="protocolos">Protocolos →</button>
          ${refreshBtnHtml}
        </div>
      </div>
      <div class="grid-3">
        ${stat('Alunos ativos', myStudents.length)}
        ${stat('Com ficha física', withPhys.length, `de ${myStudents.length}`)}
        ${stat('Protocolos físicos', myPhysProtos.length)}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h2>${ICON.users} Meus Alunos (${myStudents.length})</h2>
      </div>
      ${myStudents.length ? `
        <div style="display:grid;gap:10px">
          ${myStudents.map(s => {
            const stWorkouts = studentWorkoutsMap[String(s.id)] || [];
            const stMeasures = studentMeasuresMap[String(s.id)] || [];
            const stSportWorkouts = studentSportWorkoutsMap[String(s.id)] || [];
            const stSport = s.esporte || s.notifications?.esporte || '';
            const missing = getStudentMissingInfo(s, stMeasures, stWorkouts, stSportWorkouts);
            const pesoTxt = s.peso != null && s.peso !== '' ? `${s.peso} kg` : 'Peso —';
            const altTxt = s.altura_m != null && s.altura_m !== '' ? `${s.altura_m} m` : 'Altura —';
            const tags = [
              stWorkouts.length === 0 ? 'Sem treino físico' : `${stWorkouts.length} ${stWorkouts.length === 1 ? 'treino' : 'treinos'}`,
              stMeasures.length === 0 ? 'Sem medidas' : '',
            ].filter(Boolean).join(' · ');
            return `
            <div class="item" style="grid-template-columns:minmax(0,1fr) auto;background:var(--bg-2);padding:12px 14px">
              <div>
                <div class="t"><b>${esc(s.nome || 'Aluno')}</b>${stSport ? ` <span class="role-chip" style="margin-left:6px">${esc(stSport)}</span>` : ''}</div>
                <div class="m">${esc(tags)} · ${pesoTxt} · ${altTxt} · <b class="c-lime">${fmt(s.pontuacao || 0)} pts</b></div>
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                ${missing.anyMissing ? '<span class="pending-dot" title="Existem dados, medidas ou treinos em branco"></span>' : ''}
                <button type="button" class="btn primary small" data-action="open-student-from-home" data-id="${esc(s.id)}" data-section="dados">Abrir →</button>
              </div>
            </div>`;
          }).join('')}
        </div>` : '<p class="empty">Nenhum aluno vinculado ainda. Clique em "Convidar Aluno" para enviar seu primeiro convite.</p>'}
    </div>`;

    proTabs.push({ id: 'consultoria', label: 'Consultoria', icon: ICON.users, pane: consultoriaPane });
  }

  // 2. Técnico -> Treinos
  if (isCoach) {
    const myClasses = trainerClasses.filter(c =>
      isRealAdmin() ? true : String(c.trainer_id) === String(currentUserId)
    );
    const editingCls = editingClassId ? myClasses.find(c => String(c.id) === String(editingClassId)) : null;
    const sortedSports = sortSports(sportsList);
    const mySportProtos = workoutProtocols.filter(p => isMyProtocol(p) && p.tipo === 'esportivo');

    const newClassFormCard = showNewClassForm ? `
    <div class="card">
      <div class="card-head" style="margin-bottom:6px">
        <h2>${ICON.users} ${editingCls ? 'Editar Turma' : 'Criar Turma'}</h2>
        <button type="button" class="btn ghost small" data-action="toggle-new-class-form">Fechar</button>
      </div>
      <form class="form" data-form="trainer-save-class">
        <input type="hidden" name="class_id" value="${esc(editingCls?.id || '')}" />
        <div class="row-2">
          <label class="field">
            <span>Nome da turma *</span>
            <input name="nome" type="text" required value="${esc(editingCls?.nome || '')}" placeholder="Ex.: Futsal Sub-17" />
          </label>
          <label class="field">
            <span>Esporte / Modalidade</span>
            <select name="esporte">
              <option value="">— Selecione o esporte (opcional) —</option>
              ${sortedSports.map(sp => `<option value="${esc(sp.nome)}" ${editingCls?.esporte === sp.nome ? 'selected' : ''}>${esc(sp.nome)}</option>`).join('')}
            </select>
          </label>
        </div>
        <label class="field">
          <span>Descrição / Horário (opcional)</span>
          <input name="descricao" type="text" value="${esc(editingCls?.descricao || '')}" placeholder="Ex.: Segundas e Quartas às 19h" />
        </label>
        <div class="field">
          <span>Selecione os alunos da turma (${myStudents.length} disponíveis):</span>
          ${myStudents.length ? `
            <div class="student-check-grid">
              ${myStudents.map(st => {
                const checked = (editingCls?.member_ids || []).includes(String(st.id));
                return `
                <label class="student-check-item">
                  <input type="checkbox" name="members" value="${esc(st.id)}" ${checked ? 'checked' : ''} />
                  <div style="min-width:0">
                    <div style="font-weight:600;font-size:.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(st.nome || 'Aluno')}</div>
                    <div class="m" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(st.email || '')}</div>
                  </div>
                </label>`;
              }).join('')}
            </div>` : '<p class="empty" style="padding:8px 0">Convide atletas primeiro para poder adicioná-los a uma turma.</p>'}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn primary">${ICON.check}<span>${editingCls ? 'Salvar alterações da turma' : 'Criar Turma'}</span></button>
          <button type="button" class="btn ghost" data-action="toggle-new-class-form">Cancelar</button>
        </div>
      </form>
    </div>` : '';

    const tecnicoPane = `
    ${proBillingAlert}
    ${newClassFormCard}
    <div class="card">
      <div class="card-head">
        <h2>${ICON.trophy} Gestão Esportiva & Turmas</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${inviteBtnHtml}
          <button type="button" class="btn primary small" data-action="toggle-new-class-form">${ICON.users}<span>${showNewClassForm ? 'Fechar turma' : 'Criar Turma'}</span></button>
          <button type="button" class="btn ghost small" data-action="go-nav-shortcut" data-id="protocolos">Protocolos →</button>
          ${refreshBtnHtml}
        </div>
      </div>
      <div class="grid-3">
        ${stat('Atletas', myStudents.length)}
        ${stat('Turmas ativas', myClasses.length)}
        ${stat('Protocolos esportivos', mySportProtos.length)}
      </div>
    </div>

    <div class="card">
      <h2>${ICON.users} Minhas Turmas (${myClasses.length})</h2>
      ${myClasses.length ? `
        <div style="display:grid;gap:10px">
          ${myClasses.map(cls => {
            const totalMembers = (cls.member_ids || []).length;
            return `
            <div class="item" style="grid-template-columns:minmax(0,1fr) auto;background:var(--bg-2);padding:12px 14px">
              <div>
                <div class="t"><b>${esc(cls.nome)}</b> ${cls.esporte ? `<span class="role-chip coach" style="margin-left:6px">${esc(cls.esporte)}</span>` : ''}</div>
                <div class="m">${totalMembers} ${totalMembers === 1 ? 'atleta' : 'atletas'}${cls.descricao ? ` · ${esc(cls.descricao)}` : ''}</div>
              </div>
              <button type="button" class="btn primary small" data-action="open-class-from-home" data-id="${esc(cls.id)}">Abrir →</button>
            </div>`;
          }).join('')}
        </div>` : '<p class="empty">Nenhuma turma criada ainda.</p>'}
    </div>

    <div class="card">
      <h2>${ICON.trophy} Meus Atletas (${myStudents.length})</h2>
      ${myStudents.length ? `
        <div style="display:grid;gap:10px">
          ${myStudents.map(s => {
            const spList = studentSportWorkoutsMap[String(s.id)] || [];
            const stSport = s.esporte || s.notifications?.esporte || '';
            return `
            <div class="item" style="grid-template-columns:minmax(0,1fr) auto;background:var(--bg-2);padding:12px 14px">
              <div>
                <div class="t"><b>${esc(s.nome || 'Atleta')}</b>${stSport ? ` <span class="role-chip coach" style="margin-left:6px">${esc(stSport)}</span>` : ''}</div>
                <div class="m">${spList.length ? `${spList.length} ${spList.length === 1 ? 'treino esportivo' : 'treinos esportivos'}` : 'Sem treino esportivo'} · <b class="c-lime">${fmt(s.pontuacao || 0)} pts</b></div>
              </div>
              <button type="button" class="btn primary small" data-action="open-student-from-home" data-id="${esc(s.id)}" data-section="dados">Abrir →</button>
            </div>`;
          }).join('')}
        </div>` : '<p class="empty">Nenhum atleta vinculado ainda. Clique em "Convidar Aluno" para enviar seu primeiro convite.</p>'}
    </div>`;

    proTabs.push({ id: 'treinos', label: 'Treinos', icon: ICON.trophy, pane: tecnicoPane });
  }

  // 3. Nutricionista -> Dietas
  if (isNutri) {
    const hasDiet = s => {
      const mp = (s.meal_plan && Object.keys(s.meal_plan).length) ? s.meal_plan : (s.notifications?.mealPlan || {});
      return Boolean((mp.prescricao && String(mp.prescricao).trim()) || (Array.isArray(mp.refeicoes) && mp.refeicoes.length));
    };
    const withDiet = myStudents.filter(hasDiet);
    const withWaterGoal = myStudents.filter(s => Number(s.water_goal_custom || s.notifications?.waterGoalCustom) > 0);

    const dietasPane = `
    ${proBillingAlert}
    <div class="card">
      <div class="card-head">
        <h2>${ICON.fireInline} Acompanhamento Nutricional</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${inviteBtnHtml}
          ${refreshBtnHtml}
        </div>
      </div>
      <div class="grid-3">
        ${stat('Clientes', myStudents.length)}
        ${stat('Com dieta ativa', withDiet.length, `de ${myStudents.length}`)}
        ${stat('Meta de água custom', withWaterGoal.length)}
      </div>
    </div>

    <div class="card">
      <h2>${ICON.dropInline} Meus Clientes (${myStudents.length})</h2>
      ${myStudents.length ? `
        <div style="display:grid;gap:10px">
          ${myStudents.map(s => {
            const activeDiet = hasDiet(s);
            return `
            <div class="item" style="grid-template-columns:minmax(0,1fr) auto;background:var(--bg-2);padding:12px 14px">
              <div>
                <div class="t"><b>${esc(s.nome || 'Cliente')}</b></div>
                <div class="m">${s.peso ? `${s.peso} kg` : 'Peso não informado'} · ${activeDiet ? 'Dieta ativa' : 'Sem dieta prescrita'}</div>
              </div>
              <button type="button" class="btn primary small" data-action="open-student-from-home" data-id="${esc(s.id)}" data-section="dados">Abrir →</button>
            </div>`;
          }).join('')}
        </div>` : '<p class="empty">Nenhum cliente vinculado ainda. Clique em "Convidar Aluno" para enviar seu primeiro convite.</p>'}
    </div>`;

    proTabs.push({ id: 'dietas', label: 'Dietas', icon: ICON.fireInline, pane: dietasPane });
  }

  // 4. Sempre por último: Pessoal
  proTabs.push({ id: 'pessoal', label: 'Pessoal', icon: ICON.user, pane: pessoalPane });

  activeInicioProTabs = proTabs.map(t => t.id);
  const activeTab = activeInicioProTabs.includes(inicioProTab) ? inicioProTab : activeInicioProTabs[0];
  inicioProTab = activeTab;
  const activeIdx = Math.max(0, activeInicioProTabs.indexOf(activeTab));
  const count = proTabs.length;
  const panePct = 100 / count;

  return `
  <div class="top-tabs" id="inicio-pro-top-tabs" role="tablist" aria-label="Abas de Início" style="grid-template-columns:repeat(${count},minmax(0,1fr))">
    ${proTabs.map(t => `
      <button type="button" class="top-tab ${activeTab === t.id ? 'active' : ''}" data-action="set-inicio-pro-tab" data-id="${t.id}">
        ${t.icon}<span>${t.label}</span>
      </button>
    `).join('')}
  </div>
  <div class="swipe-viewport" data-swipe-group="inicio-pro" data-swipe-count="${count}" data-swipe-index="${activeIdx}">
    <div class="swipe-track" id="inicio-pro-swipe-track" style="width:${count * 100}%;transform:translate3d(-${activeIdx * panePct}%,0,0)">
      ${proTabs.map(t => `<div class="swipe-pane" style="width:${panePct}%">${t.pane}</div>`).join('')}
    </div>
  </div>`;
}

/* ---------- Tela: Treinos (Cronômetro ao vivo + Foto de Início e Foto de Encerramento) ---------- */
function startWorkoutExecution(workoutId) {
  const w = S.workouts.find(x => String(x.id) === String(workoutId));
  if (!w) return;
  const sets = {};
  (w.exercicios || []).forEach((ex, exIdx) => {
    const count = Math.max(1, Number(ex.series) || 1);
    sets[exIdx] = Array.from({ length: count }, () => ({
      reps: '',
      carga: '',
      done: false,
    }));
  });
  activeExecution = {
    kind: 'workout',
    workoutId: w.id,
    classId: null,
    presentCount: '',
    nome: w.nome,
    foco: w.foco || '',
    tipo: 'musculacao',
    phase: 'pre-start',
    startedAt: null,
    startPhotoUrl: '',
    endPhotoUrl: '',
    exercicios: w.exercicios || [],
    sets,
    items: [],
  };
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function startClassWorkoutExecution(classId, classWorkoutId) {
  const list = getClassTabs(classId);
  const cw = list.find(x => String(x.id) === String(classWorkoutId));
  if (!cw) return toast('Treino da turma não encontrado.');
  const cls = (S.myClasses || []).find(c => String(c.id) === String(classId))
    || trainerClasses.find(c => String(c.id) === String(classId));
  const label = formatGroupSizeLabel(cw.nome || cw.group_size);
  activeExecution = {
    kind: 'class',
    workoutId: cw.id,
    classId: String(classId),
    presentCount: label,
    nome: `${cls ? `${cls.nome} · ` : ''}${label}`,
    foco: cw.foco || (cls?.esporte || 'Treino em Grupo'),
    descricao: cw.descricao || '',
    tipo: 'hiit',
    phase: 'pre-start',
    startedAt: null,
    startPhotoUrl: '',
    endPhotoUrl: '',
    exercicios: [],
    sets: {},
    items: (cw.itens || []).map(it => ({ ...it, done: false })),
  };
  if (route !== 'treinos') {
    route = 'treinos';
    location.hash = '#/app/treinos';
  }
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function startSportWorkoutExecution(sportWorkoutId) {
  const sw = (S.sportWorkouts || []).find(x => String(x.id) === String(sportWorkoutId));
  if (!sw) return;
  activeExecution = {
    kind: 'sport',
    workoutId: sw.id,
    classId: null,
    presentCount: '',
    nome: sw.nome,
    foco: sw.foco || sw.esporte || 'Treino Esportivo',
    descricao: sw.descricao || '',
    tipo: 'hiit',
    phase: 'pre-start',
    startedAt: null,
    startPhotoUrl: '',
    endPhotoUrl: '',
    exercicios: [],
    sets: {},
    items: (sw.itens || []).map(it => ({ ...it, done: false })),
  };
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderExecutionView() {
  if (!activeExecution) return '';
  const ex = activeExecution;

  // FASE 1: Pré-início — botão direto para iniciar o cronômetro do treino
  if (ex.phase !== 'running') {
    return `
    <div class="exec-screen" id="exec-screen">
      <div class="card-head">
        <div>
          <p class="eyebrow" style="color:var(--lime)">Preparação para começar o treino</p>
          <h2>${esc(ex.nome)}${ex.foco ? ` — ${esc(ex.foco)}` : ''}</h2>
        </div>
        <button type="button" class="btn ghost small" data-action="cancel-execution">← Voltar</button>
      </div>

      ${ex.descricao ? `<p class="sub" style="margin:0">${esc(ex.descricao)}</p>` : ''}

      <div class="card" style="background:var(--bg-2)">
        <h3 style="margin:0 0 6px;font-size:1rem">Pronto para começar?</h3>
        <p class="note" style="margin:0 0 14px">Ao tocar abaixo, o cronômetro do treino começará a contar segundo a segundo.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn primary" data-action="begin-workout-timer">
            ${ICON.clock}<span>Começar Treino Agora</span>
          </button>
        </div>
      </div>
    </div>`;
  }

  // FASE 2: Treino em andamento — cronômetro segundo a segundo
  const elapsedMs = ex.startedAt ? (Date.now() - ex.startedAt) : 0;
  const estMin = Math.max(15, Math.ceil(elapsedMs / 60000));
  const sweatMl = workoutSweatWaterMl(estMin, ACTIVITIES[ex.tipo]?.met || 5);
  const per15Min = Math.round(sweatMl / Math.max(1, estMin / 15));

  return `
  <div class="exec-screen" id="exec-screen">
    <div class="card-head">
      <div>
        <p class="eyebrow" style="color:var(--lime)">Treino em andamento</p>
        <h2>${esc(ex.nome)}${ex.foco ? ` — ${esc(ex.foco)}` : ''}</h2>
      </div>
      <button type="button" class="btn ghost small" data-action="cancel-execution">Cancelar</button>
    </div>

    <div class="exec-stopwatch-bar">
      <div>
        <div class="eyebrow" style="margin:0">Tempo de treino</div>
        <div class="exec-stopwatch" id="exec-stopwatch">${formatStopwatch(elapsedMs)}</div>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <span class="role-chip user">Iniciado</span>
      </div>
    </div>

    <div class="sweat-box">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div>
          <b class="c-water">${ICON.dropInline} Hidratação durante o treino</b>
          <p class="note" style="margin:2px 0 0">Beba cerca de <b>${fmt(per15Min)} ml a cada 15 min</b> durante o exercício.</p>
        </div>
        <button type="button" class="btn water small" data-action="add-workout-water" data-id="${per15Min}">+ Beber ${per15Min} ml no treino</button>
      </div>
    </div>

    <form class="form" id="exec-workout-form" data-form="exec-workout">
      <label class="field">
        <span>Modalidade</span>
        <select name="tipo" id="exec-tipo">
          ${Object.entries(ACTIVITIES).map(([id, a]) => `<option value="${id}" ${ex.tipo === id ? 'selected' : ''}>${a.nome}</option>`).join('')}
        </select>
      </label>

      ${ex.kind === 'workout' ? (ex.exercicios || []).map((item, exIdx) => {
        const exSets = ex.sets[exIdx] || [];
        return `
        <div class="exec-ex-card" data-ex-idx="${exIdx}">
          <div class="exec-ex-head">
            <div>
              <div class="exec-ex-title">${exIdx + 1}. ${esc(item.nome)}</div>
              ${item.observacoes ? `<div class="m" style="margin-top:3px;color:var(--muted)">Obs.: ${esc(item.observacoes)}</div>` : ''}
            </div>
            <div class="exec-ex-actions">
              <div class="exec-ex-meta">${exSets.length} ${exSets.length === 1 ? 'série' : 'séries'}${item.reps ? ` · Meta: ${esc(item.reps)}` : ''}</div>
              <button type="button" class="exec-ex-media-btn" data-action="open-exercise-media" data-ex-name="${esc(item.nome)}" data-ex-obs="${esc(item.observacoes || '')}" title="Ver execução do exercício">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
                <span>Ver execução</span>
              </button>
            </div>
          </div>
          <div class="sets-table-head">
            <span>Série</span>
            <span>Repetições</span>
            <span>Carga (kg)</span>
            <span>OK</span>
          </div>
          ${exSets.map((s, sIdx) => `
            <div class="set-row ${s.done ? 'done' : ''}" data-ex="${exIdx}" data-set="${sIdx}">
              <div class="set-badge">${sIdx + 1}ª</div>
              <input type="text" inputmode="numeric" name="reps-${exIdx}-${sIdx}" value="${esc(s.reps)}" placeholder="${esc(item.reps || 'Reps')}" aria-label="Repetições da ${sIdx + 1}ª série" />
              <input type="text" inputmode="decimal" name="carga-${exIdx}-${sIdx}" value="${esc(s.carga)}" placeholder="Carga (kg)" aria-label="Carga da ${sIdx + 1}ª série" />
              <button type="button" class="set-check" data-action="toggle-set-done" data-ex="${exIdx}" data-set="${sIdx}" title="Marcar série concluída">${ICON.check}</button>
            </div>
          `).join('')}
        </div>`;
      }).join('') : `
      <div class="card" style="background:var(--bg-2)">
        <h3 style="margin:0 0 8px;font-size:1rem">Atividades do Treino</h3>
        ${ex.items.length ? `
          <div style="display:grid;gap:8px">
            ${ex.items.map((it, idx) => `
              <div class="item" style="grid-template-columns:minmax(0,1fr) auto;background:var(--surface)">
                <div>
                  <div class="t">${idx + 1}. ${esc(it.nome)}</div>
                  <div class="m">${it.series} ${Number(it.series) === 1 ? 'bloco' : 'blocos'}${it.reps ? ` · Meta: ${esc(it.reps)}` : ''}</div>
                  ${it.observacoes ? `<div class="m" style="margin-top:3px;color:var(--muted)">Obs.: ${esc(it.observacoes)}</div>` : ''}
                </div>
                <div style="display:flex;align-items:center;gap:6px">
                  <button type="button" class="exec-ex-media-btn" data-action="open-exercise-media" data-ex-name="${esc(it.nome)}" data-ex-obs="${esc(it.observacoes || '')}" title="Ver demonstração">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
                    <span>Ver</span>
                  </button>
                  <button type="button" class="set-check ${it.done ? 'done' : ''}" style="${it.done ? 'background:var(--lime);color:var(--lime-ink)' : ''}" data-action="toggle-item-done" data-id="${idx}" title="Marcar concluído">${ICON.check}</button>
                </div>
              </div>
            `).join('')}
          </div>` : '<p class="empty" style="padding:8px 0">Execute o treino conforme orientação do treinador.</p>'}
      </div>`}

      <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap">
        <button type="submit" class="btn primary" id="finish-exec-btn">
          ${ICON.check}<span>Finalizar e fechar treino</span>
        </button>
      </div>
    </form>
  </div>`;
}

function renderTreinos() {
  if (activeExecution) {
    return renderExecutionView();
  }

  const k = dkey(), sessions = peek(k).sessions;
  const effRoles = getEffectiveRoles();
  const canManagePhys = canManageOwnPhysicalWorkouts(effRoles);
  const canManageSport = canManageOwnSportWorkouts(effRoles);
  const sportEnabled = Boolean(S.profile.sportPlanEnabled);
  const mySport = S.profile.esporte || '';
  const allMySportW = Array.isArray(S.sportWorkouts) ? S.sportWorkouts : [];
  const mySportWorkouts = (!canManageSport && mySport)
    ? allMySportW.filter(sw => !sw.esporte || sw.esporte.toLowerCase() === mySport.toLowerCase())
    : allMySportW;
  const mySportProtocols = canManageSport
    ? workoutProtocols.filter(p => p.tipo === 'esportivo' && isMyProtocol(p))
    : [];
  const showSportTabs = sportEnabled || canManageSport || allMySportW.length > 0;

  // Turmas das quais o usuário participa (ou todas do Técnico)
  const myClassesList = (S.myClasses && S.myClasses.length)
    ? S.myClasses
    : trainerClasses.filter(c => (c.member_ids || []).includes(String(currentUserId)));

  const classSectionCard = (() => {
    if (!myClassesList.length) return '';
    const activeCls = myClassesList.find(c => String(c.id) === String(studentSelectedClassId)) || myClassesList[0];
    const tabs = getClassTabs(activeCls.id);
    const activeTab = tabs.find(t => String(t.id) === String(studentSelectedClassWorkoutId)) || tabs[0] || null;
    if (activeTab && String(studentSelectedClassWorkoutId) !== String(activeTab.id)) {
      studentSelectedClassWorkoutId = String(activeTab.id);
    }

    return `
    <div class="card">
      <div class="card-head">
        <div>
          <h2>${ICON.users} Treino da Turma · ${esc(activeCls.nome)}${activeCls.esporte ? ` <span class="role-chip coach">${esc(activeCls.esporte)}</span>` : ''}</h2>
          <p class="sub">Selecione quantos alunos estão presentes agora para visualizar o treino definido pelo seu técnico.</p>
        </div>
        ${myClassesList.length > 1 ? `
          <select data-action="select-student-class" style="width:auto;min-width:150px;padding:6px 10px;font-size:.82rem">
            ${myClassesList.map(c => `<option value="${esc(c.id)}" ${String(c.id) === String(activeCls.id) ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}
          </select>` : ''}
      </div>

      <div class="class-tabs-bar" role="tablist" aria-label="Alunos presentes">
        <div class="class-tabs-scroll">
          ${tabs.map(tab => {
            const lbl = formatGroupSizeLabel(tab.nome || tab.group_size);
            const isAct = activeTab && String(activeTab.id) === String(tab.id);
            return `<button type="button" class="top-tab ${isAct ? 'active' : ''}" data-action="select-student-class-tab" data-id="${esc(tab.id)}">${esc(lbl)}</button>`;
          }).join('')}
        </div>
      </div>

      ${activeTab ? `
        <div class="class-tab-box">
          <div class="class-tab-box-head">
            <div>
              <h3 style="margin:0;font-size:1.05rem">${esc(formatGroupSizeLabel(activeTab.nome || activeTab.group_size))}</h3>
              ${activeTab.descricao ? `<p class="note" style="margin:4px 0 0;color:var(--muted)">${esc(activeTab.descricao)}</p>` : ''}
            </div>
            <button type="button" class="btn primary small" data-action="open-class-workout-exec" data-id="${esc(activeTab.id)}" data-class-id="${esc(activeCls.id)}">Começar →</button>
          </div>
          ${(activeTab.itens || []).length ? `
            <div style="display:grid;gap:8px">
              ${activeTab.itens.map((it, idx) => `
                <div class="item" style="grid-template-columns:minmax(0,1fr);background:var(--surface);padding:11px 14px">
                  <div>
                    <div class="t">${idx + 1}. ${esc(it.nome)}</div>
                    <div class="m">${it.series} ${Number(it.series) === 1 ? 'série / bloco' : 'séries / blocos'}${it.reps ? ` · ${esc(it.reps)}` : ''}</div>
                  </div>
                </div>
              `).join('')}
            </div>` : '<p class="empty" style="padding:8px 0">Nenhum exercício cadastrado pelo técnico para esta quantidade ainda.</p>'}
        </div>` : '<p class="empty">Nenhum treino cadastrado para esta turma ainda.</p>'}
    </div>`;
  })();

  const myPhysicalProtocols = canManagePhys
    ? workoutProtocols.filter(p => (p.tipo || 'fisico') !== 'esportivo' && isMyProtocol(p))
    : [];

  const physicalCard = `
  <div class="card">
    <div class="card-head">
      <div>
        <h2>${ICON.dumbbellInline} ${showSportTabs ? 'Treinos Físicos' : 'Meus treinos'}</h2>
        <p class="sub">${canManagePhys
          ? 'Toque em um treino para começar o cronômetro e registrar suas séries.'
          : 'Planos prescritos pelo seu Personal Trainer. Toque em um treino para começar.'}</p>
      </div>
      ${canManagePhys ? `
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn body small" data-action="generate-quick-ai-workout">${ICON.sparkle}<span>Gerar Treino IA</span></button>
        <button class="btn primary small" data-action="new-workout" id="new-workout">${ICON.plus}<span>Criar novo treino</span></button>
      </div>` : ''}
    </div>
    ${canManagePhys && myPhysicalProtocols.length ? `
    <form data-form="apply-protocol-student" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px;padding:10px 12px;border-radius:12px;background:var(--surface);border:1px solid var(--line)">
      <input type="hidden" name="student_id" value="__self__" />
      <select name="protocol_id" required style="flex:1 1 200px;min-width:0;padding:8px 10px;font-size:.84rem">
        <option value="">— Aplicar Protocolo Físico pronto para mim —</option>
        ${myPhysicalProtocols.map(pr => `<option value="${esc(pr.id)}">${esc(pr.nome)}${pr.foco ? ` (${esc(pr.foco)})` : ''}</option>`).join('')}
      </select>
      <button type="submit" class="btn ghost small">${ICON.check}<span>Aplicar protocolo</span></button>
    </form>` : ''}
    ${S.workouts.length ? S.workouts.map(w => `
      <div class="plan" id="plan-${w.id}">
        <div class="plan-head" data-action="open-workout-exec" data-id="${w.id}">
          <div>
            <div class="plan-name">${esc(w.nome)} ${w.gerado_por_ia ? '<span class="role-chip admin">IA</span>' : ''}</div>
            <div class="plan-focus">${esc(w.foco)} · ${w.exercicios.length} exercícios (${sum(w.exercicios, e => e.series)} séries no total)</div>
          </div>
          <button type="button" class="btn primary small" data-action="open-workout-exec" data-id="${w.id}">Começar →</button>
        </div>
        ${canManagePhys ? `
        <div class="plan-actions">
          <button class="btn ghost small" data-action="edit-workout" data-id="${w.id}">Editar exercícios / séries</button>
          <button class="btn danger small" data-action="del-workout" data-id="${w.id}">Excluir</button>
        </div>` : ''}
      </div>`).join('') : `<p class="empty">${canManagePhys ? 'Nenhum treino cadastrado. Toque em "Criar novo treino".' : 'Nenhum plano de treino físico prescrito pelo seu Personal Trainer ainda.'}</p>`}
  </div>`;

  const completedTodayCard = `
  <div class="card">
    <h2>Treinos concluídos hoje</h2>
    <p class="sub">${sessions.length ? `${fmt(kcalOut(k))} kcal gastas hoje` : 'Nenhum treino finalizado hoje ainda.'}</p>
    ${sessions.length ? `<ul class="list">${sessions.map(s => `
      <li class="item">
        <div>
          <div class="t">${esc(s.nome)}</div>
          <div class="m">${ACTIVITIES[s.tipo]?.nome || 'Treino'} · ${s.durationSec ? formatStopwatch(s.durationSec * 1000) : `${s.min} min`} · ${s.hora}</div>
          ${s.detalhes?.length ? `<div class="m" style="margin-top:4px;color:var(--text)">${s.detalhes.map(d => `${esc(d.nome)}: ${d.series.map(sr => `${esc(sr.reps)}x${esc(sr.carga || '0')}kg`).join(', ')}`).join(' · ')}</div>` : ''}
        </div>
        <div class="val">${fmt(s.kcal)} kcal</div>
        ${del('del-session', s.id)}
      </li>`).join('')}</ul>` : '<p class="empty">Toque em "Começar" em um dos seus treinos para iniciar o cronômetro.</p>'}
  </div>`;

  // Para aluno sem Treinos Esportivos habilitados, exibe apenas Físicos + Turma + Concluídos hoje
  if (!showSportTabs) {
    return `${physicalCard}${classSectionCard}${completedTodayCard}`;
  }

  const activeTab = ['resumo', 'fisico', 'esportivo'].includes(myTrainingTab) ? myTrainingTab : 'resumo';

  const sportCard = `
  <div class="card">
    <div class="card-head">
      <div>
        <h2>${ICON.trophy} Treinos Esportivos${(!canManageSport && mySport) ? ` · ${esc(mySport)}` : ''}</h2>
        <p class="sub">${canManageSport ? 'Aplique um protocolo esportivo pronto ou crie treinos esportivos para você.' : 'Planilha esportiva prescrita pelo seu Técnico.'}</p>
      </div>
      ${canManageSport ? `
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn primary small" data-action="new-my-sport-workout">${ICON.plus}<span>Criar treino esportivo</span></button>
      </div>` : ''}
    </div>
    ${canManageSport && mySportProtocols.length ? `
    <form data-form="apply-protocol-student" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px;padding:10px 12px;border-radius:12px;background:var(--surface);border:1px solid var(--line)">
      <input type="hidden" name="student_id" value="__self__" />
      <select name="protocol_id" required style="flex:1 1 200px;min-width:0;padding:8px 10px;font-size:.84rem">
        <option value="">— Aplicar Protocolo Esportivo pronto para mim —</option>
        ${mySportProtocols.map(pr => `<option value="${esc(pr.id)}">${esc(pr.nome)}${pr.esporte ? ` · ${esc(pr.esporte)}` : ''}</option>`).join('')}
      </select>
      <button type="submit" class="btn ghost small">${ICON.check}<span>Aplicar protocolo</span></button>
    </form>` : ''}
    ${mySportWorkouts.length ? `
      <div style="display:grid;gap:12px;margin-top:6px">
        ${mySportWorkouts.map(sw => `
          <div class="plan" style="padding:16px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
              <div>
                <div class="plan-name">${esc(sw.nome)} <span class="role-chip coach">${esc(sw.esporte || mySport || 'Esporte')}</span></div>
                ${sw.foco ? `<div class="plan-focus">${esc(sw.foco)}</div>` : ''}
                ${sw.descricao ? `<p class="note" style="margin:6px 0 0">${esc(sw.descricao)}</p>` : ''}
              </div>
              <button type="button" class="btn primary small" data-action="open-sport-workout-exec" data-id="${esc(sw.id)}">Começar →</button>
            </div>
            ${(sw.itens || []).length ? `
              <ul class="list" style="margin-top:10px">
                ${sw.itens.map((it, idx) => `
                  <li class="item" style="background:var(--bg-2)">
                    <div>
                      <div class="t">${idx + 1}. ${esc(it.nome)}</div>
                      <div class="m">${it.series} ${Number(it.series) === 1 ? 'bloco' : 'blocos'}${it.reps ? ` · Meta: ${esc(it.reps)}` : ''}</div>
                    </div>
                  </li>`).join('')}
              </ul>` : ''}
            ${canManageSport ? `
            <div class="plan-actions">
              <button type="button" class="btn danger small" data-action="del-my-sport-workout" data-id="${esc(sw.id)}">Excluir</button>
            </div>` : ''}
          </div>`).join('')}
      </div>` : `<p class="empty">${canManageSport ? 'Nenhum treino esportivo aplicado ainda. Selecione um protocolo esportivo acima ou clique em "Criar treino esportivo".' : `Nenhum treino esportivo${mySport ? ` de ${esc(mySport)}` : ''} cadastrado pelo seu Técnico ainda.`}</p>`}
  </div>
  ${classSectionCard}`;

  const resumoView = `
  <div class="nutri-summary-grid">
    <div class="card nutri-summary-card">
      <div class="card-head">
        <div class="nutri-summary-title">${ICON.dumbbellInline}<h2>Treinos Físicos</h2></div>
        <b class="c-lime nutri-summary-pct">${S.workouts.length}</b>
      </div>
      <p class="note" style="margin:0">${S.workouts.length ? `${S.workouts.length} ${S.workouts.length === 1 ? 'ficha física disponível' : 'fichas físicas disponíveis'}.` : 'Nenhuma ficha física ainda.'}</p>
      <div class="nutri-summary-actions"><button type="button" class="btn primary small" data-action="set-my-training-tab" data-id="fisico">Abrir Físicos →</button></div>
    </div>

    <div class="card nutri-summary-card">
      <div class="card-head">
        <div class="nutri-summary-title">${ICON.trophy}<h2>Esportivos</h2></div>
        <b class="c-water nutri-summary-pct">${mySportWorkouts.length}</b>
      </div>
      <p class="note" style="margin:0">${mySport ? `Esporte: <b style="color:var(--text)">${esc(mySport)}</b> · ` : ''}${mySportWorkouts.length} ${mySportWorkouts.length === 1 ? 'treino disponível' : 'treinos disponíveis'}.</p>
      <div class="nutri-summary-actions"><button type="button" class="btn water small" data-action="set-my-training-tab" data-id="esportivo">Abrir Esportivos →</button></div>
    </div>
  </div>
  ${classSectionCard}
  ${completedTodayCard}`;

  const activeIdx = ['resumo', 'fisico', 'esportivo'].indexOf(activeTab);

  return `
  <div class="top-tabs" id="my-training-top-tabs" role="tablist" aria-label="Abas de Treino">
    <button type="button" class="top-tab ${activeTab === 'resumo' ? 'active' : ''}" data-action="set-my-training-tab" data-id="resumo">Resumo Geral</button>
    <button type="button" class="top-tab ${activeTab === 'fisico' ? 'active' : ''}" data-action="set-my-training-tab" data-id="fisico">${ICON.dumbbellInline}<span>Treinos Físicos</span></button>
    <button type="button" class="top-tab ${activeTab === 'esportivo' ? 'active' : ''}" data-action="set-my-training-tab" data-id="esportivo">${ICON.trophy}<span>Treinos Esportivos</span></button>
  </div>
  <div class="swipe-viewport" data-swipe-group="my-training" data-swipe-count="3" data-swipe-index="${activeIdx}">
    <div class="swipe-track" id="my-training-swipe-track" style="width:300%;transform:translate3d(-${activeIdx * 33.333333}%,0,0)">
      <div class="swipe-pane" style="width:33.333333%">${resumoView}</div>
      <div class="swipe-pane" style="width:33.333333%">${physicalCard}${completedTodayCard}</div>
      <div class="swipe-pane" style="width:33.333333%">${sportCard}</div>
    </div>
  </div>`;
}

/* ---------- Tela Unificada: Nutrição & Hidratação (Água + Calorias) ---------- */
function defaultMeal() {
  const h = new Date().getHours();
  return h < 10 ? 'Café da manhã' : h < 15 ? 'Almoço' : h < 19 ? 'Lanche' : h < 22 ? 'Jantar' : 'Ceia';
}

function renderNutricao() {
  const k = dkey();
  // Dados de Hidratação
  const drank = waterOf(k), wGoal = waterGoal(k), wPct = drank / wGoal, water = peek(k).water;
  const basal = basalWaterGoal();
  const trainedMinutes = sum(peek(k).sessions, s => s.min || 60);
  const estSweat60 = workoutSweatWaterMl(60, 5);
  const todaySweatNeed = todayWorkoutWaterNeed(k) || estSweat60;
  const drankInWorkout = workoutWaterOf(k);
  const sip15 = Math.round(estSweat60 / 4);

  // Dados de Calorias / Alimentação
  const meals = peek(k).meals, cGoal = kcalGoal(), eaten = kcalIn(k), left = cGoal - eaten;
  const prot = protIn(k), pg = proteinGoal();
  const objetivo = { perder: 'perder peso (−500 kcal)', manter: 'manter o peso', ganhar: 'ganhar massa (+300 kcal)' }[P().objetivo];

  // Gráfico único dos últimos 7 dias: Hidratação (% da meta) + Alimentação (% da meta) lado a lado
  let dualWeekHtml = '';
  for (let i = 6; i >= 0; i--) {
    const d = addDays(new Date(), -i), kk = dkey(d);
    const wVal = waterOf(kk), wG = waterGoal(kk) || 1;
    const wRatio = clamp01(wVal / wG);
    const wPctNum = Math.round((wVal / wG) * 100);

    const cVal = kcalIn(kk), cG = cGoal || 1;
    const cRatio = clamp01(cVal / cG);
    const cPctNum = Math.round((cVal / cG) * 100);
    const cOver = cVal > cG * 1.1;

    const tip = `${DAYS_SHORT[d.getDay()]} (${d.toLocaleDateString('pt-BR')}): Água ${fmt(wVal)} ml (${wPctNum}%) · Alimentação ${fmt(cVal)} kcal (${cPctNum}%)`;
    dualWeekHtml += `
      <div class="dual-week-col ${i === 0 ? 'today' : ''}" title="${esc(tip)}">
        <div class="dual-week-vals">
          <span class="c-water">${wVal ? `${(wVal / 1000).toFixed(1)}L` : '—'}</span>
          <span class="${cOver ? 'c-danger' : 'c-food'}">${cVal ? `${fmt(cVal)}` : '—'}</span>
        </div>
        <div class="dual-week-bars">
          <div class="dual-bar water ${wVal ? 'has' : ''}" style="height:${Math.max(4, Math.round(wRatio * 100))}%"></div>
          <div class="dual-bar food ${cVal ? 'has' : ''} ${cOver ? 'over' : ''}" style="height:${Math.max(4, Math.round(cRatio * 100))}%"></div>
        </div>
        <span class="dual-week-day">${DAYS_SHORT[d.getDay()]}</span>
      </div>`;
  }

  const groupedMeals = MEAL_TYPES.map(t => {
    const items = meals.filter(m => m.tipo === t);
    if (!items.length) return '';
    return `<div class="group-title"><span>${t}</span><span>${fmt(sum(items, x => x.kcal))} kcal</span></div>
      <ul class="list">${items.map(m => `<li class="item"><div><div class="t">${esc(m.nome)}</div><div class="m">${m.prot ? `${fmt(m.prot)} g proteína · ` : ''}${m.hora}</div></div><div class="val">${fmt(m.kcal)} kcal</div>${del('del-meal', m.id)}</li>`).join('')}</ul>`;
  }).join('');

  const summarySection = `
  <div class="nutri-summary-grid">
    <div class="card nutri-summary-card">
      <div class="card-head">
        <div class="nutri-summary-title">
          ${ICON.dropInline}
          <h2>Hidratação</h2>
        </div>
        <b class="c-water nutri-summary-pct">${Math.round(wPct * 100)}%</b>
      </div>
      <div class="water-num" style="font-size:clamp(1.25rem,3.6vw,2rem)">${fmt(drank)} <small>/ ${fmt(wGoal)} ml</small></div>
      ${bar(wPct, 'var(--water)')}
      <p class="note" style="margin:0">${drank >= wGoal
        ? 'Meta de água batida hoje.'
        : `Faltam ${fmt(wGoal - drank)} ml (~${Math.ceil((wGoal - drank) / 250)} copos).`}</p>
      <div class="nutri-summary-meta">
        <div class="m">No treino hoje: <b class="c-water">${fmt(drankInWorkout)} ml</b> / ${fmt(todaySweatNeed)} ml</div>
        <div class="m">Registros hoje: <b>${water.length}</b></div>
      </div>
      <div class="nutri-summary-actions">
        <button type="button" class="btn water small" data-action="add-water" data-id="250">+250 ml</button>
        <button type="button" class="btn ghost small" data-action="set-nutri-tab" data-id="agua">Ver detalhes →</button>
      </div>
    </div>

    <div class="card nutri-summary-card">
      <div class="card-head">
        <div class="nutri-summary-title">
          ${ICON.fireInline}
          <h2>Alimentação</h2>
        </div>
        <b class="c-food nutri-summary-pct">${Math.round((eaten / cGoal) * 100)}%</b>
      </div>
      <div class="water-num" style="font-size:clamp(1.25rem,3.6vw,2rem)">${fmt(eaten)} <small>/ ${fmt(cGoal)} kcal</small></div>
      ${bar(eaten / cGoal, eaten > cGoal * 1.1 ? 'var(--danger)' : 'var(--food)')}
      <p class="note" style="margin:0">${left >= 0
        ? `Restam ${fmt(left)} kcal para a meta diária.`
        : `${fmt(Math.abs(left))} kcal acima da meta diária.`}</p>
      <div class="nutri-summary-meta">
        <div class="m">Proteína: <b class="c-food">${fmt(prot)} g</b> / ${pg} g</div>
        <div class="m">Refeições hoje: <b>${meals.length}</b></div>
      </div>
      <div class="nutri-summary-actions">
        <button type="button" class="btn food small" data-action="set-nutri-tab" data-id="calorias">Registrar alimento</button>
        <button type="button" class="btn ghost small" data-action="set-nutri-tab" data-id="calorias">Ver detalhes →</button>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="card-head" style="margin-bottom:6px">
      <div>
        <h2>Últimos 7 dias · Hidratação e Alimentação</h2>
        <p class="sub" style="margin-bottom:0">Comparativo diário em relação à sua meta de água (L) e calorias (kcal). A linha tracejada indica 100% da meta.</p>
      </div>
    </div>
    <div class="dual-week-legend">
      <span><i style="background:var(--water)"></i>Hidratação (L / % meta)</span>
      <span><i style="background:var(--food)"></i>Alimentação (kcal / % meta)</span>
      <span><i style="background:var(--danger)"></i>Acima de 110% kcal</span>
    </div>
    <div class="nutri-dual-week">${dualWeekHtml}</div>
  </div>`;

  const waterSection = `
  <div class="card water-hero">
    <div class="glass"><div class="glass-fill" style="height:${clamp01(wPct) * 100}%"></div><div class="glass-label">${Math.round(wPct * 100)}%</div></div>
    <div>
      <p class="eyebrow">Hidratação de hoje (Dia + Treino)</p>
      <div class="water-num">${fmt(drank)} <small>/ ${fmt(wGoal)} ml</small></div>
      <p class="note">${drank >= wGoal ? 'Meta de água batida. 30 pontos garantidos.' : `Faltam ${fmt(wGoal - drank)} ml · cerca de ${Math.ceil((wGoal - drank) / 250)} copos de 250 ml.`}</p>
      <div class="quick">
        ${[200, 250, 350, 500].map(ml => `<button class="btn" data-action="add-water" data-id="${ml}" id="water-${ml}">+${ml} ml<small>${ml === 200 ? 'copo pequeno' : ml === 250 ? 'copo' : ml === 350 ? 'lata' : 'garrafa'}</small></button>`).join('')}
      </div>
      <form class="form" data-form="water" id="water-form" style="grid-template-columns:minmax(0,1fr) auto;margin-top:10px">
        <input name="ml" id="water-custom" type="number" min="10" max="3000" placeholder="Outra quantidade (ml)" required />
        <button class="btn water" id="water-save">Adicionar</button>
      </form>
    </div>
  </div>

  <div class="card">
    <div class="card-head">
      <div>
        <h2>${ICON.dropInline} Água Durante o Treino (Reposição do Suor)</h2>
        <p class="sub">Além da água basal do dia (${fmt(basal)} ml), você perde líquido transpirando e deve repor durante o treino.</p>
      </div>
    </div>
    <div class="grid-3">
      ${stat('Água basal do dia', fmt(basal), 'ml (35ml/kg)')}
      ${stat('Meta durante o treino', fmt(todaySweatNeed), `ml (${trainedMinutes || 60} min)`)}
      ${stat('Bebido no treino hoje', fmt(drankInWorkout), `de ${fmt(todaySweatNeed)} ml`)}
    </div>
    ${bar(drankInWorkout / todaySweatNeed, 'var(--water)')}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:14px">
      <p class="note" style="margin:0">Recomendação para o seu peso (${P().peso} kg): beber <b>~${fmt(sip15)} ml a cada 15 minutos</b> durante o exercício.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn water small" data-action="add-workout-water" data-id="${sip15}">+${sip15} ml (gole de 15 min)</button>
        <button class="btn ghost small" data-action="add-workout-water" data-id="500">+500 ml (garrafa de treino)</button>
      </div>
    </div>
  </div>

  <div class="card">
    <h2>Registros de água hoje</h2>
    ${water.length ? `<ul class="list" style="margin-top:12px">${[...water].reverse().map(w => `<li class="item"><div><div class="t">${ICON.dropInline} ${w.duranteTreino ? 'Água durante o treino' : 'Água do dia'}</div><div class="m">${w.hora}</div></div><div class="val c-water">${fmt(w.ml)} ml</div>${del('del-water', w.id)}</li>`).join('')}</ul>` : '<p class="empty">Nenhum registro ainda. Comece com um copo.</p>'}
  </div>`;

  const foodSection = `
  <div class="card hero" style="grid-template-columns:auto minmax(0,1fr)">
    <div class="ring-wrap">${ring(eaten / cGoal, 165, 14, eaten > cGoal * 1.1 ? 'var(--danger)' : 'var(--food)')}
      <div class="ring-center"><div class="big" style="font-size:1.9rem">${fmt(Math.abs(left))}</div><div class="lbl">${left >= 0 ? 'kcal restantes' : 'kcal acima'}</div></div>
    </div>
    <div class="goals" style="display:grid;gap:10px">
      ${stat('Consumido', fmt(eaten), 'kcal')}
      ${stat('Meta diária', fmt(cGoal), 'kcal')}
      <div class="stat"><div class="k">Proteína</div><div class="v">${fmt(prot)}<small>/ ${pg} g</small></div>${bar(prot / pg, 'var(--food)')}</div>
    </div>
  </div>

  ${renderPlannedMealsCard({ allowEdit: hasStudentPermission('canEditMealPlan'), allowLogToday: hasStudentPermission('canLogMeals') })}

  <div class="grid-2">
    <div class="card">
      <h2>${ICON.fireInline} Adicionar alimento</h2><p class="sub">Registre suas refeições e acompanhe calorias e proteína.</p>
      <form class="form" data-form="meal" id="meal-form">
        <label class="field"><span>Refeição</span><select name="tipo" id="meal-tipo">${MEAL_TYPES.map(t => `<option ${t === defaultMeal() ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="field"><span>Alimento</span><input name="nome" id="meal-nome" list="foods" required placeholder="Ex.: Frango grelhado (100g)" autocomplete="off" /></label>
        <datalist id="foods">${FOODS.map(f => `<option value="${f[0]}">`).join('')}</datalist>
        <div class="row-2">
          <label class="field"><span>Calorias (kcal)</span><input name="kcal" id="meal-kcal" type="number" min="0" max="5000" required /></label>
          <label class="field"><span>Proteína (g)</span><input name="prot" id="meal-prot" type="number" min="0" max="500" step="0.1" /></label>
        </div>
        <button class="btn food" id="meal-save">Adicionar</button>
      </form>
    </div>
    <div class="card">
      <h2>Refeições de hoje</h2>
      ${groupedMeals || '<p class="empty">Nenhuma refeição registrada hoje.</p>'}
    </div>
  </div>

  <div class="card">
    <h2>Como sua meta calórica é calculada</h2><p class="sub">Fórmula Mifflin-St Jeor com base nas suas medidas.</p>
    <div class="grid-3" style="grid-template-columns:1fr 1fr">
      ${stat('Metabolismo basal', fmt(bmr()), 'kcal')}
      ${stat('Gasto diário', fmt(tdee()), 'kcal')}
      ${stat('Gasto em treinos hoje', fmt(kcalOut(k)), 'kcal')}
      ${stat('Saldo do dia', (eaten - tdee() - kcalOut(k) > 0 ? '+' : '') + fmt(eaten - tdee() - kcalOut(k)), 'kcal')}
    </div>
    <p class="note">Objetivo atual: ${objetivo}. Para ganhar os 30 pontos de alimentação, fique entre 90% e 110% da meta.</p>
  </div>`;

  const activeTab = ['resumo', 'agua', 'calorias'].includes(nutriTab) ? nutriTab : 'resumo';
  const activeIdx = ['resumo', 'agua', 'calorias'].indexOf(activeTab);
  return `${setupBanner()}
  <div class="top-tabs" id="nutri-top-tabs" role="tablist" aria-label="Abas de Nutrição">
    <button type="button" class="top-tab ${activeTab === 'resumo' ? 'active' : ''}" data-action="set-nutri-tab" data-id="resumo">Resumo</button>
    <button type="button" class="top-tab ${activeTab === 'agua' ? 'active' : ''}" data-action="set-nutri-tab" data-id="agua">${ICON.dropInline}<span>Hidratação</span></button>
    <button type="button" class="top-tab ${activeTab === 'calorias' ? 'active' : ''}" data-action="set-nutri-tab" data-id="calorias">${ICON.fireInline}<span>Alimentação</span></button>
  </div>
  <div class="nutri-swipe-viewport" id="nutri-swipe-viewport">
    <div class="nutri-swipe-track" id="nutri-swipe-track" style="transform:translate3d(-${activeIdx * 33.333333}%,0,0)">
      <div class="nutri-swipe-pane">${summarySection}</div>
      <div class="nutri-swipe-pane">${waterSection}</div>
      <div class="nutri-swipe-pane">${foodSection}</div>
    </div>
  </div>`;
}

function renderPlannedMealsCard({ allowEdit = false, allowLogToday = false } = {}) {
  const mp = P().mealPlan || {};
  const list = Array.isArray(mp.refeicoes)
    ? [...mp.refeicoes].sort((a, b) => String(a.horario || '').localeCompare(String(b.horario || '')))
    : [];

  return `
  <div class="card">
    <div class="card-head">
      <div>
        <h2>${ICON.fireInline} Dieta / Refeições Planejadas (${list.length})</h2>
        <p class="sub">${allowEdit
          ? 'Monte suas refeições usando os horários dos Lembretes e os alimentos cadastrados no banco de dados.'
          : 'Plano alimentar prescrito pelo seu Personal Trainer.'}</p>
      </div>
      ${allowEdit ? `
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn food small" data-action="new-planned-meal">${ICON.plus}<span>Planejar Refeição</span></button>
      </div>` : ''}
    </div>
    ${!allowEdit ? '<p class="note" style="margin:0 0 10px;color:var(--food)">Edição controlada pelo seu Personal Trainer (somente visualização).</p>' : ''}
    ${list.length ? list.map(m => {
      const itens = Array.isArray(m.itens) ? m.itens : [];
      const totalKcal = Math.round(sum(itens, it => Number(it.kcal) || 0));
      const totalProt = +sum(itens, it => Number(it.proteina) || 0).toFixed(1);
      return `
      <div class="plan">
        <div class="plan-head" style="cursor:default">
          <div>
            <div class="plan-name">
              ${esc(m.tipo || 'Refeição')}
              ${m.horario ? `<span class="role-chip user" style="margin-left:6px">${esc(m.horario)}</span>` : ''}
            </div>
            <div class="plan-focus">${itens.length} ${itens.length === 1 ? 'alimento' : 'alimentos'} · ${fmt(totalKcal)} kcal · ${totalProt} g proteína</div>
          </div>
          ${allowLogToday ? `<button type="button" class="btn food small" data-action="log-planned-meal" data-id="${esc(m.id)}">Registrar hoje →</button>` : ''}
        </div>
        <div style="display:grid;gap:6px;margin-top:8px">
          ${itens.map((it, idx) => `
            <div class="item" style="grid-template-columns:minmax(0,1fr) auto;background:var(--surface);padding:9px 12px">
              <div class="t">${idx + 1}. ${esc(it.nome)} <span class="m" style="margin-left:6px">${fmt(it.gramas)} g</span></div>
              <div class="val" style="font-size:.82rem">${fmt(it.kcal)} kcal${it.proteina ? ` · ${it.proteina}g prot` : ''}</div>
            </div>
          `).join('')}
        </div>
        ${allowEdit ? `
        <div class="plan-actions">
          <button type="button" class="btn ghost small" data-action="edit-planned-meal" data-id="${esc(m.id)}">Editar refeição</button>
          <button type="button" class="btn danger small" data-action="del-planned-meal" data-id="${esc(m.id)}">Excluir</button>
        </div>` : ''}
      </div>`;
    }).join('') : `<p class="empty">${allowEdit ? 'Nenhuma refeição planejada ainda. Toque em "Planejar Refeição" para montar sua dieta.' : 'Nenhuma refeição planejada ainda.'}</p>`}
    ${mp.prescricao ? `
    <div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--bg-2);border:1px solid var(--line)">
      <div class="eyebrow" style="margin:0 0 4px">Observações da prescrição</div>
      <div style="white-space:pre-wrap;line-height:1.5;font-size:.88rem;color:var(--text)">${esc(mp.prescricao)}</div>
    </div>` : ''}
  </div>`;
}

/* ---------- Tela: Configurações (Ordem: Conta, Lembretes, Treinos, Nutrição) ---------- */
function renderAvatarHtml(size = 'sm') {
  const p = P();
  const cls = size === 'xl' ? 'avatar-slot xl' : (size === 'lg' || size === true) ? 'avatar-slot lg' : 'avatar-slot';
  if (p.avatarUrl) {
    return `<div class="${cls}"><img src="${esc(p.avatarUrl)}" alt="Foto de perfil" /></div>`;
  }
  const initials = (p.nome || currentUserEmail || 'U').trim().split(/\s+/).slice(0, 2).map(s => s[0]?.toUpperCase() || '').join('');
  return `<div class="${cls}" title="Foto de perfil">${initials || ICON.user}</div>`;
}

function renderSettingsDropdownHtml() {
  const adminUser = isRealAdmin();
  const activeTab = (currentArea === 'admin' ? adminRoute === 'configuracoes' : route === 'configuracoes') ? settingsTab : null;
  const items = [
    { id: 'conta', icon: ICON.user, label: 'Conta' },
    { id: 'lembretes', icon: ICON.bell, label: 'Lembretes' },
    { id: 'treinos', icon: ICON.dumbbellInline, label: 'Treinos' },
    { id: 'nutricao', icon: ICON.dropInline, label: 'Nutrição' },
    { id: 'financeiro', icon: ICON.wallet, label: 'Financeiro / PIX' },
  ];
  return `
    ${items.map(it => `
      <button type="button" class="settings-dropdown-item ${activeTab === it.id ? 'active' : ''}" role="menuitem" data-action="open-settings-section" data-id="${it.id}">
        ${it.icon}<span>${it.label}</span>
      </button>
    `).join('')}
    ${adminUser ? `
      <div class="settings-dropdown-sep"></div>
      <button type="button" class="settings-dropdown-item ${activeTab === 'admin' ? 'active' : ''}" role="menuitem" data-action="open-settings-section" data-id="admin">
        ${ICON.shield}<span>Modo de Visualização & Admin</span>
      </button>
    ` : ''}`;
}

function syncSettingsDropdownUI() {
  const appDd = $('#app-settings-dropdown');
  const adminDd = $('#admin-settings-dropdown');
  const appBtn = $('#topbar-settings-btn');
  const adminBtn = $('#admin-settings-btn');
  const html = settingsDropdownOpen ? renderSettingsDropdownHtml() : '';

  if (appDd) {
    const showApp = settingsDropdownOpen && currentArea === 'app';
    appDd.style.display = showApp ? 'grid' : 'none';
    if (showApp) appDd.innerHTML = html;
  }
  if (adminDd) {
    const showAdmin = settingsDropdownOpen && currentArea === 'admin';
    adminDd.style.display = showAdmin ? 'grid' : 'none';
    if (showAdmin) adminDd.innerHTML = html;
  }
  if (appBtn) {
    appBtn.setAttribute('aria-expanded', String(settingsDropdownOpen && currentArea === 'app'));
    appBtn.classList.toggle('active', (settingsDropdownOpen && currentArea === 'app') || route === 'configuracoes');
  }
  if (adminBtn) {
    adminBtn.setAttribute('aria-expanded', String(settingsDropdownOpen && currentArea === 'admin'));
    adminBtn.classList.toggle('active', (settingsDropdownOpen && currentArea === 'admin') || adminRoute === 'configuracoes');
  }
}

function renderConfiguracoes() {
  const k = dkey();
  const notif = S.notifications || {};
  const notifPerm = ('Notification' in window) ? Notification.permission : 'unsupported';

  const waterOn = notif.waterEnabled !== false;
  const mealOn = notif.mealEnabled !== false;
  const workoutOn = notif.workoutEnabled !== false;
  const mealTimes = Array.isArray(notif.mealTimes) && notif.mealTimes.length ? [...notif.mealTimes].sort() : ['08:00', '12:00', '16:00', '20:00'];
  const workoutTime = notif.workoutTime || '18:00';

  const adminUser = isRealAdmin();
  const currViewLabel = currentArea === 'admin'
    ? 'Painel Administrativo'
    : formatRolesLabels(getEffectiveRoles());

  const activeSection = settingsTab || 'conta';
  const sectionTitleMap = {
    conta: 'Configurações · Conta',
    lembretes: 'Configurações · Lembretes',
    treinos: 'Configurações · Treinos',
    nutricao: 'Configurações · Nutrição',
    financeiro: 'Configurações · Financeiro / PIX',
    admin: 'Configurações · Administração',
  };
  const backBar = `
  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
    <button type="button" class="btn ghost small" data-action="close-settings-page">← Voltar</button>
    <span class="note" style="margin:0">${sectionTitleMap[activeSection] || 'Configurações'}</span>
  </div>`;

  if (activeSection === 'financeiro') {
    const isPro = canManageStudents();
    const isStudentWithTrainer = isPureStudent() || !!P().trainer_id;

    let proSection = '';
    if (isPro) {
      const currPixType = P().pixKeyType || 'cpf';
      const currPixKey = P().pixKey || '';
      const myStudents = allProfilesList
        .filter(u => isRealAdmin()
          ? getUserRoles(u).includes('user')
          : (getUserRoles(u).includes('user') && String(u.trainer_id) === String(currentUserId)))
        .sort((a, b) => {
          const da = getDaysUntilDue(a.plan_due_date || a.notifications?.planDueDate);
          const db = getDaysUntilDue(b.plan_due_date || b.notifications?.planDueDate);
          if (da === null && db === null) return (a.nome || '').localeCompare(b.nome || '');
          if (da === null) return 1;
          if (db === null) return -1;
          return da - db;
        });

      proSection = `
      <div class="card">
        <h2>${ICON.wallet} Minha Chave PIX</h2>
        <p class="sub">Cadastre sua chave PIX para que seus alunos possam copiá-la e efetuar o pagamento da mensalidade.</p>
        <form class="form" data-form="settings-pix-key">
          <div class="row-2">
            <label class="field">
              <span>Tipo de chave</span>
              <select name="pix_key_type">
                ${Object.entries(PIX_KEY_TYPES).map(([val, lbl]) => `<option value="${val}" ${currPixType === val ? 'selected' : ''}>${lbl}</option>`).join('')}
              </select>
            </label>
            <label class="field">
              <span>Chave PIX</span>
              <input name="pix_key" type="text" value="${esc(currPixKey)}" placeholder="Informe sua chave PIX" />
            </label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="submit" class="btn primary small">${ICON.check}<span>Salvar Chave PIX</span></button>
          </div>
        </form>
      </div>

      <div class="card">
        <h2>${ICON.users} Vencimentos dos Alunos (${myStudents.length})</h2>
        <p class="sub">Notificações automáticas são enviadas para você e para o aluno 1 dia antes e no dia do vencimento.</p>
        ${myStudents.length ? `
          <div class="list">
            ${myStudents.map(st => {
              const due = st.plan_due_date || st.notifications?.planDueDate || '';
              const amt = st.plan_amount ?? st.notifications?.planAmount ?? null;
              const diff = getDaysUntilDue(due);
              let statusLabel = 'Sem data';
              let statusStyle = 'background:rgba(138,144,158,.15);color:var(--muted)';
              if (diff !== null) {
                if (diff < 0) { statusLabel = `Vencido (${Math.abs(diff)}d)`; statusStyle = 'background:rgba(255,95,86,.18);color:var(--danger)'; }
                else if (diff === 0) { statusLabel = 'Vence hoje'; statusStyle = 'background:rgba(255,95,86,.18);color:var(--danger)'; }
                else if (diff === 1) { statusLabel = 'Vence amanhã'; statusStyle = 'background:rgba(245,158,11,.18);color:var(--food)'; }
                else { statusLabel = `Em dia (${diff}d)`; statusStyle = 'background:rgba(204,255,0,.15);color:var(--lime)'; }
              }
              return `
              <div class="item">
                <div class="item-main">
                  <div class="t" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span>${esc(st.nome || st.email)}</span>
                    <span class="role-chip" style="${statusStyle}">${statusLabel}</span>
                  </div>
                  <div class="m">Vencimento: ${due ? formatDateBR(due) : 'Não definido'}${amt ? ` · ${formatCurrencyBR(amt)}` : ''}</div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="btn primary small" data-action="renew-student-plan" data-id="${esc(st.id)}">Renovar +30 dias</button>
                </div>
              </div>`;
            }).join('')}
          </div>
        ` : `<div class="empty">Nenhum aluno vinculado ainda.</div>`}
      </div>`;
    }

    let studentSection = '';
    if (isStudentWithTrainer) {
      const due = P().planDueDate || '';
      const amt = P().planAmount ?? null;
      const diff = getDaysUntilDue(due);
      const tPixKey = P().trainerPixKey || '';
      const tPixType = PIX_KEY_TYPES[P().trainerPixKeyType] || 'Chave PIX';
      const tName = P().trainerName || 'seu profissional';

      let statusLabel = 'Sem vencimento definido';
      let statusStyle = 'background:rgba(138,144,158,.15);color:var(--muted)';
      if (diff !== null) {
        if (diff < 0) { statusLabel = `Vencido há ${Math.abs(diff)} dia(s)`; statusStyle = 'background:rgba(255,95,86,.18);color:var(--danger)'; }
        else if (diff === 0) { statusLabel = 'Vence hoje'; statusStyle = 'background:rgba(255,95,86,.18);color:var(--danger)'; }
        else if (diff === 1) { statusLabel = 'Vence amanhã'; statusStyle = 'background:rgba(245,158,11,.18);color:var(--food)'; }
        else { statusLabel = `Em dia · vence em ${diff} dias`; statusStyle = 'background:rgba(204,255,0,.15);color:var(--lime)'; }
      }

      studentSection = `
      <div class="card">
        <h2>${ICON.wallet} Minha Mensalidade</h2>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:6px">
          <div>
            <div style="font-size:1.1rem;font-weight:700">${due ? `Vencimento: ${formatDateBR(due)}` : 'Data de vencimento não definida'}</div>
            ${amt ? `<div class="m" style="margin-top:2px">Valor: ${formatCurrencyBR(amt)}</div>` : ''}
          </div>
          <span class="role-chip" style="${statusStyle}">${statusLabel}</span>
        </div>
      </div>

      <div class="card">
        <h2>${ICON.link} Chave PIX para Pagamento</h2>
        <p class="sub">Copie a chave PIX abaixo para realizar o pagamento diretamente para ${esc(tName)}.</p>
        ${tPixKey ? `
          <div class="pix-copy-box">
            <div>
              <div class="m">${esc(tName)} · ${esc(tPixType)}</div>
              <div class="pix-key-text">${esc(tPixKey)}</div>
            </div>
            <button type="button" class="btn primary small" data-action="copy-text" data-id="${esc(tPixKey)}">Copiar Chave PIX</button>
          </div>
        ` : `<div class="empty">${esc(tName)} ainda não cadastrou uma chave PIX.</div>`}
      </div>`;
    }

    if (!proSection && !studentSection) {
      studentSection = `
      <div class="card">
        <h2>${ICON.wallet} Financeiro / PIX</h2>
        <div class="empty">Nenhuma cobrança ou chave PIX vinculada a esta conta.</div>
      </div>`;
    }

    return `${backBar}${proSection}${studentSection}`;
  }

  if (activeSection === 'treinos') {
    const canEditDays = hasStudentPermission('canEditTrainingDays');
    return `
    ${backBar}
    <div class="card">
      <h2>${ICON.dumbbellInline} Dias de treino na semana</h2>
      <p class="sub">Os dias desmarcados são descanso: não quebram sua sequência e garantem os pontos de treino.</p>
      ${!canEditDays ? '<p class="note" style="margin:0 0 10px;color:var(--food)">Edição bloqueada pelo seu Personal Trainer (somente visualização).</p>' : ''}
      <div class="chips">${DAYS_SHORT.map((d, i) => `<button type="button" class="chip ${S.trainingDays.includes(i) ? 'on' : ''}" data-action="toggle-day" data-id="${i}" id="day-${i}" ${canEditDays ? '' : 'disabled'}>${d}</button>`).join('')}</div>
    </div>`;
  }

  if (activeSection === 'nutricao') {
    const canEditWater = hasStudentPermission('canEditWaterGoal');
    const canEditMeal = hasStudentPermission('canEditMealPlan');
    const autoWater = Math.round(((Number(P().peso) || 70) * 35) / 50) * 50;
    const customWater = Number(P().waterGoalCustom) > 0 ? Number(P().waterGoalCustom) : '';
    const mp = P().mealPlan || {};

    return `
    ${backBar}
    <div class="card">
      <h2>${ICON.dropInline} Meta diária de Água</h2>
      <p class="sub">Defina uma meta personalizada em ml ou deixe em branco para usar o cálculo automático baseado no seu peso (${fmt(autoWater)} ml/dia).</p>
      ${!canEditWater ? '<p class="note" style="margin:0 0 10px;color:var(--food)">Edição controlada pelo seu profissional responsável (somente visualização).</p>' : ''}
      <form class="form" data-form="settings-water-goal">
        <div class="row-2" style="align-items:end">
          <label class="field">
            <span>Meta diária de Água (ml)</span>
            <input name="water_goal_custom" type="number" min="500" max="15000" step="50" value="${esc(customWater)}" placeholder="Automático: ${fmt(autoWater)} ml" ${canEditWater ? '' : 'disabled'} />
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${canEditWater ? `<button type="submit" class="btn water small">${ICON.check}<span>Salvar meta de água</span></button>` : ''}
            ${canEditWater && customWater ? '<button type="button" class="btn ghost small" data-action="reset-water-goal">Usar automático</button>' : ''}
          </div>
        </div>
      </form>
    </div>

    ${renderPlannedMealsCard({ allowEdit: canEditMeal, allowLogToday: false })}

    <div class="card">
      <h2>${ICON.fireInline} Metas Nutricionais (Opcional)</h2>
      <p class="sub">Se desejar sobrescrever o cálculo automático, defina metas específicas de calorias e proteína diárias.</p>
      ${!canEditMeal ? '<p class="note" style="margin:0 0 10px;color:var(--food)">Edição controlada pelo seu profissional responsável (somente visualização).</p>' : ''}
      <form class="form" data-form="settings-meal-plan">
        <div class="row-2">
          <label class="field">
            <span>Meta de Calorias (kcal/dia) — opcional</span>
            <input name="kcal_meta" type="number" min="800" max="10000" step="10" value="${esc(mp.kcal_meta || '')}" placeholder="Automático: ${fmt(kcalGoal())} kcal" ${canEditMeal ? '' : 'disabled'} />
          </label>
          <label class="field">
            <span>Meta de Proteína (g/dia) — opcional</span>
            <input name="proteina_meta" type="number" min="20" max="600" step="1" value="${esc(mp.proteina_meta || '')}" placeholder="Automático: ${proteinGoal()} g" ${canEditMeal ? '' : 'disabled'} />
          </label>
        </div>
        ${canEditMeal ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn food small">${ICON.check}<span>Salvar metas nutricionais</span></button>
        </div>` : ''}
      </form>
    </div>`;
  }

  if (activeSection === 'admin' && adminUser) {
    const previewArr = Array.isArray(adminPreviewRoles) && adminPreviewRoles.length ? adminPreviewRoles : ['user'];
    const isSingle = r => currentArea === 'app' && previewArr.length === 1 && previewArr[0] === r;
    return `
    ${backBar}
    <div class="card">
      <h2>${ICON.shield} Alternar Interface (Administrador)</h2>
      <p class="sub">Escolha um cargo individual, combine múltiplos cargos abaixo ou retorne ao Painel Administrativo. Visão atual: <b>${esc(currViewLabel)}</b>.</p>
      <div style="display:grid;gap:10px">
        <button type="button" class="btn ${isSingle('user') ? 'primary' : 'ghost'}" data-action="switch-to-app-view" data-id="user">
          ${ICON.user}<span>Ir para App / Aluno</span>
        </button>
        <button type="button" class="btn ${isSingle('particular') ? 'primary' : 'ghost'}" data-action="switch-to-app-view" data-id="particular">
          ${ICON.dumbbellInline}<span>Ir para App / User (Particular)</span>
        </button>
        <button type="button" class="btn ${isSingle('trainer') ? 'primary' : 'ghost'}" data-action="switch-to-app-view" data-id="trainer">
          ${ICON.users}<span>Ir para App / Personal Trainer</span>
        </button>
        <button type="button" class="btn ${isSingle('coach') ? 'primary' : 'ghost'}" data-action="switch-to-app-view" data-id="coach">
          ${ICON.trophy}<span>Ir para App / Técnico</span>
        </button>
        <button type="button" class="btn ${isSingle('nutritionist') ? 'primary' : 'ghost'}" data-action="switch-to-app-view" data-id="nutritionist">
          ${ICON.fireInline}<span>Ir para App / Nutricionista</span>
        </button>
        <button type="button" class="btn ${currentArea === 'admin' ? 'primary' : 'body'}" data-action="switch-to-admin-view">
          ${ICON.shield}<span>Painel Administrativo</span>
        </button>
      </div>
    </div>

    <div class="card">
      <h2>${ICON.users} Simular Múltiplos Cargos Combinados</h2>
      <p class="sub">Teste combinações como <b>Personal + Técnico</b> ou <b>Personal + Nutricionista</b> sem sair da sua conta Admin.</p>
      <form class="form" data-form="admin-preview-multi-roles">
        <div class="roles-picker">
          ${APP_PREVIEWABLE_ROLES.map(r => `
            <label class="role-toggle-pill">
              <input type="checkbox" name="preview_roles" value="${r}" ${previewArr.includes(r) ? 'checked' : ''} />
              <span>${esc(ROLE_LABELS[r])}</span>
            </label>
          `).join('')}
        </div>
        <div>
          <button type="submit" class="btn primary small">${ICON.check}<span>Aplicar combinação de cargos</span></button>
        </div>
      </form>
    </div>`;
  }

  const lembretesView = `
  ${backBar}
  <div class="card">
    <div class="card-head">
      <div>
        <h2>${ICON.bell} Notificações no Celular</h2>
        <p class="sub" style="margin-bottom:0">Habilite ou desabilite cada lembrete abaixo individualmente. Os alertas chegam diretamente na barra de notificações do seu celular.</p>
      </div>
      <button class="btn ${notifPerm === 'granted' ? 'ghost' : 'primary'} small" data-action="enable-notifications">
        ${notifPerm === 'granted' ? `${ICON.check}<span>Notificações Ativas (Testar)</span>` : `${ICON.bell}<span>Ativar notificações no celular</span>`}
      </button>
    </div>
  </div>

  <!-- 1. Lembrete de Hidratação (Timer por intervalo escrito pelo usuário) -->
  <div class="reminder-card ${waterOn ? '' : 'disabled'}">
    <div class="reminder-head">
      <div class="reminder-title-wrap">
        ${ICON.dropInline}
        <div>
          <h2 style="margin:0">Hidratação</h2>
          <p class="note" style="margin:2px 0 0">Timer contínuo — escreva de quanto em quanto tempo (em minutos) deseja ser lembrado.</p>
        </div>
      </div>
      <label class="switch" title="Habilitar ou desabilitar lembrete de Hidratação">
        <input type="checkbox" data-action="toggle-reminder" data-id="waterEnabled" ${waterOn ? 'checked' : ''} />
        <span class="switch-track"></span>
      </label>
    </div>
    <form class="form reminder-body" data-form="notif-water">
      <div class="row-2">
        <label class="field">
          <span>Lembrar a cada (minutos):</span>
          <input name="waterIntervalMin" type="number" min="1" max="720" value="${Number(notif.waterIntervalMin) || 30}" placeholder="Ex.: 30" required ${waterOn ? '' : 'disabled'} />
        </label>
        <label class="field">
          <span>Próximo disparo de água em:</span>
          <input id="water-timer-countdown" value="${!waterOn ? 'Lembrete desativado' : (waterOf(k) >= waterGoal(k) ? 'Meta de água concluída hoje' : formatWaterCountdown((notif.nextWaterRemindAt || (Date.now() + getWaterIntervalMs())) - Date.now()))}" disabled />
        </label>
      </div>
      <div class="row-2">
        <label class="field">
          <span>Silêncio — Dormir (opcional)</span>
          <input name="sleepStart" type="time" value="${esc(String(notif.sleepStart || '22:00').slice(0, 5))}" ${waterOn ? '' : 'disabled'} />
        </label>
        <label class="field">
          <span>Silêncio — Acordar (opcional)</span>
          <input name="sleepEnd" type="time" value="${esc(String(notif.sleepEnd || '07:00').slice(0, 5))}" ${waterOn ? '' : 'disabled'} />
        </label>
      </div>
      <p class="note" style="margin:-4px 0 0">Janela de sono padrão: <b>22:00 às 07:00</b>. Alertas que caírem nesse período são remarcados automaticamente para o horário de acordar.</p>
      <div>
        <button type="submit" class="btn water small" ${waterOn ? '' : 'disabled'}>${ICON.clock}<span>Salvar intervalo e silêncio</span></button>
      </div>
    </form>
  </div>

  <!-- 2. Lembrete de Alimentação (Despertador nos horários das refeições) -->
  <div class="reminder-card ${mealOn ? '' : 'disabled'}">
    <div class="reminder-head">
      <div class="reminder-title-wrap">
        ${ICON.fireInline}
        <div>
          <h2 style="margin:0">Alimentação (Calorias)</h2>
          <p class="note" style="margin:2px 0 0">Funciona como despertador — adicione os horários em que você costuma comer.</p>
        </div>
      </div>
      <label class="switch" title="Habilitar ou desabilitar lembrete de Alimentação">
        <input type="checkbox" data-action="toggle-reminder" data-id="mealEnabled" ${mealOn ? 'checked' : ''} />
        <span class="switch-track"></span>
      </label>
    </div>
    <div class="reminder-body">
      <div class="alarm-list">
        ${mealTimes.length
          ? mealTimes.map(t => `<span class="alarm-pill">${ICON.clock}<span>${esc(t)}</span><button type="button" data-action="remove-meal-time" data-id="${esc(t)}" title="Remover horário" ${mealOn ? '' : 'disabled'}>×</button></span>`).join('')
          : '<span class="note" style="margin:0">Nenhum horário de refeição configurado.</span>'}
      </div>
      <form class="form" data-form="add-meal-time" style="grid-template-columns:minmax(0,180px) auto;align-items:end">
        <label class="field">
          <span>Adicionar horário de refeição:</span>
          <input name="mealTime" type="time" value="12:30" required ${mealOn ? '' : 'disabled'} />
        </label>
        <button type="submit" class="btn food small" ${mealOn ? '' : 'disabled'}>${ICON.plus}<span>Adicionar alarme</span></button>
      </form>
    </div>
  </div>

  <!-- 3. Lembrete de Treino (Despertador na hora do treino) -->
  <div class="reminder-card ${workoutOn ? '' : 'disabled'}">
    <div class="reminder-head">
      <div class="reminder-title-wrap">
        ${ICON.dumbbellInline}
        <div>
          <h2 style="margin:0">Treino</h2>
          <p class="note" style="margin:2px 0 0">Funciona como despertador — escolha o horário em que costuma treinar nos seus dias de treino.</p>
        </div>
      </div>
      <label class="switch" title="Habilitar ou desabilitar lembrete de Treino">
        <input type="checkbox" data-action="toggle-reminder" data-id="workoutEnabled" ${workoutOn ? 'checked' : ''} />
        <span class="switch-track"></span>
      </label>
    </div>
    <form class="form reminder-body" data-form="notif-workout">
      <div class="row-2" style="align-items:end">
        <label class="field">
          <span>Horário do despertador de treino:</span>
          <input name="workoutTime" type="time" value="${esc(workoutTime)}" required ${workoutOn ? '' : 'disabled'} />
        </label>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn primary small" ${workoutOn ? '' : 'disabled'}>${ICON.check}<span>Salvar horário</span></button>
          <button type="button" class="btn ghost small" data-action="open-missed-dialog" ${workoutOn ? '' : 'disabled'}>Simular cobrança 24h</button>
        </div>
      </div>
    </form>
  </div>`;

  const contaView = `
  ${backBar}
  <div class="card">
    <h2>${ICON.user} Minha Conta & Foto de Perfil</h2>
    <p class="sub">Personalize sua foto de perfil exibida no canto superior esquerdo e gerencie sua sessão.</p>
    <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:18px">
      ${renderAvatarHtml('lg')}
      <div style="display:grid;gap:6px">
        <div style="font-family:var(--font-display);font-weight:700;font-size:1.15rem">${esc(S.profile.nome || currentUserEmail)}</div>
        <div class="note" style="margin:0">${esc(currentUserEmail)} · Perfil: <b>${esc(formatRolesLabels(getEffectiveRoles()))}</b></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
          <label class="btn ghost small" style="cursor:pointer">
            <span>Alterar foto de perfil</span>
            <input type="file" id="avatar-file-input" accept="image/*" style="display:none" />
          </label>
          ${S.profile.avatarUrl ? `<button type="button" class="btn danger small" data-action="remove-avatar">Remover foto</button>` : ''}
        </div>
      </div>
    </div>

    <div style="padding-top:16px;box-shadow:0 -1px 0 var(--line);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div>
        <div style="font-weight:600;font-size:.92rem">Encerrar sessão</div>
        <p class="note" style="margin:2px 0 0">Desconecte sua conta deste dispositivo com segurança.</p>
      </div>
      <button type="button" class="btn danger" id="logout-btn" data-action="logout">${ICON.logout}<span>Sair da conta</span></button>
    </div>
  </div>`;

  return settingsTab === 'lembretes' ? lembretesView : contaView;
}

/* ---------- Tela: Medidas ---------- */
function renderMedidas() {
  const p = P(), v = bmi(), [cls, color] = v ? bmiClass(v) : ['Aguardando dados', ''];
  const pinPos = v ? clamp01((v - 15) / (40 - 15)) * 100 : 0;
  const ms = [...S.measures].sort((a, b) => b.data.localeCompare(a.data));
  const last = ms[0] || {};
  const rcq = last.cintura && last.quadril ? (last.cintura / last.quadril).toFixed(2).replace('.', ',') : '—';
  const dob = p.nascimento || { dia: '', mes: '', ano: '' };
  const rawAlturaM = p.altura_m || (p.altura ? +(p.altura / 100).toFixed(2) : null);
  const alturaM = rawAlturaM ? Number(rawAlturaM).toFixed(2) : '';
  const canEditMeasures = hasStudentPermission('canAddMeasures');

  const atividadeLabel = {
    1.2: 'Sedentário',
    1.375: 'Leve (1–3 treinos/sem)',
    1.55: 'Moderado (3–5 treinos/sem)',
    1.725: 'Intenso (6–7 treinos/sem)',
    1.9: 'Atleta (2× ao dia)',
  }[+p.atividade] || 'Não definido';
  const objetivoLabel = { perder: 'Perder peso', manter: 'Manter o peso', ganhar: 'Ganhar massa' }[p.objetivo] || 'Não definido';
  const sexoLabel = p.sexo === 'f' ? 'Feminino' : p.sexo === 'm' ? 'Masculino' : 'Não definido';

  const fields = [['peso', 'Peso', 'kg'], ['cintura', 'Cintura', 'cm'], ['quadril', 'Quadril', 'cm'], ['peito', 'Peito', 'cm'], ['braco', 'Braço', 'cm'], ['coxa', 'Coxa', 'cm'], ['gordura', '% Gordura', '%']];
  const cell = (m, i, f) => {
    if (m[f] == null || m[f] === '') return '<td>—</td>';
    const prev = ms.slice(i + 1).find(x => x[f] != null && x[f] !== '');
    let diff = '';
    if (prev) {
      const dlt = +(m[f] - prev[f]).toFixed(1);
      if (dlt) diff = `<span class="${dlt < 0 ? 'diff-down' : 'diff-up'}">${dlt > 0 ? '+' : ''}${dlt}</span>`;
    }
    return `<td>${m[f]}${diff}</td>`;
  };

  const pts = [...S.measures].filter(m => m.peso).sort((a, b) => a.data.localeCompare(b.data)).slice(-12);
  let spark = '<p class="empty">Aguardando pelo menos 2 registros de peso para exibir o gráfico de evolução.</p>';
  if (pts.length > 1) {
    const ws = pts.map(m => +m.peso), mn = Math.min(...ws) - 1, mx = Math.max(...ws) + 1;
    const xy = ws.map((w, i) => [(i / (ws.length - 1)) * 300, 80 - ((w - mn) / (mx - mn)) * 70]);
    const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    spark = `<svg class="spark" viewBox="-6 0 312 90" preserveAspectRatio="none">
      <defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="hsl(42 92% 62%)" stop-opacity=".35"/><stop offset="1" stop-color="hsl(42 92% 62%)" stop-opacity="0"/></linearGradient></defs>
      <path d="${line} L300,90 L0,90 Z" fill="url(#sg)"/>
      <path d="${line}" fill="none" stroke="var(--body)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    </svg><p class="note">${pts[0].peso} kg → ${pts[pts.length - 1].peso} kg nos últimos ${pts.length} registros</p>`;
  }

  const profileCard = canEditMeasures ? `
    <div class="card">
      <h2>Meu perfil</h2>
      <form class="form" data-form="profile" id="profile-form">
        <label class="field"><span>Nome completo</span><input name="nome" id="pf-nome" type="text" value="${esc(p.nome || '')}" placeholder="Nome completo" required /></label>
        <div class="field">
          <span>Data de nascimento (Dia / Mês / Ano)</span>
          <div class="dob-row">
            <input name="dia" id="pf-dia" type="number" min="1" max="31" value="${dob.dia || ''}" placeholder="Dia" required aria-label="Dia" />
            <select name="mes" id="pf-mes" required aria-label="Mês">
              <option value="" ${!dob.mes ? 'selected' : ''}>Mês</option>
              ${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
                .map((m, idx) => `<option value="${idx + 1}" ${+dob.mes === idx + 1 ? 'selected' : ''}>${pad(idx + 1)} · ${m}</option>`).join('')}
            </select>
            <input name="ano" id="pf-ano" type="number" min="1920" max="2020" value="${dob.ano || ''}" placeholder="Ano" required aria-label="Ano" />
          </div>
        </div>
        <div class="row">
          <label class="field"><span>Sexo</span><select name="sexo" id="pf-sexo" required><option value="" ${!p.sexo ? 'selected' : ''}>Selecione</option><option value="m" ${p.sexo === 'm' ? 'selected' : ''}>Masculino</option><option value="f" ${p.sexo === 'f' ? 'selected' : ''}>Feminino</option></select></label>
          <label class="field"><span>Altura (m)</span><input name="altura_m" id="pf-altura" type="number" step="0.01" min="1.00" max="2.50" value="${alturaM}" placeholder="Ex.: 1.75" required /></label>
          <label class="field"><span>Peso (kg)</span><input name="peso" id="pf-peso" type="number" min="25" max="300" step="0.1" value="${p.peso || ''}" placeholder="Ex.: 72" required /></label>
        </div>
        <label class="field"><span>Nível de atividade</span><select name="atividade" id="pf-atividade" required>
          <option value="" ${!p.atividade ? 'selected' : ''}>Selecione</option>
          ${[[1.2, 'Sedentário (pouco ou nenhum exercício)'], [1.375, 'Leve (1–3 treinos por semana)'], [1.55, 'Moderado (3–5 treinos por semana)'], [1.725, 'Intenso (6–7 treinos por semana)'], [1.9, 'Atleta (treino 2× ao dia)']]
            .map(([val, t]) => `<option value="${val}" ${+p.atividade === val ? 'selected' : ''}>${t}</option>`).join('')}
        </select></label>
        <label class="field"><span>Objetivo</span><select name="objetivo" id="pf-objetivo" required>
          <option value="" ${!p.objetivo ? 'selected' : ''}>Selecione</option>
          <option value="perder" ${p.objetivo === 'perder' ? 'selected' : ''}>Perder peso</option>
          <option value="manter" ${p.objetivo === 'manter' ? 'selected' : ''}>Manter o peso</option>
          <option value="ganhar" ${p.objetivo === 'ganhar' ? 'selected' : ''}>Ganhar massa</option>
        </select></label>
        <button class="btn body" id="profile-save">Salvar perfil</button>
      </form>
    </div>` : `
    <div class="card">
      <h2>Meu perfil</h2>
      <div class="grid-3" style="grid-template-columns:1fr 1fr">
        ${stat('Peso atual', p.peso ? String(p.peso).replace('.', ',') : '—', p.peso ? 'kg' : '')}
        ${stat('Altura', alturaM ? alturaM.replace('.', ',') : '—', alturaM ? 'm' : '')}
        ${stat('Idade', p.idade || '—', p.idade ? 'anos' : '')}
        ${stat('Sexo', sexoLabel, '')}
        ${stat('Objetivo', objetivoLabel, '')}
        ${stat('Atividade', atividadeLabel, '')}
        ${stat('Esporte', p.esporte || 'Não definido', '')}
      </div>
    </div>`;

  // --- Tab 1: RESUMO (Resumo filtrado + Evolução do peso + Histórico de medidas) ---
  const resumoPane = `
  <div class="nutri-summary-grid">
    <div class="card nutri-summary-card">
      <div class="card-head">
        <div class="nutri-summary-title">${ICON.user}<h2>Meu Perfil</h2></div>
        <b class="c-body nutri-summary-pct">${p.peso ? `${String(p.peso).replace('.', ',')} kg` : '—'}</b>
      </div>
      <div class="nutri-summary-meta">
        <div class="m">Altura: <b>${alturaM ? `${alturaM.replace('.', ',')} m` : '—'}</b></div>
        <div class="m">Objetivo: <b>${esc(objetivoLabel)}</b></div>
      </div>
      <div class="nutri-summary-actions">
        <button type="button" class="btn ghost small" data-action="set-medidas-tab" data-id="perfil">Abrir Meu Perfil →</button>
      </div>
    </div>

    <div class="card nutri-summary-card">
      <div class="card-head">
        <div class="nutri-summary-title">${ICON.rulerInline}<h2>IMC & Metas</h2></div>
        <b class="${color || 'c-lime'} nutri-summary-pct">${v ? v.toFixed(1).replace('.', ',') : '—'}</b>
      </div>
      <div class="nutri-summary-meta">
        <div class="m">Calorias: <b>${kcalGoal() ? `${fmt(kcalGoal())} kcal` : '—'}</b></div>
        <div class="m">Água: <b class="c-water">${waterGoal() ? `${(waterGoal() / 1000).toFixed(2).replace('.', ',')} L` : '—'}</b></div>
      </div>
      <div class="nutri-summary-actions">
        <button type="button" class="btn ghost small" data-action="set-medidas-tab" data-id="medidas">Ver Medidas e Metas →</button>
      </div>
    </div>
  </div>

  <div class="card">
    <h2>Evolução do peso</h2>
    ${spark}
  </div>

  <div class="card">
    <h2>Histórico de medidas</h2><p class="sub">Diferenças em relação à medição anterior.${canEditMeasures ? '' : ' Atualizado pelo seu Personal Trainer.'}</p>
    ${ms.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Data</th>${fields.map(f => `<th>${f[1]}</th>`).join('')}${canEditMeasures ? '<th></th>' : ''}</tr></thead>
      <tbody>${ms.map((m, i) => `<tr><td>${parseKey(m.data).toLocaleDateString('pt-BR')}</td>${fields.map(f => cell(m, i, f[0])).join('')}${canEditMeasures ? `<td>${del('del-measure', m.id)}</td>` : ''}</tr>`).join('')}</tbody>
    </table></div>` : '<p class="empty">Nenhuma medida registrada ainda.</p>'}
  </div>`;

  // --- Tab 2: MEU PERFIL ---
  const perfilPane = `${profileCard}`;

  // --- Tab 3: MEDIDAS E METAS (IMC + Metas + Registrar novas medidas) ---
  const medidasMetasPane = `
  <div class="grid-2">
    <div class="card">
      <h2>IMC</h2>
      <div class="card-head" style="align-items:baseline;margin-top:6px"><div class="water-num" style="font-size:2.4rem">${v ? v.toFixed(1).replace('.', ',') : '—'}</div><b class="${color}">${cls}</b></div>
      <div class="bmi-scale">
        <span style="flex:3.5;background:var(--water)"></span><span style="flex:6.5;background:var(--lime)"></span><span style="flex:5;background:var(--body)"></span><span style="flex:10;background:var(--food)"></span>
        ${v ? `<i class="bmi-pin" style="left:${pinPos}%"></i>` : ''}
      </div>
      <div class="bmi-legend"><span>15</span><span>18,5</span><span>25</span><span>30</span><span>40</span></div>
    </div>
    <div class="card">
      <h2>Suas metas</h2><p class="sub">${alturaM && p.peso && p.idade ? `Calculadas automaticamente (${alturaM.replace('.', ',')} m · ${p.peso} kg · ${p.idade} anos)` : 'Preencha peso, altura e nascimento para calcular automaticamente.'}</p>
      <div class="grid-3" style="grid-template-columns:1fr 1fr">
        ${stat('Calorias/dia', kcalGoal() ? fmt(kcalGoal()) : '—', kcalGoal() ? 'kcal' : '')}${stat('Água/dia', waterGoal() ? (waterGoal() / 1000).toFixed(2).replace('.', ',') : '—', waterGoal() ? 'L' : '')}
        ${stat('Proteína/dia', proteinGoal() || '—', proteinGoal() ? 'g' : '')}${stat('Cintura/quadril', rcq)}
      </div>
    </div>
  </div>

  ${canEditMeasures ? `
  <div class="card">
    <h2>Registrar medidas</h2><p class="sub">Meça sempre no mesmo horário, de preferência em jejum.</p>
    <form class="form" data-form="measure" id="measure-form">
      <label class="field"><span>Data</span><input name="data" id="ms-data" type="date" value="${dkey()}" max="${dkey()}" required /></label>
      <div class="row">${fields.map(([f, l, u]) => `<label class="field"><span>${l} (${u})</span><input name="${f}" id="ms-${f}" type="number" step="0.1" min="0" max="400" placeholder="—" /></label>`).join('')}</div>
      <button class="btn body" id="measure-save">Salvar medidas</button>
    </form>
  </div>` : ''}`;

  const activeMTab = ['resumo', 'perfil', 'medidas'].includes(medidasTab) ? medidasTab : 'resumo';
  const activeMIdx = ['resumo', 'perfil', 'medidas'].indexOf(activeMTab);

  return `
  <div class="top-tabs" id="medidas-top-tabs" role="tablist" aria-label="Abas de Medidas">
    <button type="button" class="top-tab ${activeMTab === 'resumo' ? 'active' : ''}" data-action="set-medidas-tab" data-id="resumo">Resumo</button>
    <button type="button" class="top-tab ${activeMTab === 'perfil' ? 'active' : ''}" data-action="set-medidas-tab" data-id="perfil">${ICON.user}<span>Meu Perfil</span></button>
    <button type="button" class="top-tab ${activeMTab === 'medidas' ? 'active' : ''}" data-action="set-medidas-tab" data-id="medidas">${ICON.rulerInline}<span>Medidas e Metas</span></button>
  </div>
  <div class="swipe-viewport" data-swipe-group="medidas" data-swipe-count="3" data-swipe-index="${activeMIdx}">
    <div class="swipe-track" id="medidas-swipe-track" style="width:300%;transform:translate3d(-${activeMIdx * 33.333333}%,0,0)">
      <div class="swipe-pane" style="width:33.333333%">${resumoPane}</div>
      <div class="swipe-pane" style="width:33.333333%">${perfilPane}</div>
      <div class="swipe-pane" style="width:33.333333%">${medidasMetasPane}</div>
    </div>
  </div>`;
}

/* ---------- Autenticação, Roteamento e Proteção RBAC (/admin vs /app) ---------- */
async function enterAppWithUser(email, stateData, userId = null) {
  currentUserEmail = email.toLowerCase().trim();
  S = hydrateState(stateData || loadUserState(currentUserEmail));
  currentUserId = userId || S.profile.id || currentUserEmail;
  S.profile.id = currentUserId;
  S.profile.email = currentUserEmail;

  localStorage.setItem(SESSION_KEY, JSON.stringify({ email: currentUserEmail, id: currentUserId }));
  saveLocalState();

  const userRoles = getUserRoles(S.profile);
  S.profile.roles = userRoles;
  S.profile.role = getPrimaryRole(userRoles);
  if (isRealAdmin() || canManageStudents(userRoles)) {
    await fetchAllProfilesForAdminOrTrainer();
  }

  $('#auth-gate').style.display = 'none';

  if (isRealAdmin()) {
    currentArea = 'admin';
    adminRoute = 'users';
    location.hash = '#/admin/users';
  } else {
    currentArea = 'app';
    route = 'inicio';
    location.hash = '#/app/inicio';
  }

  render(true);
  scheduleExactWaterTimer(false);
  checkPeriodicNotifications();
}

async function logoutUser() {
  if (sb) {
    try { await sb.auth.signOut(); } catch (e) { /* ignora */ }
  }
  currentUserEmail = null;
  currentUserId = null;
  activeExecution = null;
  editingStudentId = null;
  editingStudentSection = null;
  editingSportId = null;
  settingsDropdownOpen = false;
  localStorage.removeItem(SESSION_KEY);
  $('#app-shell').style.display = 'none';
  $('#admin-shell').style.display = 'none';
  $('#auth-gate').style.display = 'flex';
  const errEl = $('#login-error');
  if (errEl) errEl.textContent = '';
}

/* ---------- Renderização e Guardião de Rotas (RBAC) ---------- */
const RENDER = {
  inicio: renderInicio,
  treinos: renderTreinos,
  nutricao: renderNutricao,
  medidas: renderMedidas,
  protocolos: renderProtocolos,
  configuracoes: renderConfiguracoes,
};

const ADMIN_RENDER = {
  users: renderAdminUsers,
  catalog: renderAdminCatalog,
  sports: renderAdminSports,
  foods: renderAdminFoods,
  ai: renderAdminAi,
  configuracoes: renderConfiguracoes,
};

function render(animate = false) {
  if (!currentUserEmail) {
    $('#app-shell').style.display = 'none';
    $('#admin-shell').style.display = 'none';
    $('#auth-gate').style.display = 'flex';
    return;
  }

  const effRoles = getEffectiveRoles();
  const displayName = S.profile.nome || currentUserEmail.split('@')[0];

  if (currentArea === 'admin' && !isRealAdmin()) {
    currentArea = 'app';
    route = 'inicio';
    location.hash = '#/app/inicio';
    toast('Acesso negado: a rota /admin é restrita a administradores.');
  }

  if (currentArea === 'app' && route === 'protocolos' && !canAccessProtocols(effRoles)) {
    route = 'inicio';
    location.hash = '#/app/inicio';
    toast('Acesso restrito a Personal Trainers e Técnicos.');
  }

  $('#auth-gate').style.display = 'none';

  // Visão 1: PAINEL ADMINISTRATIVO (/admin — agora com barra lateral)
  if (currentArea === 'admin') {
    $('#app-shell').style.display = 'none';
    $('#admin-shell').style.display = '';

    $('#admin-page-title').textContent = ADMIN_TITLES[adminRoute] || ADMIN_TITLES.users;
    const adminSettingsBtn = $('#admin-settings-btn');
    if (adminSettingsBtn) {
      adminSettingsBtn.classList.toggle('active', adminRoute === 'configuracoes' || settingsDropdownOpen);
    }

    $$('.admin-nav-link').forEach(a => a.classList.toggle('active', a.dataset.adminRoute === adminRoute));
    const el = $('#admin-screen-content');
    el.innerHTML = (ADMIN_RENDER[adminRoute] || ADMIN_RENDER.users)();
    syncSettingsDropdownUI();
    return;
  }

  // Visão 2: APLICATIVO PRINCIPAL (/app)
  $('#admin-shell').style.display = 'none';
  $('#app-shell').style.display = '';

  // Protocolos: Personal ('trainer') ou Técnico ('coach')
  const navProtocolos = $('#nav-protocolos');
  if (navProtocolos) navProtocolos.style.display = canAccessProtocols(effRoles) ? '' : 'none';

  const topProfile = $('#topbar-profile');
  const topRightProfile = $('#topbar-right-profile');
  const topScore = $('#topbar-score');
  const sc = score();
  const studentLayout = isPureStudent(effRoles);

  if (studentLayout) {
    // Cargo Aluno: topo esquerdo mostra o nome do Treinador; topo direito mostra o nome/avatar do Usuário (no lugar de Configurações e pts hoje)
    let trainerDisplay = S.profile.trainerName || '';
    if (!trainerDisplay && S.profile.trainer_id) {
      const tr = allProfilesList.find(u => String(u.id) === String(S.profile.trainer_id));
      if (tr) trainerDisplay = tr.nome || tr.email || '';
    }
    if (topProfile) {
      topProfile.removeAttribute('data-action');
      topProfile.className = 'topbar-trainer-badge';
      topProfile.title = trainerDisplay ? `Treinador: ${trainerDisplay}` : 'Sem treinador vinculado';
      topProfile.innerHTML = `${ICON.users}<span>Treinador:</span> <b>${esc(trainerDisplay || 'Não vinculado')}</b>`;
    }
    if (topRightProfile) {
      topRightProfile.style.display = 'inline-flex';
      topRightProfile.innerHTML = `${renderAvatarHtml(false)}<span class="topbar-user-name">${esc(displayName)}</span>`;
    }
    if (topScore) {
      topScore.style.display = 'none';
    }
  } else {
    if (topProfile) {
      topProfile.setAttribute('data-action', 'open-profile-card');
      topProfile.className = 'topbar-profile';
      topProfile.title = 'Ver perfil do usuário';
      topProfile.innerHTML = `${renderAvatarHtml(false)}<span class="topbar-user-name">${esc(displayName)}</span>`;
    }
    if (topRightProfile) {
      topRightProfile.style.display = 'none';
      topRightProfile.innerHTML = '';
    }
    if (topScore) {
      topScore.style.display = '';
      topScore.innerHTML = `${ring(sc.total / 100, 34, 5, 'var(--lime)')}<b>${sc.total}</b><span>pts hoje</span>`;
    }
  }

  const dt = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#today-label').textContent = dt.charAt(0).toUpperCase() + dt.slice(1);
  $('#page-title').textContent = TITLES[route] || TITLES.inicio;

  const settingsBtn = $('#topbar-settings-btn');
  if (settingsBtn) settingsBtn.classList.toggle('active', route === 'configuracoes' || settingsDropdownOpen);

  renderAlertBanners();

  $$('.app-nav-link').forEach(a => a.classList.toggle('active', a.dataset.route === route));
  $$('.screen', $('#app-shell')).forEach(s => s.classList.toggle('active', s.dataset.screen === route));

  const el = $(`#screen-${route}`);
  if (el) {
    el.innerHTML = (RENDER[route] || RENDER.inicio)();
    if (animate) {
      el.classList.add('enter');
      setTimeout(() => el.classList.remove('enter'), 1100);
    }
  }
  syncSettingsDropdownUI();
}

function go() {
  const rawHash = location.hash.slice(1);

  if (rawHash.startsWith('/admin')) {
    if (!isRealAdmin()) {
      currentArea = 'app';
      route = 'inicio';
      location.hash = '#/app/inicio';
      if (currentUserEmail) {
        toast('Rota /admin bloqueada: você não possui permissão de administrador.');
        render(true);
      }
      return;
    }
    resetAlunosViewState();
    currentArea = 'admin';
    const sub = rawHash.replace('/admin', '').replace(/^\/+/, '') || 'users';
    adminRoute = ADMIN_RENDER[sub] ? sub : 'users';
  } else {
    currentArea = 'app';
    let sub = rawHash.replace(/^\/?app\/?/, '').replace(/^\/+/, '') || 'inicio';
    // Redireciona rotas antigas agua/calorias para a área unificada nutricao e alunos para inicio
    if (sub === 'agua' || sub === 'calorias') {
      nutriTab = sub;
      sub = 'nutricao';
    } else if (sub === 'nutricao' && route !== 'nutricao') {
      nutriTab = 'resumo';
    } else if (sub === 'alunos') {
      sub = 'inicio';
    }
    const nextRoute = RENDER[sub] ? sub : 'inicio';
    // Ao sair da aba Início para qualquer outra, fecha todas as janelas abertas de alunos/turmas
    if (route === 'inicio' && nextRoute !== 'inicio') {
      resetAlunosViewState();
    }
    if (nextRoute !== 'configuracoes') {
      previousRouteBeforeSettings = nextRoute;
      settingsTab = null;
    }
    route = nextRoute;
  }

  if (currentUserEmail) {
    render(true);
    window.scrollTo({ top: 0 });
  }
}

function commit(msg) { save(); render(); if (msg) toast(msg); }

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ---------- Geração de Ficha Inteligente (Personal + Alunos + Canal de Prompt) ---------- */
const FALLBACK_EXERCISE_BANK = {
  peito: ['Supino reto com barra', 'Supino inclinado com halteres', 'Crucifixo na máquina (Peck Deck)', 'Crossover polia alta', 'Flexão de braço'],
  triceps: ['Tríceps corda na polia', 'Tríceps testa com barra W', 'Tríceps francês com halter', 'Mergulho em paralelas'],
  costas: ['Puxada frontal na polia', 'Remada curvada com barra', 'Remada baixa no triângulo', 'Serrote unilateral com halter', 'Pulldown na polia'],
  biceps: ['Rosca direta com barra', 'Rosca alternada com halteres', 'Rosca martelo', 'Rosca Scott'],
  pernas: ['Agachamento livre', 'Leg Press 45°', 'Cadeira extensora', 'Mesa flexora', 'Stiff com barra', 'Elevação pélvica', 'Panturrilha em pé'],
  ombros: ['Desenvolvimento com halteres', 'Elevação lateral com halteres', 'Elevação frontal', 'Crucifixo inverso (posterior de ombro)'],
  abdomen: ['Prancha isométrica', 'Abdominal infra na paralela', 'Abdominal crunch na polia', 'Rotação russa'],
};

async function generateWorkoutFromCatalog(input = 'Peito e Tríceps') {
  const opts = typeof input === 'string' ? { foco: input } : (input || {});
  const focoDesejado = (opts.foco || 'Peito e Tríceps').trim();
  const targetUserId = opts.targetUserId ? String(opts.targetUserId) : '';
  const targetStudentName = opts.targetStudentName || '';
  const isForStudent = Boolean(targetUserId && targetUserId !== String(currentUserId));
  const maxEx = Math.max(3, Math.min(12, Number(opts.qtd) || Number(aiSettings.max_exercicios_por_treino) || 5));
  const promptText = String(opts.prompt != null ? opts.prompt : (S.profile.trainerAiPrompt || '')).trim();
  const promptLower = promptText.toLowerCase();

  // Salva o prompt personalizado do Personal caso tenha sido alterado
  if (opts.prompt != null && promptText !== (S.profile.trainerAiPrompt || '')) {
    S.profile.trainerAiPrompt = promptText;
    saveLocalState();
    syncProfileToSupabase();
  }

  const stProfile = isForStudent
    ? allProfilesList.find(u => String(u.id) === targetUserId)
    : S.profile;

  // Mapeia grupos musculares desejados pelo foco e/ou prompt
  const combined = `${focoDesejado} ${promptLower}`.toLowerCase();
  const desiredGroups = [];
  if (/peito|push|empurrar|upper|superior|full/.test(combined)) desiredGroups.push('peito');
  if (/costas|dorsal|pull|puxar|upper|superior|full/.test(combined)) desiredGroups.push('costas');
  if (/perna|quadr|post|glute|lower|inferior|full/.test(combined)) desiredGroups.push('pernas');
  if (/ombro|deltoid|push|empurrar|upper|superior|full/.test(combined)) desiredGroups.push('ombros');
  if (/tricep|push|empurrar|braç/.test(combined)) desiredGroups.push('triceps');
  if (/bicep|pull|puxar|braç/.test(combined)) desiredGroups.push('biceps');
  if (/abdom|core|condicion/.test(combined)) desiredGroups.push('abdomen');
  if (!desiredGroups.length) desiredGroups.push('peito', 'costas', 'pernas');

  // Reúne exercícios do catálogo que batem com os grupos + complementa com banco clássico
  const seen = new Set();
  let pool = [];
  const addUnique = nome => {
    const k = String(nome || '').trim().toLowerCase();
    if (!k || seen.has(k)) return;
    // Respeita restrições do prompt (ex.: "evitar lombar" / "sem agachamento")
    if (/evitar lombar|sem lombar/.test(promptLower) && /stiff|remada curvada|levantamento terra/i.test(nome)) return;
    if (/evitar joelho|sem joelho/.test(promptLower) && /agachamento livre|afundo/i.test(nome)) return;
    seen.add(k);
    pool.push(nome.trim());
  };

  for (const ex of catalogExercises) {
    const g = String(ex.grupo_muscular || '').toLowerCase();
    const n = String(ex.nome || '').toLowerCase();
    if (desiredGroups.some(dg => g.includes(dg) || n.includes(dg))) {
      addUnique(ex.nome);
    }
  }
  for (const dg of desiredGroups) {
    (FALLBACK_EXERCISE_BANK[dg] || []).forEach(addUnique);
  }
  if (pool.length < maxEx) {
    Object.values(FALLBACK_EXERCISE_BANK).flat().forEach(addUnique);
  }

  // Interpreta diretrizes de volume/repetições do Prompt do Personal + objetivo do aluno
  let defaultReps = stProfile?.objetivo === 'ganhar' ? '8-10' : stProfile?.objetivo === 'perder' ? '12-15' : '10-12';
  let baseSeries = 3;
  if (/força|forca|carga alta/.test(promptLower)) { defaultReps = '5-8'; baseSeries = 4; }
  else if (/resistência|resistencia|emagrec|metab/.test(promptLower)) { defaultReps = '12-15'; baseSeries = 3; }
  else if (/hipertrofia/.test(promptLower)) { defaultReps = '8-12'; baseSeries = 4; }
  if (/iniciante|adapt/.test(promptLower)) { baseSeries = 3; defaultReps = '12-15'; }

  const chosen = pool.slice(0, maxEx).map((nome, idx) => ({
    nome,
    series: idx === 0 && baseSeries < 4 ? 4 : baseSeries,
    reps: defaultReps,
    carga: '',
  }));

  const newW = {
    id: uid(),
    user_id: isForStudent ? targetUserId : currentUserId,
    trainer_id: isForStudent ? currentUserId : null,
    nome: `Treino IA · ${focoDesejado}`,
    foco: focoDesejado,
    gerado_por_ia: true,
    exercicios: chosen,
  };

  const dbUserId = isForStudent ? targetUserId : currentUserId;
  const targetList = isForStudent ? (studentWorkoutsMap[targetUserId] ||= []) : S.workouts;

  if (sb && dbUserId && String(dbUserId).length > 10) {
    try {
      const { data: wRow } = await sb.from('workouts').insert({
        user_id: dbUserId,
        trainer_id: isForStudent ? currentUserId : null,
        nome: newW.nome,
        foco: newW.foco,
        gerado_por_ia: true,
        ordem: targetList.length + 1,
      }).select().single();

      if (wRow) {
        newW.id = wRow.id;
        await sb.from('workout_exercises').insert(
          chosen.map((ex, i) => ({
            workout_id: wRow.id,
            nome: ex.nome,
            series: ex.series,
            reps: ex.reps,
            carga: ex.carga,
            ordem: i + 1,
          }))
        );
      }
    } catch (e) { /* continua local */ }
  }

  targetList.push(newW);
  if (isForStudent) {
    if (stProfile?.email) {
      const localSt = loadUserState(stProfile.email);
      localSt.workouts = targetList;
      localStorage.setItem(userStorageKey(stProfile.email), JSON.stringify(localSt));
    }
    render();
    toast(`"${newW.nome}" gerado para ${targetStudentName || stProfile?.nome || 'o aluno'}.`);
  } else {
    commit(`"${newW.nome}" gerado com sucesso.`);
  }
}

/* ---------- Ações ---------- */
const ACTIONS = {
  'logout': () => logoutUser(),
  'enable-notifications': () => requestNotificationPermission(),
  'go-goal-target': id => {
    settingsDropdownOpen = false;
    if (id === 'treino') {
      myTrainingTab = 'resumo';
      route = 'treinos';
      location.hash = '#/app/treinos';
      render(true);
      return;
    }
    if (id === 'agua') {
      nutriTab = 'agua';
      route = 'nutricao';
      location.hash = '#/app/nutricao';
      render(true);
      return;
    }
    if (id === 'alimentacao') {
      nutriTab = 'calorias';
      route = 'nutricao';
      location.hash = '#/app/nutricao';
      render(true);
      return;
    }
  },
  'set-inicio-pro-tab': id => {
    const order = activeInicioProTabs.length ? activeInicioProTabs : ['pessoal'];
    const valid = order.includes(id) ? id : order[0];
    inicioProTab = valid;
    const idx = order.indexOf(valid);
    if (!setSwipeGroupSmooth('inicio-pro', idx)) {
      render();
    }
  },
  'go-nav-shortcut': id => {
    settingsDropdownOpen = false;
    const target = RENDER[id] ? id : 'inicio';
    if (route === 'inicio' && target !== 'inicio') resetAlunosViewState();
    route = target;
    location.hash = `#/app/${target}`;
    render(true);
  },
  'open-student-from-home': (id, btn) => {
    if (!canManageStudents()) return;
    const sec = btn?.dataset?.section || 'dados';
    settingsDropdownOpen = false;
    editingClassWorkoutsId = null;
    editingStudentId = String(id);
    editingStudentSection = sec;
    studentTrainingTab = canManagePhysicalStudentWorkouts() ? 'fisico' : 'esportivo';
    route = 'inicio';
    location.hash = '#/app/inicio';
    render(true);
    window.scrollTo({ top: 0 });
  },
  'open-class-from-home': id => {
    if (!canManageClasses()) return;
    settingsDropdownOpen = false;
    editingStudentId = null;
    editingStudentSection = null;
    editingClassWorkoutsId = String(id);
    classStudentsExpanded = false;
    classTabMenuOpen = false;
    const tabs = getClassTabs(id);
    selectedClassWorkoutId = tabs[0] ? String(tabs[0].id) : '';
    route = 'inicio';
    location.hash = '#/app/inicio';
    render(true);
    window.scrollTo({ top: 0 });
  },
  'switch-to-app-view': async id => {
    if (isRealAdmin()) {
      const chosen = APP_PREVIEWABLE_ROLES.includes(id) ? id : 'user';
      adminPreviewRole = chosen;
      adminPreviewRoles = [chosen];
      if (canManageStudents(adminPreviewRoles)) {
        await fetchAllProfilesForAdminOrTrainer();
      }
    }
    resetAlunosViewState();
    settingsDropdownOpen = false;
    currentArea = 'app';
    route = 'inicio';
    location.hash = '#/app/inicio';
    render(true);
    if (isRealAdmin()) {
      toast(`Visualizando como ${formatRolesLabels(adminPreviewRoles)}`);
    }
  },
  'toggle-admin-preview-role': async () => {
    if (!isRealAdmin()) return;
    adminPreviewRole = adminPreviewRole === 'trainer' ? 'user' : 'trainer';
    adminPreviewRoles = [adminPreviewRole];
    resetAlunosViewState();
    if (canManageStudents(adminPreviewRoles)) {
      await fetchAllProfilesForAdminOrTrainer();
    } else if (route === 'protocolos') {
      route = 'inicio';
      location.hash = '#/app/inicio';
    }
    settingsDropdownOpen = false;
    render(true);
    toast(`Alternado para visão de ${formatRolesLabels(adminPreviewRoles)}`);
  },
  'open-settings': () => {
    settingsDropdownOpen = !settingsDropdownOpen;
    syncSettingsDropdownUI();
  },
  'open-admin-settings': () => {
    if (!isRealAdmin()) return;
    settingsDropdownOpen = !settingsDropdownOpen;
    syncSettingsDropdownUI();
  },
  'open-settings-section': id => {
    const validTabs = ['conta', 'lembretes', 'treinos', 'nutricao', 'financeiro', 'admin'];
    const tab = validTabs.includes(id) ? id : 'conta';
    settingsDropdownOpen = false;
    settingsTab = tab;
    if (currentArea === 'admin') {
      if (adminRoute && adminRoute !== 'configuracoes') {
        previousAdminRouteBeforeSettings = adminRoute;
      }
      adminRoute = 'configuracoes';
      location.hash = '#/admin/configuracoes';
    } else {
      if (route && route !== 'configuracoes') {
        previousRouteBeforeSettings = route;
      }
      currentArea = 'app';
      route = 'configuracoes';
      location.hash = '#/app/configuracoes';
    }
    render(true);
  },
  'close-settings-page': () => {
    settingsDropdownOpen = false;
    if (currentArea === 'admin') {
      const target = previousAdminRouteBeforeSettings && previousAdminRouteBeforeSettings !== 'configuracoes'
        ? previousAdminRouteBeforeSettings
        : 'users';
      adminRoute = target;
      location.hash = `#/admin/${target}`;
      render(true);
      return;
    }
    const target = previousRouteBeforeSettings && previousRouteBeforeSettings !== 'configuracoes'
      ? previousRouteBeforeSettings
      : 'inicio';
    route = target;
    location.hash = `#/app/${target}`;
    render(true);
  },
  'set-settings-tab': id => {
    settingsTab = ['treinos', 'nutricao', 'lembretes', 'conta', 'financeiro', 'admin'].includes(id) ? id : 'conta';
    render();
  },
  'set-auth-mode': id => {
    setAuthMode(id);
  },
  'open-invite-modal': async () => {
    if (!canManageStudents()) return toast('Apenas profissionais podem gerar convites.');
    await openInviteStudentDialog();
  },
  'regenerate-invite-link': async () => {
    if (!canManageStudents()) return toast('Apenas profissionais podem gerar convites.');
    await openInviteStudentDialog();
  },
  'close-invite-dialog': () => {
    $('#invite-student-dialog')?.close();
  },
  'copy-text': async id => {
    const text = String(id || '').trim();
    if (!text) return toast('Nada para copiar.');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      toast('Copiado para a área de transferência!');
    } catch (e) {
      toast('Não foi possível copiar automaticamente.');
    }
  },
  'renew-student-plan': async id => {
    if (!canManageStudents()) return toast('Apenas profissionais podem renovar mensalidades.');
    const st = allProfilesList.find(u => String(u.id) === String(id));
    if (!st) return toast('Aluno não encontrado.');
    const todayStr = dkey();
    const currDue = st.plan_due_date || st.notifications?.planDueDate || '';
    const baseDate = (currDue && currDue >= todayStr) ? currDue : todayStr;
    const nextDue = addDaysToDateStr(baseDate, 30);
    const mergedNotif = { ...(st.notifications || {}), planDueDate: nextDue };

    if (sb && String(st.id).length > 10) {
      try {
        const { error } = await sb.from('profiles').update({
          plan_due_date: nextDue,
          last_billing_notified_day: null,
          notifications: mergedNotif,
        }).eq('id', st.id);
        if (error && /column|schema cache/i.test(error.message || '')) {
          await sb.from('profiles').update({ notifications: mergedNotif }).eq('id', st.id);
        }
      } catch (e) { /* salva local */ }
    }

    st.plan_due_date = nextDue;
    st.last_billing_notified_day = null;
    st.notifications = mergedNotif;
    if (st.email) {
      const localSt = loadUserState(st.email);
      localSt.profile.planDueDate = nextDue;
      localStorage.setItem(userStorageKey(st.email), JSON.stringify(localSt));
    }
    render();
    toast(`Mensalidade renovada até ${formatDateBR(nextDue)}`);
  },
  'reset-water-goal': async () => {
    if (!hasStudentPermission('canEditWaterGoal')) {
      return toast('Apenas seu Personal Trainer pode alterar a meta de água.');
    }
    S.profile.waterGoalCustom = null;
    commit('Meta de água restaurada para o cálculo automático');
  },
  'toggle-new-class-form': () => {
    showNewClassForm = !showNewClassForm;
    if (!showNewClassForm) editingClassId = null;
    render();
  },
  'edit-class': id => {
    editingClassWorkoutsId = null;
    editingClassId = String(id);
    showNewClassForm = true;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  'del-class': async id => {
    const cls = trainerClasses.find(c => String(c.id) === String(id));
    if (!cls || !confirm(`Excluir a turma "${cls.nome}"?`)) return;
    if (sb && currentUserId) {
      try { await sb.from('training_classes').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    saveLocalClasses(trainerClasses.filter(c => String(c.id) !== String(id)));
    if (String(editingClassWorkoutsId) === String(id)) {
      editingClassWorkoutsId = null;
    }
    if (String(editingClassId) === String(id)) {
      editingClassId = null;
      showNewClassForm = false;
    }
    render();
    toast(`Turma "${cls.nome}" excluída`);
  },
  'set-student-training-tab': id => {
    studentTrainingTab = ['resumo', 'fisico', 'esportivo'].includes(id) ? id : 'resumo';
    render();
  },
  'set-my-training-tab': id => {
    const valid = ['resumo', 'fisico', 'esportivo'].includes(id) ? id : 'resumo';
    myTrainingTab = valid;
    const idx = ['resumo', 'fisico', 'esportivo'].indexOf(valid);
    if (!setSwipeGroupSmooth('my-training', idx)) {
      render();
    }
  },
  'set-medidas-tab': id => {
    const valid = ['resumo', 'perfil', 'medidas'].includes(id) ? id : 'resumo';
    medidasTab = valid;
    const idx = ['resumo', 'perfil', 'medidas'].indexOf(valid);
    if (!setSwipeGroupSmooth('medidas', idx)) {
      render();
    }
  },
  'toggle-protocol-collapse': id => {
    const key = String(id || '');
    if (!key) return;
    if (collapsedProtocols.has(key)) collapsedProtocols.delete(key);
    else collapsedProtocols.add(key);
    render();
  },
  'new-my-sport-workout': () => {
    if (!canManageOwnSportWorkouts()) return toast('Você não tem permissão para criar treinos esportivos.');
    openSportWorkoutDialog(null, currentUserId || '__self__', '', S.profile.esporte || '');
  },
  'del-my-sport-workout': async id => {
    if (!canManageOwnSportWorkouts()) return toast('Você não tem permissão para excluir treinos esportivos.');
    const list = Array.isArray(S.sportWorkouts) ? S.sportWorkouts : [];
    const sw = list.find(x => String(x.id) === String(id));
    if (!sw || !confirm(`Excluir o treino esportivo "${sw.nome}"?`)) return;
    S.sportWorkouts = list.filter(x => String(x.id) !== String(id));
    if (sb && String(id).length > 10) {
      try { await sb.from('sport_workouts').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    commit('Treino esportivo excluído');
  },
  'new-sport-workout-template': () => {
    if (!isRealAdmin() && !canManageSportStudentWorkouts()) return toast('Permissão negada.');
    openSportWorkoutDialog(null, '', '', '');
  },
  'new-student-sport-workout': (id, btn) => {
    if (!canManageSportStudentWorkouts()) return toast('Apenas o Técnico pode criar treinos esportivos para alunos.');
    openSportWorkoutDialog(null, id, btn.dataset.name || '', btn.dataset.sport || '');
  },
  'edit-sport-workout': id => {
    const sw = sportWorkoutsCatalog.find(x => String(x.id) === String(id));
    if (!sw) return toast('Modelo esportivo não encontrado.');
    openSportWorkoutDialog(sw, '', '', sw.esporte || '');
  },
  'edit-student-sport-workout': (id, btn) => {
    if (!canManageSportStudentWorkouts()) return toast('Apenas o Técnico pode editar treinos esportivos de alunos.');
    const studentId = btn.dataset.studentId;
    const list = studentSportWorkoutsMap[String(studentId)] || [];
    const sw = list.find(x => String(x.id) === String(id));
    if (!sw) return toast('Treino esportivo não encontrado.');
    openSportWorkoutDialog(sw, studentId, btn.dataset.studentName || '', sw.esporte || '');
  },
  'del-sport-workout': async id => {
    const sw = sportWorkoutsCatalog.find(x => String(x.id) === String(id));
    if (!sw || !confirm(`Excluir o modelo esportivo "${sw.nome}"?`)) return;
    if (sb) {
      try { await sb.from('sport_workouts').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    saveLocalSportWorkouts(sportWorkoutsCatalog.filter(x => String(x.id) !== String(id)));
    render();
    toast('Modelo esportivo excluído');
  },
  'del-student-sport-workout': async (id, btn) => {
    if (!canManageSportStudentWorkouts()) return toast('Apenas o Técnico pode excluir treinos esportivos de alunos.');
    const studentId = btn.dataset.studentId;
    const list = studentSportWorkoutsMap[String(studentId)] || [];
    const sw = list.find(x => String(x.id) === String(id));
    if (!sw || !confirm(`Excluir o treino esportivo "${sw.nome}" deste aluno?`)) return;
    if (sb) {
      try { await sb.from('sport_workouts').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    const nextList = list.filter(x => String(x.id) !== String(id));
    studentSportWorkoutsMap[String(studentId)] = nextList;
    const stProfile = allProfilesList.find(u => String(u.id) === String(studentId));
    if (stProfile?.email) {
      const localSt = loadUserState(stProfile.email);
      localSt.sportWorkouts = nextList;
      localStorage.setItem(userStorageKey(stProfile.email), JSON.stringify(localSt));
    }
    render();
    toast('Treino esportivo excluído');
  },
  'apply-sport-template': async (id, btn) => {
    if (!canManageSportStudentWorkouts()) return toast('Apenas o Técnico pode aplicar treinos esportivos.');
    const studentId = btn.dataset.studentId;
    const tpl = sportWorkoutsCatalog.find(x => String(x.id) === String(id));
    if (!tpl || !studentId) return;
    const copy = {
      id: uid(),
      esporte: tpl.esporte || '',
      user_id: studentId,
      trainer_id: currentUserId,
      nome: tpl.nome,
      foco: tpl.foco || '',
      descricao: tpl.descricao || '',
      itens: structuredClone(tpl.itens || []),
    };
    if (sb) {
      try {
        const { data } = await sb.from('sport_workouts').insert({
          esporte: copy.esporte,
          user_id: studentId,
          trainer_id: currentUserId,
          nome: copy.nome,
          foco: copy.foco,
          descricao: copy.descricao,
          itens: copy.itens,
          ordem: (studentSportWorkoutsMap[String(studentId)] || []).length + 1,
        }).select().single();
        if (data?.id) copy.id = data.id;
      } catch (e) { /* salva local */ }
    }
    const list = (studentSportWorkoutsMap[String(studentId)] ||= []);
    list.push(copy);
    const stProfile = allProfilesList.find(u => String(u.id) === String(studentId));
    if (stProfile?.email) {
      const localSt = loadUserState(stProfile.email);
      localSt.sportWorkouts = list;
      localStorage.setItem(userStorageKey(stProfile.email), JSON.stringify(localSt));
    }
    render();
    toast(`Treino "${copy.nome}" aplicado ao aluno`);
  },
  'add-sw-row': () => addSwRow(),
  'close-sport-dialog': () => $('#sport-workout-dialog')?.close(),
  'set-nutri-tab': id => {
    setNutriTabSmooth(['resumo', 'agua', 'calorias'].includes(id) ? id : 'resumo');
  },
  'open-profile-card': () => {
    const box = $('#profile-card-content');
    const dlg = $('#profile-card-dialog');
    if (!box || !dlg) return;
    const displayName = S.profile.nome || currentUserEmail.split('@')[0];
    const effRoles = getEffectiveRoles();
    box.innerHTML = `
      ${renderAvatarHtml('xl')}
      <div class="profile-clipboard-name">${esc(displayName)}</div>
      <div class="profile-clipboard-email">${esc(currentUserEmail)}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:4px">
        ${effRoles.map(r => `<span class="role-chip ${esc(r)}">${esc(ROLE_LABELS[r] || r)}</span>`).join('')}
      </div>`;
    dlg.showModal();
  },
  'close-profile-card': () => {
    $('#profile-card-dialog')?.close();
  },
  'open-student-editor': id => {
    if (!canManageStudents()) return toast('Apenas profissionais autorizados podem editar alunos.');
    editingClassWorkoutsId = null;
    editingStudentId = String(id);
    editingStudentSection = 'dados'; // sempre abre direto na Top Tab Dados
    studentTrainingTab = 'fisico';
    render();
    window.scrollTo({ top: 0 });
  },
  'close-student-editor': () => {
    editingStudentId = null;
    editingStudentSection = 'dados';
    render();
  },
  'set-student-section': id => {
    const order = activeStudentEditorSections.length ? activeStudentEditorSections : ['dados', 'medidas', 'treinos', 'permissoes'];
    const valid = order.includes(id) ? id : order[0];
    editingStudentSection = valid;
    const idx = order.indexOf(valid);
    if (!setSwipeGroupSmooth('student-editor', idx)) {
      render();
    }
  },
  'edit-sport': id => {
    if (S.profile.role !== 'admin') return toast('Apenas administradores podem editar esportes.');
    editingSportId = String(id);
    render();
    window.scrollTo({ top: 0 });
  },
  'cancel-edit-sport': () => {
    editingSportId = null;
    render();
  },
  'del-sport': async id => {
    if (S.profile.role !== 'admin') return toast('Apenas administradores podem remover esportes.');
    const sp = sportsList.find(x => String(x.id) === String(id));
    if (!sp || !confirm(`Remover o esporte "${sp.nome}" do catálogo?`)) return;
    if (sb) {
      try { await sb.from('sports_catalog').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    saveLocalSports(sportsList.filter(x => String(x.id) !== String(id)));
    if (String(editingSportId) === String(id)) editingSportId = null;
    render();
    toast(`Esporte "${sp.nome}" removido`);
  },
  'del-student-measure': async (id, btn) => {
    if (!canManageStudents()) return toast('Apenas Personal Trainers e Nutricionistas podem remover medidas de alunos.');
    const studentId = btn.dataset.studentId;
    if (sb && currentUserId) {
      try { await sb.from('body_measurements').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    const list = (studentMeasuresMap[String(studentId)] || []).filter(x => String(x.id) !== String(id));
    studentMeasuresMap[String(studentId)] = list;
    const stProfile = allProfilesList.find(u => String(u.id) === String(studentId));
    if (stProfile?.email) {
      const localSt = loadUserState(stProfile.email);
      localSt.measures = list;
      localStorage.setItem(userStorageKey(stProfile.email), JSON.stringify(localSt));
    }
    render();
    toast('Medida do aluno removida');
  },
  'remove-meal-time': async id => {
    S.notifications.mealTimes = (S.notifications.mealTimes || []).filter(t => String(t) !== String(id));
    await syncAlarmPushSettingsToSupabase({ ensureSubscription: false });
    commit(`Horário ${id} removido`);
  },
  'remove-avatar': () => {
    S.profile.avatarUrl = '';
    commit('Foto de perfil removida');
  },
  'switch-to-admin-view': () => {
    if (!isRealAdmin()) {
      toast('Apenas usuários com função "admin" podem acessar /admin.');
      return;
    }
    settingsDropdownOpen = false;
    currentArea = 'admin';
    adminRoute = 'users';
    location.hash = '#/admin/users';
    render(true);
  },
  'refresh-admin-data': async () => {
    await fetchAllProfilesForAdminOrTrainer();
    if (sb) {
      const { data } = await sb.from('exercises_catalog').select('*').order('grupo_muscular', { ascending: true });
      if (data?.length) saveLocalCatalog(data);
      const { data: foodsData } = await sb.from('foods_catalog').select('*').eq('ativo', true).order('nome', { ascending: true });
      if (foodsData?.length) saveLocalFoodsCatalog(foodsData);
    }
    render();
    toast('Dados atualizados');
  },
  'edit-food': id => {
    if (S.profile.role !== 'admin') return toast('Permissão negada.');
    editingFoodId = id || null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  'cancel-edit-food': () => {
    editingFoodId = null;
    render();
  },
  'del-food': async id => {
    if (S.profile.role !== 'admin') return toast('Permissão negada.');
    const fd = foodsCatalog.find(x => String(x.id) === String(id));
    if (!fd || !confirm(`Remover "${fd.nome}" do banco de alimentos?`)) return;
    if (sb && String(id).length > 10) {
      try { await sb.from('foods_catalog').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    foodsCatalog = foodsCatalog.filter(x => String(x.id) !== String(id));
    try { localStorage.setItem(FOODS_CATALOG_CACHE_KEY, JSON.stringify(foodsCatalog)); } catch (e) { /* ignora */ }
    if (String(editingFoodId) === String(id)) editingFoodId = null;
    render();
    toast(`"${fd.nome}" removido do banco de alimentos`);
  },
  'open-exercise-media': (id, btn) => {
    openExerciseMediaModal({
      nome: btn?.dataset?.exName || '',
      media_url: btn?.dataset?.mediaUrl || '',
      instrucoes: btn?.dataset?.instrucoes || '',
      observacoes: btn?.dataset?.exObs || '',
      grupo_muscular: btn?.dataset?.grupo || '',
      equipamento: btn?.dataset?.equip || '',
    });
  },
  'close-exercise-media': () => {
    const dlg = $('#exercise-media-dialog');
    if (dlg) {
      dlg.close();
      const content = $('#exercise-media-dialog-content');
      if (content) content.innerHTML = '';
    }
  },
  'edit-catalog-exercise': id => {
    if (S.profile.role !== 'admin') return toast('Permissão negada.');
    editingCatalogId = id || null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  'cancel-edit-catalog': () => {
    editingCatalogId = null;
    render();
  },
  'del-catalog-exercise': async id => {
    if (sb) {
      try { await sb.from('exercises_catalog').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    saveLocalCatalog(catalogExercises.filter(x => String(x.id) !== String(id)));
    render();
    toast('Exercício removido do catálogo');
  },
  'generate-quick-ai-workout': () => {
    if (!canManageOwnPhysicalWorkouts()) return toast('Você não tem permissão para gerar treinos físicos.');
    openAiWorkoutDialog('', '');
  },
  'open-ai-workout-dialog': (id, btn) => {
    const isForStudent = Boolean(id);
    if (isForStudent ? !canManagePhysicalStudentWorkouts() : !canManageOwnPhysicalWorkouts()) {
      return toast('Você não tem permissão para gerar treinos físicos.');
    }
    openAiWorkoutDialog(id || '', btn?.dataset?.name || '');
  },
  'close-ai-workout-dialog': () => $('#ai-workout-dialog')?.close(),
  'new-protocol': () => {
    if (!canAccessProtocols()) return toast('Apenas Personal Trainers e Técnicos podem criar protocolos.');
    openProtocolDialog(null);
  },
  'edit-protocol': id => {
    if (!canAccessProtocols()) return toast('Apenas Personal Trainers e Técnicos podem editar protocolos.');
    const pr = workoutProtocols.find(p => String(p.id) === String(id));
    if (!pr) return toast('Protocolo não encontrado.');
    openProtocolDialog(pr);
  },
  'del-protocol': async id => {
    if (!canAccessProtocols()) return toast('Apenas Personal Trainers e Técnicos podem excluir protocolos.');
    const pr = workoutProtocols.find(p => String(p.id) === String(id));
    if (!pr || !confirm(`Excluir o protocolo "${pr.nome}"?`)) return;
    if (sb && String(id).length > 10) {
      try { await sb.from('workout_protocols').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    saveLocalProtocols(workoutProtocols.filter(p => String(p.id) !== String(id)));
    render();
    toast(`Protocolo "${pr.nome}" excluído`);
  },
  'add-proto-day': () => addProtoDayCard(),
  'del-proto-day': (id, btn) => {
    const daysWrap = $('#proto-days');
    const card = btn?.closest('.proto-day-card');
    if (!daysWrap || !card) return;
    if ($$('.proto-day-card', daysWrap).length <= 1) {
      return toast('O protocolo precisa ter pelo menos 1 treino.');
    }
    card.remove();
    reindexProtoDays();
  },
  'add-proto-day-row': (id, btn) => {
    const card = btn?.closest('.proto-day-card');
    if (card) addProtoRowToDay(card);
  },
  'close-protocol-dialog': () => $('#protocol-dialog')?.close(),
  'prescribe-workout': (id, btn) => {
    if (!canManagePhysicalStudentWorkouts()) return toast('Apenas o Personal Trainer pode prescrever treinos físicos.');
    selectedStudentId = id;
    openWorkoutDialog(null, id, btn.dataset.name);
  },
  'edit-student-workout': (id, btn) => {
    if (!canManagePhysicalStudentWorkouts()) return toast('Apenas o Personal Trainer pode editar treinos físicos de alunos.');
    const studentId = btn.dataset.studentId;
    const studentName = btn.dataset.studentName;
    const list = studentWorkoutsMap[String(studentId)] || [];
    const workout = list.find(w => String(w.id) === String(id));
    if (!workout) return toast('Ficha de treino não encontrada.');
    openWorkoutDialog(workout, studentId, studentName);
  },
  'del-student-workout': async (id, btn) => {
    if (!canManagePhysicalStudentWorkouts()) return toast('Apenas o Personal Trainer pode remover treinos físicos de alunos.');
    const studentId = btn.dataset.studentId;
    const list = studentWorkoutsMap[String(studentId)] || [];
    const workout = list.find(w => String(w.id) === String(id));
    if (!workout || !confirm(`Remover o plano "${workout.nome}" deste aluno?`)) return;

    if (sb && currentUserId) {
      try { await sb.from('workouts').delete().eq('id', id); } catch (e) { /* ignora */ }
    }

    studentWorkoutsMap[String(studentId)] = list.filter(w => String(w.id) !== String(id));
    const stProfile = allProfilesList.find(u => String(u.id) === String(studentId));
    if (stProfile?.email) {
      const localSt = loadUserState(stProfile.email);
      localSt.workouts = (localSt.workouts || []).filter(w => String(w.id) !== String(id));
      localStorage.setItem(userStorageKey(stProfile.email), JSON.stringify(localSt));
    }
    render();
    toast('Plano de treino removido do aluno');
  },
  'open-missed-dialog': () => {
    const lastW = getLastWorkoutTimestamp();
    const hours = lastW ? Math.max(24, Math.floor((Date.now() - lastW) / 3600000)) : 24;
    $('#missed-workout-sub').textContent = `Já se passaram ${hours} horas desde o seu último treino registrado. Por que você faltou ao treino?`;
    $('#missed-workout-dialog').showModal();
  },
  'go-train-now': () => {
    $('#missed-workout-dialog')?.close();
    location.hash = '#/app/treinos';
    if (S.workouts.length) startWorkoutExecution(S.workouts[0].id);
  },
  'open-workout-exec': id => {
    if (route !== 'treinos') location.hash = '#/app/treinos';
    startWorkoutExecution(id);
  },
  'cancel-execution': () => {
    activeExecution = null;
    render();
  },
  'toggle-set-done': (id, btn) => {
    if (!activeExecution) return;
    const exIdx = +btn.dataset.ex, sIdx = +btn.dataset.set;
    const row = btn.closest('.set-row');
    const repsInput = row.querySelector(`[name="reps-${exIdx}-${sIdx}"]`);
    const cargaInput = row.querySelector(`[name="carga-${exIdx}-${sIdx}"]`);
    const item = activeExecution.sets[exIdx]?.[sIdx];
    if (item) {
      item.reps = repsInput.value;
      item.carga = cargaInput.value;
      item.done = !item.done;
      row.classList.toggle('done', item.done);
    }
  },
  'add-water': async id => {
    const before = score().total;
    const item = { id: uid(), ml: +id, hora: timeNow(), duranteTreino: false };
    today().water.push(item);
    if (sb && currentUserId) {
      try {
        const { data } = await sb.from('hydration_logs').insert({
          user_id: currentUserId,
          data: dkey(),
          hora: item.hora,
          ml: item.ml,
          durante_treino: false,
        }).select().single();
        if (data?.id) item.id = data.id;
      } catch (e) { /* salva local */ }
    }
    const gained = score().total - before;
    scheduleExactWaterTimer(true);
    commit(`+${id} ml de água${gained > 0 ? ` · +${gained} pts` : ''} · Timer reiniciado`);
  },
  'add-workout-water': async id => {
    const before = score().total;
    const item = { id: uid(), ml: +id, hora: timeNow(), duranteTreino: true };
    today().water.push(item);
    if (sb && currentUserId) {
      try {
        const { data } = await sb.from('hydration_logs').insert({
          user_id: currentUserId,
          data: dkey(),
          hora: item.hora,
          ml: item.ml,
          durante_treino: true,
        }).select().single();
        if (data?.id) item.id = data.id;
      } catch (e) { /* salva local */ }
    }
    const gained = score().total - before;
    scheduleExactWaterTimer(true);
    commit(`+${id} ml hidratado no treino${gained > 0 ? ` · +${gained} pts` : ''}`);
  },
  'del-water': async id => {
    today().water = today().water.filter(x => String(x.id) !== String(id));
    if (sb && currentUserId) {
      try { await sb.from('hydration_logs').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    scheduleExactWaterTimer(false);
    commit('Registro removido');
  },
  'del-meal': async id => {
    today().meals = today().meals.filter(x => String(x.id) !== String(id));
    if (sb && currentUserId) {
      try { await sb.from('nutrition_logs').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    commit('Alimento removido');
  },
  'del-session': async id => {
    today().sessions = today().sessions.filter(x => String(x.id) !== String(id));
    if (sb && currentUserId) {
      try { await sb.from('workout_sessions').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    commit('Treino removido');
  },
  'del-measure': async id => {
    if (!hasStudentPermission('canAddMeasures')) return toast('Apenas o Personal Trainer pode remover medidas.');
    S.measures = S.measures.filter(x => String(x.id) !== String(id));
    if (sb && currentUserId) {
      try { await sb.from('body_measurements').delete().eq('id', id); } catch (e) { /* ignora */ }
    }
    commit('Medida removida');
  },
  'toggle-day': id => {
    if (!hasStudentPermission('canEditTrainingDays')) {
      return toast('Apenas seu Personal Trainer pode alterar os dias de treino.');
    }
    const d = +id;
    S.trainingDays = S.trainingDays.includes(d) ? S.trainingDays.filter(x => x !== d) : [...S.trainingDays, d].sort();
    commit();
  },
  'del-workout': async id => {
    if (!canManageOwnPhysicalWorkouts()) return toast('Você não tem permissão para excluir planos de treino físico.');
    const w = S.workouts.find(x => String(x.id) === String(id));
    if (w && confirm(`Excluir "${w.nome}"?`)) {
      S.workouts = S.workouts.filter(x => String(x.id) !== String(id));
      if (sb && currentUserId) {
        try { await sb.from('workouts').delete().eq('id', id); } catch (e) { /* ignora */ }
      }
      commit('Treino excluído');
    }
  },
  'new-workout': () => {
    if (!canManageOwnPhysicalWorkouts()) return toast('Você não tem permissão para criar planos de treino físico.');
    openWorkoutDialog();
  },
  'edit-workout': id => {
    if (!canManageOwnPhysicalWorkouts()) return toast('Você não tem permissão para editar planos de treino físico.');
    openWorkoutDialog(S.workouts.find(x => String(x.id) === String(id)));
  },
  'add-ex-row': () => addExRow(),
  'del-ex-row': (id, btn) => btn.closest('.ex-row, .proto-row, .meal-plan-row')?.remove(),
  'new-planned-meal': () => {
    if (!hasStudentPermission('canEditMealPlan')) {
      return toast('Apenas seu Personal Trainer pode planejar ou editar refeições.');
    }
    openMealPlanDialog(null);
  },
  'edit-planned-meal': id => {
    if (!hasStudentPermission('canEditMealPlan')) {
      return toast('Apenas seu Personal Trainer pode editar refeições planejadas.');
    }
    const list = Array.isArray(S.profile.mealPlan?.refeicoes) ? S.profile.mealPlan.refeicoes : [];
    const found = list.find(x => String(x.id) === String(id));
    if (!found) return toast('Refeição não encontrada.');
    openMealPlanDialog(found);
  },
  'del-planned-meal': id => {
    if (!hasStudentPermission('canEditMealPlan')) {
      return toast('Apenas seu Personal Trainer pode excluir refeições planejadas.');
    }
    const mp = S.profile.mealPlan || {};
    const list = Array.isArray(mp.refeicoes) ? mp.refeicoes : [];
    const found = list.find(x => String(x.id) === String(id));
    if (!found || !confirm(`Excluir "${found.tipo}" (${found.horario || ''}) do planejamento?`)) return;
    S.profile.mealPlan = {
      ...mp,
      refeicoes: list.filter(x => String(x.id) !== String(id)),
      atualizado_em: new Date().toISOString(),
    };
    commit('Refeição removida do planejamento');
  },
  'log-planned-meal': async id => {
    if (!hasStudentPermission('canLogMeals')) {
      return toast('Seu Personal Trainer desativou o registro de refeições.');
    }
    const list = Array.isArray(S.profile.mealPlan?.refeicoes) ? S.profile.mealPlan.refeicoes : [];
    const planned = list.find(x => String(x.id) === String(id));
    if (!planned || !Array.isArray(planned.itens) || !planned.itens.length) {
      return toast('Refeição sem alimentos cadastrados.');
    }
    const before = score().total;
    const hora = timeNow();
    const tipoLog = MEAL_TYPES.includes(planned.tipo) ? planned.tipo : 'Lanche';
    for (const it of planned.itens) {
      const entry = {
        id: uid(),
        tipo: tipoLog,
        nome: `${it.nome} (${it.gramas}g)`,
        kcal: Math.round(Number(it.kcal) || 0),
        prot: Number(it.proteina) || 0,
        hora,
      };
      today().meals.push(entry);
      if (sb && currentUserId) {
        try {
          const { data } = await sb.from('nutrition_logs').insert({
            user_id: currentUserId,
            data: dkey(),
            hora: entry.hora,
            tipo: entry.tipo,
            nome: entry.nome,
            kcal: entry.kcal,
            prot: entry.prot,
          }).select().single();
          if (data?.id) entry.id = data.id;
        } catch (e) { /* salva local */ }
      }
    }
    const gained = score().total - before;
    commit(`${planned.tipo} registrado hoje${gained > 0 ? ` · +${gained} pts` : ''}`);
  },
  'add-mp-row': () => addMealPlanRow(),
  'close-meal-plan-dialog': () => $('#meal-plan-dialog')?.close(),
  'close-dialog': () => $('#workout-dialog').close(),
  'open-class-workouts': id => {
    if (!canManageClasses()) return toast('Apenas o Técnico pode editar treinos da turma.');
    editingClassWorkoutsId = String(id);
    editingStudentId = null;
    editingStudentSection = null;
    classStudentsExpanded = false; // lista de alunos sempre inicia fechada
    classTabMenuOpen = false;
    const tabs = getClassTabs(id);
    selectedClassWorkoutId = tabs[0] ? String(tabs[0].id) : '';
    render();
    window.scrollTo({ top: 0 });
  },
  'close-class-workouts': () => {
    editingClassWorkoutsId = null;
    classStudentsExpanded = false;
    classTabMenuOpen = false;
    render();
  },
  'toggle-class-students': () => {
    classStudentsExpanded = !classStudentsExpanded;
    render();
  },
  'select-class-tab': id => {
    selectedClassWorkoutId = String(id);
    if (classTabMenuOpen) {
      classTabMenuOpen = false;
      render();
      return;
    }
    const tabs = editingClassWorkoutsId ? getClassTabs(editingClassWorkoutsId) : [];
    const idx = tabs.findIndex(t => String(t.id) === String(id));
    if (idx < 0 || !setSwipeGroupSmooth('class-tabs', idx)) {
      render();
    }
  },
  'select-student-class-tab': id => {
    studentSelectedClassWorkoutId = String(id);
    render();
  },
  'open-class-tab-add': id => {
    if (!canManageClasses()) return toast('Apenas o Técnico pode adicionar abas à turma.');
    openClassTabAddDialog(id);
  },
  'close-class-tab-add-dialog': () => $('#class-tab-add-dialog')?.close(),
  'toggle-class-tab-menu': () => {
    classTabMenuOpen = !classTabMenuOpen;
    render();
  },
  'delete-class-tab': async (id, btn) => {
    if (!canManageClasses()) return toast('Apenas o Técnico pode excluir abas da turma.');
    const classId = btn.dataset.classId;
    const tabs = getClassTabs(classId);
    const target = tabs.find(t => String(t.id) === String(id));
    if (!target) return;
    const lbl = formatGroupSizeLabel(target.nome || target.group_size);
    if (!confirm(`Excluir a aba "${lbl}" e seus exercícios?`)) return;

    const currentSaved = Array.isArray(classWorkoutsMap[String(classId)]) ? [...classWorkoutsMap[String(classId)]] : [];
    if (!currentSaved.length) {
      // Se ainda eram virtuais, materializa as restantes sem a excluída
      const remaining = tabs.filter(t => String(t.id) !== String(id));
      const materialized = [];
      for (const r of remaining) {
        let rid = uid();
        const payload = {
          class_id: String(classId),
          trainer_id: currentUserId || null,
          group_size: r.group_size,
          nome: r.nome,
          foco: '',
          descricao: '',
          itens: [],
          ordem: r.ordem,
        };
        if (sb && String(classId).length > 10) {
          try {
            const { data } = await sb.from('class_workouts').insert(payload).select().single();
            if (data?.id) rid = data.id;
          } catch (e) { /* salva local */ }
        }
        materialized.push({ id: rid, ...payload });
      }
      saveLocalClassWorkouts({ ...classWorkoutsMap, [String(classId)]: materialized });
    } else {
      if (sb && String(id).length > 10) {
        try { await sb.from('class_workouts').delete().eq('id', id); } catch (e) { /* ignora */ }
      }
      const nextList = currentSaved.filter(x => String(x.id) !== String(id));
      saveLocalClassWorkouts({ ...classWorkoutsMap, [String(classId)]: nextList });
    }

    classTabMenuOpen = false;
    const afterTabs = getClassTabs(classId);
    selectedClassWorkoutId = afterTabs[0] ? String(afterTabs[0].id) : '';
    render();
    toast(`Aba "${lbl}" excluída`);
  },
  'open-add-class-exercise': (id, btn) => {
    if (!canManageClasses()) return toast('Apenas o Técnico pode adicionar exercícios à turma.');
    openClassExerciseDialog(btn.dataset.classId, id, -1, null);
  },
  'open-edit-class-exercise': (id, btn) => {
    if (!canManageClasses()) return toast('Apenas o Técnico pode editar exercícios da turma.');
    const classId = btn.dataset.classId;
    const workoutId = btn.dataset.workoutId;
    const idx = Number(id);
    const tab = getClassTabs(classId).find(t => String(t.id) === String(workoutId));
    const item = tab?.itens?.[idx];
    if (!tab || !item) return;
    openClassExerciseDialog(classId, workoutId, idx, item);
  },
  'del-class-exercise': async (id, btn) => {
    if (!canManageClasses()) return toast('Apenas o Técnico pode remover exercícios da turma.');
    const classId = btn.dataset.classId;
    const workoutId = btn.dataset.workoutId;
    const idx = Number(id);
    const tab = getClassTabs(classId).find(t => String(t.id) === String(workoutId));
    const item = tab?.itens?.[idx];
    if (!tab || !item) return;
    if (!confirm(`Remover o exercício "${item.nome}"?`)) return;
    const nextItens = (tab.itens || []).filter((_, i) => i !== idx);
    const saved = await persistClassWorkoutTab(classId, { ...tab, itens: nextItens });
    selectedClassWorkoutId = String(saved.id);
    render();
    toast('Exercício removido');
  },
  'close-class-exercise-dialog': () => $('#class-exercise-dialog')?.close(),
  'open-class-workout-exec': (id, btn) => {
    startClassWorkoutExecution(btn.dataset.classId, id);
  },
  'open-sport-workout-exec': id => {
    startSportWorkoutExecution(id);
  },
  'begin-workout-timer': () => {
    if (!activeExecution) return;
    activeExecution.phase = 'running';
    activeExecution.startedAt = Date.now();
    render();
    toast('Treino iniciado · Cronômetro em andamento');
  },
  'toggle-item-done': id => {
    if (!activeExecution) return;
    const idx = +id;
    const it = activeExecution.items?.[idx];
    if (it) {
      it.done = !it.done;
      render();
    }
  },
};

/* ---------- Diálogo de Criar/Editar Ficha de Treino (padrão Protocolos: Grupo Muscular -> Exercício do banco) ---------- */
function populateWorkoutExerciseSelect(rowEl, grupo, selectedName = '') {
  const exSel = rowEl.querySelector('select[name="ex-nome"]');
  if (!exSel) return;
  if (!grupo) {
    exSel.innerHTML = '<option value="">— Selecione primeiro o grupo —</option>';
    exSel.disabled = true;
    return;
  }
  const items = getCatalogExercisesByGroup('fisico', '', grupo);
  if (!items.length) {
    exSel.innerHTML = '<option value="">Nenhum exercício cadastrado neste grupo</option>';
    exSel.disabled = true;
    return;
  }
  exSel.disabled = false;
  exSel.innerHTML = '<option value="">— Selecione o exercício —</option>' +
    items.map(it => `<option value="${esc(it.nome)}" ${String(selectedName).toLowerCase() === String(it.nome).toLowerCase() ? 'selected' : ''}>${esc(it.nome)}</option>`).join('');
}

function addExRow(e = { grupo_muscular: '', nome: '', series: '', reps: '', observacoes: '' }) {
  const groups = getCatalogGroups('fisico', '');
  let initGrupo = e.grupo_muscular || '';
  if (!initGrupo && e.nome) {
    const found = getCatalogPool('fisico', '').find(x => String(x.nome).toLowerCase() === String(e.nome).toLowerCase());
    if (found) initGrupo = found.grupo_muscular || '';
  }

  const row = document.createElement('div');
  row.className = 'proto-row';
  row.innerHTML = `
    <select name="ex-grupo" aria-label="Grupo muscular" required>
      <option value="">${groups.length ? '— Grupo muscular —' : 'Nenhum grupo no banco'}</option>
      ${groups.map(g => `<option value="${esc(g)}" ${initGrupo.toLowerCase() === g.toLowerCase() ? 'selected' : ''}>${esc(g)}</option>`).join('')}
    </select>
    <select name="ex-nome" aria-label="Exercício do banco" required></select>
    <input name="ex-series" type="number" min="1" max="20" value="${esc(e.series)}" placeholder="Séries" aria-label="Quantidade de séries" required />
    <input name="ex-reps" value="${esc(e.reps)}" placeholder="Ex: 10-12" aria-label="Meta de repetições" required />
    <button type="button" class="icon-btn" data-action="del-ex-row" aria-label="Remover exercício">${ICON.trash}</button>
    <input name="ex-obs" class="proto-row-obs" value="${esc(e.observacoes || '')}" placeholder="Observações do exercício (opcional — ex.: descanso 60s, cadência controlada)" aria-label="Observações do exercício" />`;
  $('#ex-rows').appendChild(row);
  populateWorkoutExerciseSelect(row, initGrupo, e.nome || '');
}

function openWorkoutDialog(w, targetUserId = '', targetStudentName = '') {
  const f = $('#workout-form');
  f.reset();

  // Lista os Protocolos físicos criados por este Personal (agrupados por Protocolo -> Treino A/B/C...)
  const myPhysProtos = workoutProtocols.filter(p =>
    (p.tipo || 'fisico') !== 'esportivo' && isMyProtocol(p)
  );
  const protoWrap = $('#wf-protocol-wrap');
  const protoSel = $('#wf-protocol-select');
  if (protoWrap && protoSel) {
    const groupsHtml = myPhysProtos.map(p => {
      const treinos = normalizeProtocolTreinos(p);
      if (!treinos.length) return '';
      return `<optgroup label="${esc(p.nome)}${p.foco ? ` (${esc(p.foco)})` : ''}">` +
        treinos.map((tr, idx) => `<option value="${esc(p.id)}::${idx}">${esc(tr.nome)}${tr.foco ? ` — ${esc(tr.foco)}` : ''}</option>`).join('') +
        '</optgroup>';
    }).filter(Boolean).join('');
    if (groupsHtml) {
      protoWrap.style.display = '';
      protoSel.innerHTML = '<option value="">— Opcional: escolher um treino de um protocolo pronto —</option>' + groupsHtml;
      protoSel.value = '';
    } else {
      protoWrap.style.display = 'none';
      protoSel.innerHTML = '<option value="">— Opcional: escolher um protocolo pronto —</option>';
    }
  }

  $('#workout-dialog-title').textContent = targetStudentName
    ? (w ? `Editar treino de ${targetStudentName}` : `Adicionar treino para ${targetStudentName}`)
    : (w ? 'Editar treino' : 'Novo treino');
  f.wid.value = w?.id || '';
  f.target_user_id.value = targetUserId || '';
  f.nome.value = w?.nome || '';
  f.foco.value = w?.foco || '';
  $('#ex-rows').innerHTML = '';
  (w?.exercicios?.length ? w.exercicios : [undefined]).forEach(e => addExRow(e));
  $('#workout-dialog').showModal();
  f.nome.focus();
}

function addSwRow(item = { nome: '', series: '', reps: '', observacoes: '' }) {
  const row = document.createElement('div');
  row.className = 'ex-row';
  row.innerHTML = `<input name="sw-nome" placeholder="Atividade / Drill" value="${esc(item.nome)}" aria-label="Atividade" required />
    <input name="sw-series" type="number" min="1" max="30" value="${esc(item.series)}" placeholder="Blocos" aria-label="Blocos" required />
    <input name="sw-reps" value="${esc(item.reps)}" placeholder="Ex: 10 min" aria-label="Meta" required />
    <button type="button" class="icon-btn" data-action="del-ex-row" aria-label="Remover atividade">${ICON.trash}</button>
    <input name="sw-obs" class="ex-row-obs" value="${esc(item.observacoes || '')}" placeholder="Observações da atividade (opcional)" aria-label="Observações da atividade" />`;
  $('#sw-rows').appendChild(row);
  if (!item.nome) row.querySelector('input').focus();
}

function openSportWorkoutDialog(sw, targetUserId = '', targetStudentName = '', defaultSport = '') {
  const f = $('#sport-workout-form');
  if (!f) return;
  f.reset();

  // Lista os Protocolos esportivos criados por este Personal (Protocolo -> Treino A/B/C...)
  const mySportProtos = workoutProtocols.filter(p =>
    p.tipo === 'esportivo' && isMyProtocol(p)
  );
  const swProtoWrap = $('#swf-protocol-wrap');
  const swProtoSel = $('#swf-protocol-select');
  if (swProtoWrap && swProtoSel) {
    const groupsHtml = mySportProtos.map(p => {
      const treinos = normalizeProtocolTreinos(p);
      if (!treinos.length) return '';
      return `<optgroup label="${esc(p.nome)}${p.esporte ? ` · ${esc(p.esporte)}` : ''}">` +
        treinos.map((tr, idx) => `<option value="${esc(p.id)}::${idx}">${esc(tr.nome)}${tr.foco ? ` — ${esc(tr.foco)}` : ''}</option>`).join('') +
        '</optgroup>';
    }).filter(Boolean).join('');
    if (groupsHtml) {
      swProtoWrap.style.display = '';
      swProtoSel.innerHTML = '<option value="">— Opcional: escolher um treino de um protocolo esportivo —</option>' + groupsHtml;
      swProtoSel.value = '';
    } else {
      swProtoWrap.style.display = 'none';
      swProtoSel.innerHTML = '<option value="">— Opcional: escolher um protocolo esportivo —</option>';
    }
  }

  const sortedSports = sortSports(sportsList);
  const selectedSport = sw?.esporte || defaultSport || '';
  const sportOpts = [...sortedSports];
  if (selectedSport && !sportOpts.some(s => s.nome.toLowerCase() === selectedSport.toLowerCase())) {
    sportOpts.push({ id: 'tmp', nome: selectedSport });
    sportOpts.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
  }
  const sel = $('#swf-esporte');
  if (sel) {
    sel.innerHTML = `<option value="">— Selecione o esporte —</option>` +
      sportOpts.map(sp => `<option value="${esc(sp.nome)}" ${selectedSport.toLowerCase() === sp.nome.toLowerCase() ? 'selected' : ''}>${esc(sp.nome)}</option>`).join('');
  }
  $('#sport-workout-dialog-title').textContent = targetStudentName
    ? (sw ? `Editar treino esportivo de ${targetStudentName}` : `Novo treino esportivo para ${targetStudentName}`)
    : (sw ? 'Editar modelo de treino esportivo' : 'Novo modelo de treino esportivo');
  f.swid.value = sw?.id || '';
  f.target_user_id.value = targetUserId || '';
  f.nome.value = sw?.nome || '';
  f.foco.value = sw?.foco || '';
  $('#sw-rows').innerHTML = '';
  (sw?.itens?.length ? sw.itens : [undefined]).forEach(it => addSwRow(it));
  $('#sport-workout-dialog').showModal();
  f.nome.focus();
}

function openClassTabAddDialog(classId) {
  const f = $('#class-tab-add-form');
  if (!f) return;
  f.reset();
  f.class_id.value = classId || '';
  $('#class-tab-add-dialog').showModal();
  f.group_size.focus();
}

function openClassExerciseDialog(classId, workoutId, exIdx = -1, item = null) {
  const f = $('#class-exercise-form');
  if (!f) return;
  f.reset();
  $('#class-exercise-dialog-title').textContent = item ? 'Editar exercício' : 'Adicionar exercício';
  f.class_id.value = classId || '';
  f.workout_id.value = workoutId || '';
  f.ex_idx.value = String(exIdx);
  f.nome.value = item?.nome || '';
  f.series.value = item?.series ?? '';
  f.reps.value = item?.reps || '';
  $('#class-exercise-dialog').showModal();
  f.nome.focus();
}

function populateProtoExerciseSelect(rowEl, tipo, esporte, grupo, selectedName = '') {
  const exSel = rowEl.querySelector('select[name="pr-nome"]');
  if (!exSel) return;
  if (!grupo) {
    exSel.innerHTML = '<option value="">— Selecione primeiro o grupo —</option>';
    exSel.disabled = true;
    return;
  }
  const items = getCatalogExercisesByGroup(tipo, esporte, grupo);
  if (!items.length) {
    exSel.innerHTML = '<option value="">Nenhum exercício cadastrado neste grupo</option>';
    exSel.disabled = true;
    return;
  }
  exSel.disabled = false;
  exSel.innerHTML = '<option value="">— Selecione o exercício —</option>' +
    items.map(it => `<option value="${esc(it.nome)}" ${String(selectedName).toLowerCase() === String(it.nome).toLowerCase() ? 'selected' : ''}>${esc(it.nome)}</option>`).join('');
}

function addProtoRowToDay(dayCard, e = { grupo_muscular: '', nome: '', series: '', reps: '', observacoes: '' }) {
  const f = $('#protocol-form');
  const tipo = f?.tipo?.value || 'fisico';
  const esporte = f?.esporte?.value || '';
  const groups = getCatalogGroups(tipo, esporte);
  const rowsWrap = dayCard?.querySelector('.proto-day-rows');
  if (!rowsWrap) return;

  // Se veio um exercício salvo sem grupo_muscular, tenta inferir o grupo pelo catálogo
  let initGrupo = e.grupo_muscular || '';
  if (!initGrupo && e.nome) {
    const found = getCatalogPool(tipo, esporte).find(x => String(x.nome).toLowerCase() === String(e.nome).toLowerCase());
    if (found) initGrupo = found.grupo_muscular || '';
  }

  const row = document.createElement('div');
  row.className = 'proto-row';
  row.innerHTML = `
    <select name="pr-grupo" aria-label="Grupo muscular" required>
      <option value="">${groups.length ? '— Grupo muscular / Categoria —' : 'Nenhum grupo no banco'}</option>
      ${groups.map(g => `<option value="${esc(g)}" ${initGrupo.toLowerCase() === g.toLowerCase() ? 'selected' : ''}>${esc(g)}</option>`).join('')}
    </select>
    <select name="pr-nome" aria-label="Exercício do banco" required></select>
    <input name="pr-series" type="number" min="1" max="20" value="${esc(e.series)}" placeholder="Séries" aria-label="Séries" required />
    <input name="pr-reps" value="${esc(e.reps)}" placeholder="Ex: 10-12" aria-label="Meta reps" required />
    <button type="button" class="icon-btn" data-action="del-ex-row" aria-label="Remover exercício">${ICON.trash}</button>
    <input name="pr-obs" class="proto-row-obs" value="${esc(e.observacoes || '')}" placeholder="Observações do exercício (opcional — ex.: descanso 60s, drop-set na última)" aria-label="Observações do exercício" />`;

  rowsWrap.appendChild(row);
  populateProtoExerciseSelect(row, tipo, esporte, initGrupo, e.nome || '');
}

function reindexProtoDays() {
  const daysWrap = $('#proto-days');
  if (!daysWrap) return;
  const cards = $$('.proto-day-card', daysWrap);
  cards.forEach((card, idx) => {
    const letra = protocolDayLetter(idx);
    card.dataset.letra = letra;
    const badge = card.querySelector('.proto-day-badge');
    if (badge) badge.textContent = `Treino ${letra}`;
    const nomeInput = card.querySelector('input[name="day-nome"]');
    if (nomeInput && /^Treino [A-Z0-9]+$/i.test(nomeInput.value.trim())) {
      nomeInput.value = `Treino ${letra}`;
    }
  });
  const addBtn = $('#add-proto-day-btn');
  if (addBtn) {
    const nextLetter = protocolDayLetter(cards.length);
    addBtn.textContent = `+ Adicionar Treino ${nextLetter}`;
  }
}

function addProtoDayCard(dayData = null) {
  const daysWrap = $('#proto-days');
  if (!daysWrap) return;
  const idx = $$('.proto-day-card', daysWrap).length;
  const letra = String(dayData?.letra || protocolDayLetter(idx)).trim().toUpperCase();
  const nome = String(dayData?.nome || `Treino ${letra}`).trim();
  const foco = String(dayData?.foco || '').trim();

  const card = document.createElement('div');
  card.className = 'proto-day-card';
  card.dataset.letra = letra;
  card.innerHTML = `
    <div class="proto-day-head">
      <span class="proto-day-badge">Treino ${esc(letra)}</span>
      <input name="day-nome" value="${esc(nome)}" placeholder="Ex.: Treino ${esc(letra)}" aria-label="Nome do treino" required />
      <input name="day-foco" value="${esc(foco)}" placeholder="Foco do dia (ex.: Peito e tríceps)" aria-label="Foco do treino" />
      <button type="button" class="icon-btn" data-action="del-proto-day" aria-label="Remover este treino">${ICON.trash}</button>
    </div>
    <div class="proto-day-rows"></div>
    <div>
      <button type="button" class="btn ghost small" data-action="add-proto-day-row">+ Adicionar exercício do banco</button>
    </div>`;

  daysWrap.appendChild(card);
  const exList = Array.isArray(dayData?.exercicios) && dayData.exercicios.length ? dayData.exercicios : [undefined];
  exList.forEach(ex => addProtoRowToDay(card, ex));
  reindexProtoDays();
}

function refreshProtoDialogRows() {
  const f = $('#protocol-form');
  if (!f) return;
  const tipo = f.tipo?.value || 'fisico';
  const esporte = f.esporte?.value || '';
  const espWrap = $('#proto-esporte-wrap');
  const espSel = $('#proto-esporte');
  if (espWrap) espWrap.style.display = tipo === 'esportivo' ? '' : 'none';
  if (espSel) espSel.required = tipo === 'esportivo';

  const groups = getCatalogGroups(tipo, esporte);
  $$('.proto-row', f).forEach(row => {
    const gSel = row.querySelector('select[name="pr-grupo"]');
    const prevG = gSel?.value || '';
    const validG = groups.find(g => g.toLowerCase() === prevG.toLowerCase()) || '';
    if (gSel) {
      gSel.innerHTML = `<option value="">${groups.length ? '— Grupo muscular / Categoria —' : 'Nenhum grupo no banco'}</option>` +
        groups.map(g => `<option value="${esc(g)}" ${validG === g ? 'selected' : ''}>${esc(g)}</option>`).join('');
    }
    const prevEx = row.querySelector('select[name="pr-nome"]')?.value || '';
    populateProtoExerciseSelect(row, tipo, esporte, validG, validG ? prevEx : '');
  });
}

function openProtocolDialog(pr = null) {
  const f = $('#protocol-form');
  if (!f) return;
  f.reset();
  const allowPhys = canManagePhysicalStudentWorkouts();
  const allowSport = canManageSportStudentWorkouts();
  const sortedSports = sortSports(sportsList);
  const espSel = $('#proto-esporte');
  if (espSel) {
    espSel.innerHTML = '<option value="">— Selecione o esporte —</option>' +
      sortedSports.map(sp => `<option value="${esc(sp.nome)}" ${pr?.esporte === sp.nome ? 'selected' : ''}>${esc(sp.nome)}</option>`).join('');
  }
  $('#protocol-dialog-title').textContent = pr ? 'Editar protocolo de treino' : 'Novo protocolo de treino';
  f.pid.value = pr?.id || '';

  // Habilita/desabilita opções do select de tipo conforme os cargos do usuário
  if (f.tipo && f.tipo.options) {
    [...f.tipo.options].forEach(opt => {
      if (opt.value === 'fisico') opt.disabled = !allowPhys;
      if (opt.value === 'esportivo') opt.disabled = !allowSport;
    });
  }
  let initialTipo = pr?.tipo === 'esportivo' ? 'esportivo' : 'fisico';
  if (initialTipo === 'esportivo' && !allowSport) initialTipo = 'fisico';
  if (initialTipo === 'fisico' && !allowPhys && allowSport) initialTipo = 'esportivo';
  f.tipo.value = initialTipo;

  if (f.esporte) f.esporte.value = pr?.esporte || '';
  f.nome.value = pr?.nome || '';
  f.foco.value = pr?.foco || '';
  const espWrap = $('#proto-esporte-wrap');
  if (espWrap) espWrap.style.display = f.tipo.value === 'esportivo' ? '' : 'none';
  if (espSel) espSel.required = f.tipo.value === 'esportivo';

  const daysWrap = $('#proto-days');
  if (daysWrap) daysWrap.innerHTML = '';
  const existingTreinos = pr ? normalizeProtocolTreinos(pr) : [];
  if (existingTreinos.length) {
    existingTreinos.forEach(tr => addProtoDayCard(tr));
  } else {
    addProtoDayCard({ letra: 'A', nome: 'Treino A', foco: '', exercicios: [] });
  }
  $('#protocol-dialog').showModal();
  f.nome.focus();
}

function updateMealPlanRowCalc(rowEl) {
  if (!rowEl) return;
  const foodId = rowEl.querySelector('select[name="mp-food"]')?.value || '';
  const grams = Number(rowEl.querySelector('input[name="mp-grams"]')?.value) || 0;
  const calcEl = rowEl.querySelector('.meal-plan-row-calc');
  if (!calcEl) return;
  const food = foodsCatalog.find(f => String(f.id) === String(foodId) || String(f.nome) === String(foodId));
  if (!food || grams <= 0) {
    calcEl.textContent = '0 kcal';
    return;
  }
  const kcal = Math.round((grams / 100) * (Number(food.kcal_100g) || 0));
  const prot = +((grams / 100) * (Number(food.proteina_100g) || 0)).toFixed(1);
  calcEl.textContent = `${fmt(kcal)} kcal · ${prot}g P`;
}

function addMealPlanRow(item = { food_id: '', nome: '', gramas: '' }) {
  const rowsWrap = $('#mp-rows');
  if (!rowsWrap) return;
  const sortedFoods = [...foodsCatalog].sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR', { sensitivity: 'base' }));
  const selectedKey = item.food_id
    || (item.nome ? (sortedFoods.find(f => f.nome.toLowerCase() === String(item.nome).toLowerCase())?.id || '') : '');

  const row = document.createElement('div');
  row.className = 'meal-plan-row';
  row.innerHTML = `
    <select name="mp-food" aria-label="Alimento do banco" required>
      <option value="">— Selecione o alimento —</option>
      ${sortedFoods.map(f => `<option value="${esc(f.id)}" ${String(selectedKey) === String(f.id) ? 'selected' : ''}>${esc(f.nome)} (${Math.round(Number(f.kcal_100g) || 0)} kcal/100g)</option>`).join('')}
    </select>
    <input name="mp-grams" type="number" min="1" max="3000" step="1" value="${esc(item.gramas || '')}" placeholder="Gramas (g)" aria-label="Quantidade em gramas" required />
    <span class="meal-plan-row-calc">0 kcal</span>
    <button type="button" class="icon-btn" data-action="del-ex-row" aria-label="Remover alimento">${ICON.trash}</button>`;
  rowsWrap.appendChild(row);
  updateMealPlanRowCalc(row);
}

function openMealPlanDialog(plannedMeal = null) {
  const f = $('#meal-plan-form');
  if (!f) return;
  f.reset();
  $('#meal-plan-dialog-title').textContent = plannedMeal ? 'Editar Refeição Planejada' : 'Planejar Refeição';
  f.mpid.value = plannedMeal?.id || '';

  // Horários cadastrados nos Lembretes de Alimentação
  const notifTimes = Array.isArray(S.notifications?.mealTimes) && S.notifications.mealTimes.length
    ? [...S.notifications.mealTimes].sort()
    : ['08:00', '12:00', '16:00', '20:00'];
  const allTimes = [...new Set([
    ...notifTimes,
    ...(plannedMeal?.horario ? [plannedMeal.horario] : []),
  ])].sort();

  const hSel = $('#mp-horario');
  if (hSel) {
    hSel.innerHTML = '<option value="">— Selecione o horário —</option>' +
      allTimes.map(t => `<option value="${esc(t)}" ${plannedMeal?.horario === t ? 'selected' : ''}>${esc(t)}</option>`).join('');
  }

  const tSel = $('#mp-tipo');
  if (tSel) {
    tSel.innerHTML = '<option value="">— Selecione o tipo —</option>' +
      PLANNED_MEAL_TYPES.map(t => `<option value="${esc(t)}" ${plannedMeal?.tipo === t ? 'selected' : ''}>${esc(t)}</option>`).join('');
  }

  const rowsWrap = $('#mp-rows');
  if (rowsWrap) rowsWrap.innerHTML = '';
  const itens = Array.isArray(plannedMeal?.itens) && plannedMeal.itens.length ? plannedMeal.itens : [undefined];
  itens.forEach(it => addMealPlanRow(it));

  $('#meal-plan-dialog').showModal();
}

function openAiWorkoutDialog(targetUserId = '', targetStudentName = '') {
  const f = $('#ai-workout-form');
  if (!f) return;
  f.reset();
  f.target_user_id.value = targetUserId || '';
  f.target_student_name.value = targetStudentName || '';
  $('#ai-workout-dialog-title').textContent = targetStudentName
    ? `Gerar Treino IA para ${targetStudentName}`
    : 'Gerar Treino com IA';
  $('#ai-workout-dialog-sub').textContent = targetStudentName
    ? `Escolha o foco e ajuste suas instruções de prescrição para montar a ficha de ${targetStudentName}.`
    : 'Escolha o foco e ajuste suas instruções de prescrição para gerar o treino.';
  f.qtd.value = Number(aiSettings.max_exercicios_por_treino) || 5;
  f.prompt.value = S.profile.trainerAiPrompt || '';
  $('#ai-workout-dialog').showModal();
}

/* ---------- Formulários ---------- */
const FORMS = {
  'protocol': async f => {
    if (!canAccessProtocols()) return toast('Apenas o Personal Trainer pode salvar protocolos.');
    const pid = (f.pid.value || '').trim();
    const tipo = f.tipo?.value === 'esportivo' ? 'esportivo' : 'fisico';
    const esporte = tipo === 'esportivo' ? (f.esporte?.value || '').trim() : '';
    const nome = (f.nome.value || '').trim();
    const foco = (f.foco.value || '').trim();
    if (!nome) return toast('Informe o nome do protocolo.');
    if (tipo === 'esportivo' && !esporte) return toast('Selecione o esporte deste protocolo.');

    const allowedPool = getCatalogPool(tipo, esporte);
    const allowedNames = new Set(allowedPool.map(x => String(x.nome || '').trim().toLowerCase()));

    const treinos = $$('.proto-day-card', f).map((card, idx) => {
      const letra = protocolDayLetter(idx);
      const dayNome = (card.querySelector('input[name="day-nome"]')?.value || `Treino ${letra}`).trim();
      const dayFoco = (card.querySelector('input[name="day-foco"]')?.value || '').trim();
      const exercicios = $$('.proto-row', card).map(r => {
        const grupo_muscular = (r.querySelector('[name="pr-grupo"]')?.value || '').trim();
        const exNome = (r.querySelector('[name="pr-nome"]')?.value || '').trim();
        const observacoes = (r.querySelector('[name="pr-obs"]')?.value || '').trim();
        return {
          grupo_muscular,
          nome: exNome,
          series: Math.max(1, +(r.querySelector('[name="pr-series"]')?.value) || 1),
          reps: (r.querySelector('[name="pr-reps"]')?.value || '').trim() || '10-12',
          observacoes,
        };
      }).filter(e => e.nome && allowedNames.has(e.nome.toLowerCase()));
      return { letra, nome: dayNome, foco: dayFoco, exercicios };
    }).filter(t => t.exercicios.length > 0);

    if (!treinos.length) {
      return toast('Adicione pelo menos um treino com exercícios cadastrados no banco de dados.');
    }

    const existing = pid ? workoutProtocols.find(p => String(p.id) === pid) : null;
    let savedId = existing?.id || uid();
    const fallbackExerciciosPayload = { __v: 2, treinos };

    if (sb && currentUserId && String(currentUserId).length > 10) {
      const baseData = { nome, foco, descricao: '', exercicios: fallbackExerciciosPayload };
      const fullData = { ...baseData, tipo, esporte, treinos };
      try {
        if (existing && String(existing.id).length > 10) {
          const { error } = await sb.from('workout_protocols').update(fullData).eq('id', existing.id);
          if (error && /column|schema cache/i.test(error.message || '')) {
            await sb.from('workout_protocols').update(baseData).eq('id', existing.id);
          }
        } else {
          const { data: row, error } = await sb.from('workout_protocols').insert({
            trainer_id: currentUserId,
            ...fullData,
          }).select().single();
          if (error && /column|schema cache/i.test(error.message || '')) {
            const { data: fb } = await sb.from('workout_protocols').insert({
              trainer_id: currentUserId,
              ...baseData,
            }).select().single();
            if (fb?.id) savedId = fb.id;
          } else if (row?.id) {
            savedId = row.id;
          }
        }
      } catch (e) { /* salva local */ }
    }

    const obj = {
      id: savedId,
      trainer_id: existing?.trainer_id || currentUserId,
      tipo,
      esporte,
      nome,
      foco,
      treinos,
      exercicios: fallbackExerciciosPayload,
    };
    const nextList = existing
      ? workoutProtocols.map(p => (String(p.id) === String(existing.id) ? obj : p))
      : [obj, ...workoutProtocols];
    saveLocalProtocols(nextList);
    $('#protocol-dialog')?.close();
    render();
    toast(existing ? 'Protocolo atualizado' : `Protocolo salvo com ${treinos.length} ${treinos.length === 1 ? 'treino' : 'treinos'}`);
  },

  'apply-protocol-student': async f => {
    if (!canManageStudentWorkouts()) return toast('Apenas o Personal Trainer pode aplicar protocolos.');
    const protocolId = (f.protocol_id?.value || '').trim();
    const studentId = (f.student_id?.value || '').trim();
    await applyProtocolToStudent(protocolId, studentId);
  },

  'trainer-save-prompt': async f => {
    if (!canManageOwnWorkouts()) return toast('Você não tem permissão para salvar este prompt.');
    S.profile.trainerAiPrompt = (f.trainer_ai_prompt?.value || '').trim();
    saveLocalState();
    await syncProfileToSupabase();
    toast('Canal de Prompt salvo com sucesso');
  },

  'trainer-generate-ai': async f => {
    const foco = (f.foco?.value || 'Peito e Tríceps').trim();
    const qtd = Number(f.qtd?.value) || 5;
    const prompt = (f.prompt?.value || '').trim();
    const targetUserId = (f.target_user_id?.value || '').trim();
    const targetStudentName = (f.target_student_name?.value || '').trim();
    const isForStudent = Boolean(targetUserId && String(targetUserId) !== String(currentUserId));
    if (isForStudent ? !canManageStudentWorkouts() : !canManageOwnWorkouts()) {
      return toast('Você não tem permissão para gerar treinos.');
    }
    $('#ai-workout-dialog')?.close();
    await generateWorkoutFromCatalog({ foco, qtd, prompt, targetUserId, targetStudentName });
  },
  'class-tab-add': async f => {
    if (!canManageClasses()) return toast('Apenas o Técnico pode adicionar abas à turma.');
    const classId = (f.class_id.value || '').trim();
    const rawSize = (f.group_size.value || '').trim();
    const descricao = (f.descricao.value || '').trim();
    if (!rawSize) return toast('Informe o número de alunos para este treino.');
    const label = formatGroupSizeLabel(rawSize);
    const saved = await persistClassWorkoutTab(classId, {
      id: '',
      group_size: label,
      nome: label,
      descricao,
      itens: [],
    });
    selectedClassWorkoutId = String(saved.id);
    classTabMenuOpen = false;
    $('#class-tab-add-dialog')?.close();
    render();
    toast(`Aba "${label}" adicionada`);
  },

  'class-tab-settings': async f => {
    if (!canManageClasses()) return toast('Apenas o Técnico pode editar esta aba.');
    const classId = (f.class_id.value || '').trim();
    const workoutId = (f.workout_id.value || '').trim();
    const rawNome = (f.nome.value || '').trim();
    const descricao = (f.descricao.value || '').trim();
    if (!rawNome) return toast('Informe o nome / número de alunos.');
    const tab = getClassTabs(classId).find(t => String(t.id) === String(workoutId));
    if (!tab) return;
    const label = formatGroupSizeLabel(rawNome);
    const saved = await persistClassWorkoutTab(classId, {
      ...tab,
      group_size: label,
      nome: label,
      descricao,
    });
    selectedClassWorkoutId = String(saved.id);
    classTabMenuOpen = false;
    render();
    toast('Configurações da aba salvas');
  },

  'class-exercise': async f => {
    if (!canManageClasses()) return toast('Apenas o Técnico pode salvar exercícios da turma.');
    const classId = (f.class_id.value || '').trim();
    const workoutId = (f.workout_id.value || '').trim();
    const exIdx = Number(f.ex_idx.value);
    const nome = (f.nome.value || '').trim();
    const series = Math.max(1, Number(f.series.value) || 1);
    const reps = (f.reps.value || '').trim();
    if (!nome) return toast('Informe o nome do exercício.');
    const tab = getClassTabs(classId).find(t => String(t.id) === String(workoutId));
    if (!tab) return;
    const itens = Array.isArray(tab.itens) ? [...tab.itens] : [];
    const entry = { nome, series, reps };
    if (exIdx >= 0 && exIdx < itens.length) {
      itens[exIdx] = entry;
    } else {
      itens.push(entry);
    }
    const saved = await persistClassWorkoutTab(classId, { ...tab, itens });
    selectedClassWorkoutId = String(saved.id);
    $('#class-exercise-dialog')?.close();
    render();
    toast(exIdx >= 0 ? 'Exercício atualizado' : 'Exercício adicionado à turma');
  },

  'trainer-save-class': async f => {
    if (!canManageClasses()) return toast('Apenas Técnicos podem criar turmas.');
    const classId = (f.class_id?.value || '').trim();
    const nome = (f.nome.value || '').trim();
    const esporte = (f.esporte?.value || '').trim();
    const descricao = (f.descricao?.value || '').trim();
    const memberIds = $$('input[name="members"]:checked', f).map(cb => String(cb.value));
    if (!nome) return toast('Informe o nome da turma.');

    const existing = classId ? trainerClasses.find(c => String(c.id) === String(classId)) : null;
    let savedId = existing?.id || uid();

    if (sb && currentUserId) {
      try {
        if (existing && String(existing.id).length > 10) {
          await sb.from('training_classes').update({ nome, esporte, descricao }).eq('id', existing.id);
          await sb.from('training_class_members').delete().eq('class_id', existing.id);
          if (memberIds.length) {
            await sb.from('training_class_members').insert(
              memberIds.map(sid => ({ class_id: existing.id, student_id: sid }))
            );
          }
        } else {
          const { data: row } = await sb.from('training_classes').insert({
            trainer_id: currentUserId,
            nome,
            esporte,
            descricao,
          }).select().single();
          if (row?.id) {
            savedId = row.id;
            if (memberIds.length) {
              await sb.from('training_class_members').insert(
                memberIds.map(sid => ({ class_id: row.id, student_id: sid }))
              );
            }
          }
        }
      } catch (e) { /* salva local */ }
    }

    const clsObj = {
      id: savedId,
      trainer_id: existing?.trainer_id || currentUserId,
      nome,
      esporte,
      descricao,
      member_ids: memberIds,
    };
    if (existing) {
      saveLocalClasses(trainerClasses.map(c => (String(c.id) === String(existing.id) ? clsObj : c)));
    } else {
      saveLocalClasses([clsObj, ...trainerClasses]);
    }
    editingClassId = null;
    showNewClassForm = false;
    render();
    toast(existing ? `Turma "${nome}" atualizada` : `Turma "${nome}" criada com ${memberIds.length} ${memberIds.length === 1 ? 'aluno' : 'alunos'}`);
  },

  'sport-workout': async f => {
    const swid = (f.swid.value || '').trim();
    const targetUserId = (f.target_user_id.value || '').trim();
    const isForSelfCheck = targetUserId === '__self__' || (targetUserId && currentUserId && String(targetUserId) === String(currentUserId));
    const isForStudentCheck = Boolean(targetUserId && !isForSelfCheck);
    if (isForSelfCheck && !canManageOwnSportWorkouts()) {
      return toast('Você não tem permissão para salvar treinos esportivos.');
    }
    if (isForStudentCheck && !canManageSportStudentWorkouts()) {
      return toast('Apenas Técnicos podem salvar treinos esportivos para alunos.');
    }
    if (!isForSelfCheck && !isForStudentCheck && !isRealAdmin() && !canManageSportStudentWorkouts()) {
      return toast('Permissão negada.');
    }
    const esporte = (f.esporte.value || '').trim();
    const nome = (f.nome.value || '').trim();
    const foco = (f.foco.value || '').trim();
    const descricao = (f.descricao?.value || '').trim();
    if (!esporte) return toast('Selecione o esporte deste treino.');
    if (!nome) return toast('Informe o nome do treino esportivo.');

    const itens = $$('.ex-row', f).map(r => ({
      nome: r.querySelector('[name="sw-nome"]').value.trim(),
      series: Math.max(1, +r.querySelector('[name="sw-series"]').value || 1),
      reps: r.querySelector('[name="sw-reps"]').value.trim() || '10 min',
      observacoes: (r.querySelector('[name="sw-obs"]')?.value || '').trim(),
    })).filter(it => it.nome);

    const isForSelf = targetUserId === '__self__' || (targetUserId && currentUserId && String(targetUserId) === String(currentUserId));
    const isForStudent = Boolean(targetUserId && !isForSelf);
    const resolvedUserId = isForSelf ? (currentUserId || null) : (isForStudent ? targetUserId : null);
    const targetList = isForSelf
      ? (S.sportWorkouts ||= [])
      : (isForStudent ? (studentSportWorkoutsMap[String(targetUserId)] ||= []) : sportWorkoutsCatalog);
    const existing = swid ? targetList.find(x => String(x.id) === String(swid)) : null;
    let savedId = existing?.id || uid();

    if (sb) {
      try {
        if (existing && String(existing.id).length > 10) {
          await sb.from('sport_workouts').update({ esporte, nome, foco, descricao, itens }).eq('id', existing.id);
        } else {
          const { data: row } = await sb.from('sport_workouts').insert({
            esporte,
            user_id: resolvedUserId,
            trainer_id: isForSelf ? null : (currentUserId || null),
            nome,
            foco,
            descricao,
            itens,
            ordem: targetList.length + 1,
          }).select().single();
          if (row?.id) savedId = row.id;
        }
      } catch (e) { /* salva local */ }
    }

    const itemObj = {
      id: savedId,
      esporte,
      user_id: resolvedUserId,
      trainer_id: isForSelf ? null : (currentUserId || null),
      nome,
      foco,
      descricao,
      itens,
    };

    if (isForSelf) {
      if (existing) Object.assign(existing, itemObj);
      else targetList.push(itemObj);
      $('#sport-workout-dialog')?.close();
      commit(existing ? 'Treino esportivo atualizado' : 'Treino esportivo adicionado aos seus treinos');
      return;
    }

    if (isForStudent) {
      if (existing) Object.assign(existing, itemObj);
      else targetList.push(itemObj);
      const stProfile = allProfilesList.find(u => String(u.id) === String(targetUserId));
      if (stProfile?.email) {
        const localSt = loadUserState(stProfile.email);
        localSt.sportWorkouts = targetList;
        localStorage.setItem(userStorageKey(stProfile.email), JSON.stringify(localSt));
      }
      $('#sport-workout-dialog')?.close();
      render();
      toast(existing ? 'Treino esportivo atualizado' : 'Treino esportivo adicionado ao aluno');
      return;
    }

    if (existing) {
      saveLocalSportWorkouts(sportWorkoutsCatalog.map(x => (String(x.id) === String(existing.id) ? itemObj : x)));
    } else {
      saveLocalSportWorkouts([...sportWorkoutsCatalog, itemObj]);
    }
    $('#sport-workout-dialog')?.close();
    render();
    toast(existing ? 'Modelo esportivo atualizado' : 'Modelo esportivo salvo no catálogo');
  },

  login: async f => {
    const email = f.email.value.trim().toLowerCase();
    const senha = f.senha.value;
    const errEl = $('#login-error');
    errEl.textContent = '';

    if (!isValidEmail(email)) {
      errEl.textContent = 'Informe um endereço de Gmail válido.';
      return;
    }

    if (sb) {
      try {
        const { data, error } = await sb.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        const userId = data.user?.id;
        const remoteState = await fetchUserDataFromSupabase(userId, email);
        const accs = loadAccounts();
        accs[email] = {
          ...(accs[email] || {}),
          id: userId,
          email,
          senha,
          role: remoteState?.profile?.role || 'user',
          nome: remoteState?.profile?.nome || email.split('@')[0],
        };
        saveAccounts(accs);
        await enterAppWithUser(email, remoteState || loadUserState(email), userId);
        toast(`Bem-vindo! Função: ${(S.profile.role || 'user').toUpperCase()}`);
        return;
      } catch (err) {
        errEl.textContent = 'Conta não encontrada ou senha incorreta. Solicite o cadastro ao Administrador.';
        return;
      }
    }

    const accs = loadAccounts();
    const acc = accs[email];
    if (!acc || acc.senha !== senha) {
      errEl.textContent = 'Conta não registrada pelo Administrador ou senha incorreta.';
      return;
    }
    const localSt = loadUserState(email);
    if (acc.role) localSt.profile.role = acc.role;
    await enterAppWithUser(email, localSt, acc.id || email);
    toast(`Bem-vindo! Função: ${(S.profile.role || 'user').toUpperCase()}`);
  },

  'admin-create-user': async f => {
    if (!isRealAdmin()) return toast('Apenas o Administrador pode criar novas contas.');
    const nome = f.nome.value.trim();
    const email = f.email.value.trim().toLowerCase();
    const senha = f.senha.value;
    const selectedRoles = $$('input[name="roles"]:checked', f).map(cb => cb.value);
    const roles = normalizeRoles(null, selectedRoles);
    const role = getPrimaryRole(roles);

    if (!isValidEmail(email)) return toast('Informe um Gmail válido.');
    if (senha.length < 6) return toast('A senha deve ter no mínimo 6 caracteres.');

    try {
      await adminCreateNewAccount({ email, password: senha, nome, role, roles });
      f.reset();
      render();
      toast(`Conta ${email} criada com cargo(s): ${formatRolesLabels(roles, true)}`);
    } catch (err) {
      toast('Erro ao criar conta: ' + (err.message || 'verifique os dados'));
    }
  },

  'admin-preview-multi-roles': async f => {
    if (!isRealAdmin()) return;
    const picked = $$('input[name="preview_roles"]:checked', f)
      .map(cb => cb.value)
      .filter(r => APP_PREVIEWABLE_ROLES.includes(r));
    adminPreviewRoles = picked.length ? [...new Set(picked)] : ['user'];
    adminPreviewRole = getPrimaryRole(adminPreviewRoles);
    if (canManageStudents(adminPreviewRoles)) {
      await fetchAllProfilesForAdminOrTrainer();
    }
    settingsDropdownOpen = false;
    currentArea = 'app';
    route = 'inicio';
    location.hash = '#/app/inicio';
    render(true);
    toast(`Simulando: ${formatRolesLabels(adminPreviewRoles)}`);
  },

  'admin-catalog': async f => {
    if (S.profile.role !== 'admin') return toast('Permissão negada.');
    const cid = (f.cid?.value || '').trim();
    const existing = cid ? catalogExercises.find(x => String(x.id) === cid) : null;
    const tipo = f.tipo?.value === 'esportivo' ? 'esportivo' : 'fisico';
    const esporte = tipo === 'esportivo' ? (f.esporte?.value || '').trim() : '';
    const item = {
      id: existing?.id || uid(),
      nome: f.nome.value.trim(),
      tipo,
      esporte,
      grupo_muscular: f.grupo_muscular.value,
      equipamento: f.equipamento.value.trim() || 'Livre',
      nivel: f.nivel.value || 'intermediario',
      media_url: f.media_url.value.trim(),
      instrucoes: f.instrucoes.value.trim(),
      ativo_ia: true,
    };
    if (sb && currentUserId) {
      const baseData = {
        nome: item.nome,
        grupo_muscular: item.grupo_muscular,
        equipamento: item.equipamento,
        nivel: item.nivel,
        media_url: item.media_url,
        instrucoes: item.instrucoes,
        ativo_ia: true,
      };
      const fullData = { ...baseData, tipo: item.tipo, esporte: item.esporte };
      try {
        if (existing && String(existing.id).length > 10) {
          const { error } = await sb.from('exercises_catalog').update(fullData).eq('id', existing.id);
          if (error && /column|schema cache/i.test(error.message || '')) {
            await sb.from('exercises_catalog').update(baseData).eq('id', existing.id);
          }
        } else {
          const { data, error } = await sb.from('exercises_catalog').insert({
            ...fullData,
            created_by: currentUserId,
          }).select().single();
          if (error && /column|schema cache/i.test(error.message || '')) {
            const { data: fb } = await sb.from('exercises_catalog').insert({
              ...baseData,
              created_by: currentUserId,
            }).select().single();
            if (fb?.id) item.id = fb.id;
          } else if (data?.id) {
            item.id = data.id;
          }
        }
      } catch (e) { /* salva local */ }
    }
    const nextList = existing
      ? catalogExercises.map(x => (String(x.id) === String(existing.id) ? item : x))
      : [item, ...catalogExercises];
    saveLocalCatalog(nextList);
    editingCatalogId = null;
    f.reset();
    render();
    toast(existing ? `"${item.nome}" atualizado no banco de exercícios` : `"${item.nome}" adicionado ao banco de exercícios`);
  },

  'admin-food': async f => {
    if (S.profile.role !== 'admin') return toast('Permissão negada.');
    const fid = (f.fid?.value || '').trim();
    const existing = fid ? foodsCatalog.find(x => String(x.id) === fid) : null;
    const nome = (f.nome?.value || '').trim();
    const categoria = (f.categoria?.value || 'Geral').trim();
    const kcal_100g = Math.max(0, Number(f.kcal_100g?.value) || 0);
    const proteina_100g = Math.max(0, Number(f.proteina_100g?.value) || 0);
    const carbo_100g = Math.max(0, Number(f.carbo_100g?.value) || 0);
    const gordura_100g = Math.max(0, Number(f.gordura_100g?.value) || 0);
    if (!nome) return toast('Informe o nome do alimento.');

    const item = {
      id: existing?.id || uid(),
      nome,
      categoria,
      kcal_100g,
      proteina_100g,
      carbo_100g,
      gordura_100g,
      ativo: true,
    };

    if (sb && currentUserId) {
      const payload = { nome, categoria, kcal_100g, proteina_100g, carbo_100g, gordura_100g, ativo: true };
      try {
        if (existing && String(existing.id).length > 10) {
          await sb.from('foods_catalog').update(payload).eq('id', existing.id);
        } else {
          const { data } = await sb.from('foods_catalog').insert(payload).select().single();
          if (data?.id) item.id = data.id;
        }
      } catch (e) { /* salva local */ }
    }

    const nextList = existing
      ? foodsCatalog.map(x => (String(x.id) === String(existing.id) ? item : x))
      : [item, ...foodsCatalog];
    saveLocalFoodsCatalog(nextList);
    editingFoodId = null;
    f.reset();
    render();
    toast(existing ? `"${item.nome}" atualizado no banco de alimentos` : `"${item.nome}" adicionado ao banco de alimentos`);
  },

  'admin-ai-settings': async f => {
    if (S.profile.role !== 'admin') return toast('Permissão negada.');
    const cfg = {
      modelo: f.modelo.value,
      temperatura: +f.temperatura.value || 0.4,
      max_exercicios_por_treino: +f.max_exercicios_por_treino.value || 6,
      priorizar_catalogo: true,
      prompt_sistema: f.prompt_sistema.value.trim(),
    };
    if (sb) {
      try {
        await sb.from('ai_settings').upsert({ id: 1, ...cfg });
      } catch (e) { /* salva local */ }
    }
    saveLocalAiSettings(cfg);
    render();
    toast('Configurações do motor de IA salvas');
  },

  'generate-ai-workout': async f => {
    await generateWorkoutFromCatalog(f.foco_ia.value);
  },

  'exec-workout': async f => {
    if (!activeExecution) return;
    const exState = activeExecution;
    if (exState.phase !== 'running' || !exState.startedAt) {
      return toast('Comece o treino primeiro para iniciar o cronômetro.');
    }

    const endedAt = Date.now();
    const durationSec = Math.max(1, Math.floor((endedAt - exState.startedAt) / 1000));
    const min = Math.max(1, Math.round(durationSec / 60));
    const tipo = f.tipo?.value || exState.tipo || 'musculacao';

    let detalhes = [];
    if (exState.kind === 'workout') {
      const w = S.workouts.find(x => String(x.id) === String(exState.workoutId));
      const exList = w?.exercicios || exState.exercicios || [];
      detalhes = exList.map((ex, exIdx) => {
        const count = (exState.sets[exIdx] || []).length;
        const series = [];
        for (let sIdx = 0; sIdx < count; sIdx++) {
          const reps = f[`reps-${exIdx}-${sIdx}`]?.value?.trim() || String(ex.reps || '');
          const carga = f[`carga-${exIdx}-${sIdx}`]?.value?.trim().replace(/kg/i, '') || '0';
          series.push({ serie: sIdx + 1, reps, carga });
        }
        const lastCarga = series[series.length - 1]?.carga;
        if (lastCarga && lastCarga !== '0') ex.carga = lastCarga;
        return { nome: ex.nome, series };
      });
    } else {
      detalhes = (exState.items || []).map(it => ({
        nome: it.nome,
        series: [{ serie: 1, reps: it.reps || `${it.series || 1}x`, carga: it.done ? 'OK' : '' }],
      }));
    }

    const before = score().total;
    const sessionItem = {
      id: uid(),
      workoutId: exState.kind === 'workout' ? exState.workoutId : null,
      classId: exState.classId || null,
      presentCount: exState.presentCount || null,
      kind: exState.kind || 'workout',
      nome: exState.nome || 'Treino',
      tipo,
      min,
      durationSec,
      startedAt: new Date(exState.startedAt).toISOString(),
      endedAt: new Date(endedAt).toISOString(),
      startPhotoUrl: exState.startPhotoUrl,
      endPhotoUrl: exState.endPhotoUrl,
      kcal: sessionKcal(tipo, min),
      hora: timeNow(),
      detalhes,
    };

    if (sb && currentUserId) {
      const baseInsert = {
        user_id: currentUserId,
        workout_id: exState.kind === 'workout' && String(exState.workoutId || '').length > 10 ? exState.workoutId : null,
        data: dkey(),
        hora: sessionItem.hora,
        nome: sessionItem.nome,
        tipo: sessionItem.tipo,
        min: sessionItem.min,
        kcal: sessionItem.kcal,
        detalhes: sessionItem.detalhes,
      };
      const extendedInsert = {
        ...baseInsert,
        started_at: sessionItem.startedAt,
        ended_at: sessionItem.endedAt,
        duration_sec: sessionItem.durationSec,
        start_photo_url: sessionItem.startPhotoUrl,
        end_photo_url: sessionItem.endPhotoUrl,
        class_id: exState.classId && String(exState.classId).length > 10 ? exState.classId : null,
        present_count: exState.presentCount || null,
      };
      try {
        const { data, error } = await sb.from('workout_sessions').insert(extendedInsert).select().single();
        if (error && /column|schema cache/i.test(error.message || '')) {
          const { data: fallbackData } = await sb.from('workout_sessions').insert(baseInsert).select().single();
          if (fallbackData?.id) sessionItem.id = fallbackData.id;
        } else if (data?.id) {
          sessionItem.id = data.id;
        }
      } catch (e) { /* salva local */ }
    }

    today().sessions.push(sessionItem);
    S.lastWorkoutAt = endedAt;
    activeExecution = null;
    const gained = score().total - before;
    commit(gained > 0
      ? `Treino fechado (${formatStopwatch(durationSec * 1000)}) · +${gained} pontos`
      : `Treino fechado (${formatStopwatch(durationSec * 1000)})`);
  },

  'notif-water': async f => {
    const min = Math.max(1, Math.min(720, Math.round(+f.waterIntervalMin.value || 30)));
    const sleepStart = (f.sleepStart?.value || '').trim() || '22:00';
    const sleepEnd = (f.sleepEnd?.value || '').trim() || '07:00';
    await enableAndSyncWaterPush({ enabled: true, intervalMin: min, sleepStart, sleepEnd });
    scheduleExactWaterTimer(false);
    commit(`Hidratação agendada a cada ${min} min (silêncio ${sleepStart} às ${sleepEnd})`);
  },

  'add-meal-time': async f => {
    const val = (f.mealTime.value || '').trim();
    if (!/^\d{2}:\d{2}$/.test(val)) return toast('Informe um horário válido (HH:MM)');
    const current = Array.isArray(S.notifications.mealTimes) ? S.notifications.mealTimes : [];
    if (current.includes(val)) return toast(`O horário ${val} já está configurado`);
    S.notifications.mealTimes = [...current, val].sort();
    S.notifications.mealEnabled = true;
    await syncAlarmPushSettingsToSupabase({ ensureSubscription: true });
    commit(`Alarme de alimentação agendado às ${val}`);
  },

  'notif-workout': async f => {
    const val = (f.workoutTime.value || '').trim();
    if (!/^\d{2}:\d{2}$/.test(val)) return toast('Informe um horário válido (HH:MM)');
    S.notifications.workoutTime = val;
    S.notifications.workoutEnabled = true;
    await syncAlarmPushSettingsToSupabase({ ensureSubscription: true });
    commit(`Despertador de treino agendado para ${val}`);
  },

  'missed-workout': f => {
    const motivo = f.motivo.value;
    const nota = f.nota.value.trim();
    S.missedReasons = S.missedReasons || [];
    S.missedReasons.push({ id: uid(), data: dkey(), hora: timeNow(), motivo, nota });
    $('#missed-workout-dialog').close();
    if (motivo.includes('esqueci de registrar')) {
      location.hash = '#/app/treinos';
      toast('Abra seu treino abaixo e registre suas séries.');
    } else {
      commit('Justificativa registrada.');
    }
  },

  'settings-water-goal': async f => {
    if (!hasStudentPermission('canEditWaterGoal')) {
      return toast('Apenas seu Personal Trainer pode alterar a meta de água.');
    }
    const raw = (f.water_goal_custom?.value || '').trim();
    if (!raw) {
      S.profile.waterGoalCustom = null;
      commit('Meta de água restaurada para o cálculo automático');
      return;
    }
    const ml = Math.round(Number(raw));
    if (!Number.isFinite(ml) || ml < 500 || ml > 15000) {
      return toast('Informe uma meta de água válida entre 500 ml e 15.000 ml.');
    }
    S.profile.waterGoalCustom = ml;
    commit(`Meta diária de água atualizada para ${fmt(ml)} ml`);
  },

  'settings-meal-plan': async f => {
    if (!hasStudentPermission('canEditMealPlan')) {
      return toast('Apenas seu Personal Trainer pode editar o plano alimentar.');
    }
    const kcalRaw = (f.kcal_meta?.value || '').trim();
    const protRaw = (f.proteina_meta?.value || '').trim();
    const kcal_meta = kcalRaw ? Math.round(Number(kcalRaw)) : null;
    const proteina_meta = protRaw ? Math.round(Number(protRaw)) : null;
    if (kcal_meta != null && (kcal_meta < 800 || kcal_meta > 10000)) {
      return toast('Informe uma meta de calorias entre 800 e 10.000 kcal.');
    }
    if (proteina_meta != null && (proteina_meta < 20 || proteina_meta > 600)) {
      return toast('Informe uma meta de proteína entre 20 g e 600 g.');
    }
    const prev = S.profile.mealPlan || {};
    S.profile.mealPlan = {
      ...prev,
      kcal_meta,
      proteina_meta,
      ...(f.prescricao ? { prescricao: (f.prescricao.value || '').trim() } : {}),
      atualizado_em: new Date().toISOString(),
    };
    commit('Metas nutricionais salvas');
  },

  'meal-plan-item': async f => {
    if (!hasStudentPermission('canEditMealPlan')) {
      return toast('Apenas seu Personal Trainer pode planejar ou editar refeições.');
    }
    const mpid = (f.mpid?.value || '').trim();
    const horario = (f.horario?.value || '').trim();
    const tipo = (f.tipo?.value || '').trim();
    if (!horario) return toast('Selecione o horário da refeição.');
    if (!tipo) return toast('Selecione o tipo de refeição.');

    const itens = $$('.meal-plan-row', f).map(row => {
      const foodId = (row.querySelector('select[name="mp-food"]')?.value || '').trim();
      const gramas = Math.round(Number(row.querySelector('input[name="mp-grams"]')?.value) || 0);
      const food = foodsCatalog.find(x => String(x.id) === String(foodId) || String(x.nome) === String(foodId));
      if (!food || gramas <= 0) return null;
      const kcal100 = Number(food.kcal_100g) || 0;
      const prot100 = Number(food.proteina_100g) || 0;
      return {
        food_id: food.id,
        nome: food.nome,
        gramas,
        kcal_100g: kcal100,
        proteina_100g: prot100,
        kcal: Math.round((gramas / 100) * kcal100),
        proteina: +((gramas / 100) * prot100).toFixed(1),
      };
    }).filter(Boolean);

    if (!itens.length) {
      return toast('Adicione pelo menos um alimento do banco com a quantidade em gramas.');
    }

    const prev = S.profile.mealPlan || {};
    const list = Array.isArray(prev.refeicoes) ? [...prev.refeicoes] : [];
    const existingIdx = mpid ? list.findIndex(x => String(x.id) === String(mpid)) : -1;
    const mealObj = {
      id: existingIdx >= 0 ? list[existingIdx].id : uid(),
      horario,
      tipo,
      itens,
    };
    if (existingIdx >= 0) list[existingIdx] = mealObj;
    else list.push(mealObj);
    list.sort((a, b) => String(a.horario || '').localeCompare(String(b.horario || '')));

    S.profile.mealPlan = {
      ...prev,
      refeicoes: list,
      atualizado_em: new Date().toISOString(),
    };
    $('#meal-plan-dialog')?.close();
    commit(existingIdx >= 0 ? `${tipo} atualizado` : `${tipo} adicionado ao planejamento`);
  },

  'trainer-save-student-permissions': async f => {
    if (!canManageStudents()) return toast('Apenas profissionais autorizados podem alterar permissões.');
    const studentId = (f.student_id?.value || '').trim();
    const st = allProfilesList.find(u => String(u.id) === String(studentId));
    if (!st) return toast('Aluno não encontrado.');

    const allowNutri = canPrescribeStudentNutrition();
    const allowWorkouts = canManageStudentWorkouts();
    const nutriKeys = ['canEditWaterGoal', 'canEditMealPlan', 'canLogMeals'];
    const workoutKeys = ['canEditTrainingDays'];

    const perms = { ...getStudentPermissions(st) };
    Object.keys(DEFAULT_STUDENT_PERMISSIONS).forEach(k => {
      if (nutriKeys.includes(k) && !allowNutri) return;
      if (workoutKeys.includes(k) && !allowWorkouts) return;
      if (f[k]) perms[k] = Boolean(f[k].checked);
    });
    st.student_permissions = perms;
    st.studentPermissions = perms;
    st.notifications = { ...(st.notifications || {}), studentPermissions: perms };

    if (sb && studentId && String(studentId).length > 10) {
      try {
        const { error } = await sb.from('profiles').update({
          student_permissions: perms,
          notifications: st.notifications,
        }).eq('id', studentId);
        if (error && /column|schema cache/i.test(error.message || '')) {
          await sb.from('profiles').update({ notifications: st.notifications }).eq('id', studentId);
        }
      } catch (e) { /* salva local */ }
    }
    if (st.email) {
      const localSt = loadUserState(st.email);
      localSt.profile.studentPermissions = perms;
      localSt.notifications = { ...(localSt.notifications || {}), studentPermissions: perms };
      localStorage.setItem(userStorageKey(st.email), JSON.stringify(localSt));
    }
    render();
    toast(`Permissões de ${st.nome || 'aluno'} atualizadas`);
  },

  'trainer-save-student-nutrition': async f => {
    if (!canPrescribeStudentNutrition()) return toast('Apenas Nutricionistas podem prescrever dieta para alunos.');
    const studentId = (f.student_id?.value || '').trim();
    const st = allProfilesList.find(u => String(u.id) === String(studentId));
    if (!st) return toast('Aluno não encontrado.');

    const waterRaw = (f.water_goal_custom?.value || '').trim();
    const kcalRaw = (f.kcal_meta?.value || '').trim();
    const protRaw = (f.proteina_meta?.value || '').trim();
    const prescricao = (f.prescricao?.value || '').trim();
    const waterGoalCustom = waterRaw ? Math.round(Number(waterRaw)) : null;
    const mealPlan = {
      kcal_meta: kcalRaw ? Math.round(Number(kcalRaw)) : null,
      proteina_meta: protRaw ? Math.round(Number(protRaw)) : null,
      prescricao,
      atualizado_em: new Date().toISOString(),
    };

    st.water_goal_custom = waterGoalCustom;
    st.meal_plan = mealPlan;
    st.notifications = {
      ...(st.notifications || {}),
      waterGoalCustom,
      mealPlan,
    };

    if (sb && studentId && String(studentId).length > 10) {
      try {
        const { error } = await sb.from('profiles').update({
          water_goal_custom: waterGoalCustom,
          meal_plan: mealPlan,
          notifications: st.notifications,
        }).eq('id', studentId);
        if (error && /column|schema cache/i.test(error.message || '')) {
          await sb.from('profiles').update({ notifications: st.notifications }).eq('id', studentId);
        }
      } catch (e) { /* salva local */ }
    }
    if (st.email) {
      const localSt = loadUserState(st.email);
      localSt.profile.waterGoalCustom = waterGoalCustom;
      localSt.profile.mealPlan = mealPlan;
      localSt.notifications = { ...(localSt.notifications || {}), waterGoalCustom, mealPlan };
      localStorage.setItem(userStorageKey(st.email), JSON.stringify(localSt));
    }
    render();
    toast(`Meta de água e plano alimentar de ${st.nome || 'aluno'} salvos`);
  },

  meal: async f => {
    if (!hasStudentPermission('canLogMeals')) {
      return toast('Seu Personal Trainer desativou o registro de refeições.');
    }
    const before = score().total;
    const item = {
      id: uid(),
      tipo: f.tipo.value,
      nome: f.nome.value.trim(),
      kcal: +f.kcal.value,
      prot: +f.prot.value || 0,
      hora: timeNow(),
    };
    today().meals.push(item);
    if (sb && currentUserId) {
      try {
        const { data } = await sb.from('nutrition_logs').insert({
          user_id: currentUserId,
          data: dkey(),
          hora: item.hora,
          tipo: item.tipo,
          nome: item.nome,
          kcal: item.kcal,
          prot: item.prot,
        }).select().single();
        if (data?.id) item.id = data.id;
      } catch (e) { /* salva local */ }
    }
    const gained = score().total - before;
    commit(`${item.nome} adicionado${gained > 0 ? ` · +${gained} pts` : ''}`);
    setTimeout(() => $('#meal-nome')?.focus(), 0);
  },

  water: f => ACTIONS['add-water'](+f.ml.value),

  profile: f => {
    if (!hasStudentPermission('canEditProfileData')) return toast('Apenas o Personal Trainer pode editar seu perfil físico.');
    const dia = +f.dia.value, mes = +f.mes.value, ano = +f.ano.value;
    const idade = calcAgeFromDOB(dia, mes, ano);
    if (idade == null) return toast('Data de nascimento inválida');
    const alturaM = normalizeMeters(f.altura_m.value);
    if (!alturaM) return toast('Informe a altura em metros (ex.: 1.75)');
    Object.assign(S.profile, {
      nome: f.nome.value.trim(),
      nascimento: { dia, mes, ano },
      sexo: f.sexo.value,
      idade,
      altura_m: alturaM,
      altura: Math.round(alturaM * 100),
      peso: +f.peso.value,
      atividade: +f.atividade.value,
      objetivo: f.objetivo.value,
      configurado: true,
    });
    commit('Perfil salvo · metas atualizadas');
  },

  measure: async f => {
    if (!hasStudentPermission('canAddMeasures')) return toast('Apenas o Personal Trainer pode registrar ou editar medidas.');
    const m = { id: uid(), data: f.data.value };
    ['peso', 'cintura', 'quadril', 'peito', 'braco', 'coxa', 'gordura'].forEach(k => { if (f[k].value !== '') m[k] = +f[k].value; });
    if (Object.keys(m).length <= 2) return toast('Preencha pelo menos uma medida');

    if (sb && currentUserId) {
      try {
        const { data } = await sb.from('body_measurements').insert({
          user_id: currentUserId,
          data: m.data,
          peso: m.peso ?? null,
          cintura: m.cintura ?? null,
          quadril: m.quadril ?? null,
          peito: m.peito ?? null,
          braco: m.braco ?? null,
          coxa: m.coxa ?? null,
          gordura: m.gordura ?? null,
        }).select().single();
        if (data?.id) m.id = data.id;
      } catch (e) { /* salva local */ }
    }

    S.measures.push(m);
    const latest = [...S.measures].filter(x => x.peso).sort((a, b) => b.data.localeCompare(a.data))[0];
    if (latest) S.profile.peso = latest.peso;
    commit('Medidas salvas com sucesso');
  },

  'admin-add-sport': async f => {
    if (S.profile.role !== 'admin') return toast('Apenas administradores podem adicionar esportes.');
    const nome = (f.nome.value || '').trim();
    if (!nome) return toast('Informe o nome do esporte.');
    if (sportsList.some(x => x.nome.toLowerCase() === nome.toLowerCase())) {
      return toast(`O esporte "${nome}" já existe na lista.`);
    }
    let item = { id: uid(), nome };
    if (sb) {
      try {
        const { data, error } = await sb.from('sports_catalog').insert({ nome }).select().single();
        if (!error && data) item = data;
      } catch (e) { /* salva local */ }
    }
    saveLocalSports([...sportsList, item]);
    f.reset();
    render();
    toast(`Esporte "${nome}" adicionado ao catálogo`);
  },

  'admin-edit-sport': async f => {
    if (S.profile.role !== 'admin') return toast('Apenas administradores podem editar esportes.');
    const id = f.id.value;
    const nome = (f.nome.value || '').trim();
    if (!nome) return toast('Informe o nome do esporte.');
    if (sportsList.some(x => String(x.id) !== String(id) && x.nome.toLowerCase() === nome.toLowerCase())) {
      return toast(`Já existe um esporte chamado "${nome}".`);
    }
    if (sb) {
      try { await sb.from('sports_catalog').update({ nome }).eq('id', id); } catch (e) { /* ignora */ }
    }
    saveLocalSports(sportsList.map(x => (String(x.id) === String(id) ? { ...x, nome } : x)));
    editingSportId = null;
    render();
    toast(`Esporte atualizado para "${nome}"`);
  },

  'student-profile': async f => {
    if (!canManageStudents()) return toast('Apenas Personal Trainers e Nutricionistas podem editar dados do aluno.');
    const studentId = f.student_id.value;
    const nome = (f.nome?.value || '').trim();
    const dia = +(f.dia?.value || 1), mes = +(f.mes?.value || 1), ano = +(f.ano?.value || 2000);
    const idade = calcAgeFromDOB(dia, mes, ano);
    if (idade == null) return toast('Data de nascimento inválida');
    const alturaM = normalizeMeters(f.altura_m.value);
    if (!alturaM) return toast('Informe a altura em metros (ex.: 1.75)');
    const sexo = f.sexo?.value || 'm';
    const peso = +f.peso.value;
    const atividade = +(f.atividade?.value || 1.55);
    const objetivo = f.objetivo?.value || 'manter';
    const esporte = (f.esporte?.value || '').trim();
    const altura = Math.round(alturaM * 100);
    const metaAgua = Math.round((peso * 35) / 50) * 50;
    const nascimento = { dia, mes, ano };

    const st = allProfilesList.find(u => String(u.id) === String(studentId));
    const mergedNotif = { ...(st?.notifications || {}), esporte };

    if (sb && studentId) {
      const baseUpdate = {
        nome: nome || st?.nome || '',
        nascimento,
        idade,
        sexo,
        altura_m: alturaM,
        altura,
        peso,
        atividade,
        objetivo,
        meta_agua: metaAgua,
        notifications: mergedNotif,
        configurado: true,
      };
      try {
        const { error } = await sb.from('profiles').update({ ...baseUpdate, esporte }).eq('id', studentId);
        if (error && /column|schema cache/i.test(error.message || '')) {
          await sb.from('profiles').update(baseUpdate).eq('id', studentId);
        }
      } catch (e) { /* ignora */ }
    }

    if (st) {
      Object.assign(st, {
        nome: nome || st.nome || '',
        nascimento,
        idade,
        sexo,
        altura_m: alturaM,
        altura,
        peso,
        atividade,
        objetivo,
        esporte,
        meta_agua: metaAgua,
        notifications: mergedNotif,
      });
      if (st.email) {
        const localSt = loadUserState(st.email);
        Object.assign(localSt.profile, {
          nome: st.nome,
          nascimento,
          idade,
          sexo,
          altura_m: alturaM,
          altura,
          peso,
          atividade,
          objetivo,
          esporte,
          meta_agua: metaAgua,
          configurado: true,
        });
        localStorage.setItem(userStorageKey(st.email), JSON.stringify(localSt));
      }
    }
    render();
    toast('Dados do aluno salvos com sucesso');
  },

  'student-measure': async f => {
    if (!canManageStudents()) return toast('Apenas Personal Trainers e Nutricionistas podem registrar medidas do aluno.');
    const studentId = f.student_id.value;
    const m = { id: uid(), user_id: studentId, data: f.data.value };
    ['peso', 'cintura', 'quadril', 'peito', 'braco', 'coxa', 'gordura'].forEach(k => { if (f[k].value !== '') m[k] = +f[k].value; });
    if (Object.keys(m).length <= 3) return toast('Preencha pelo menos uma medida');

    if (sb && studentId) {
      try {
        const { data } = await sb.from('body_measurements').insert({
          user_id: studentId,
          data: m.data,
          peso: m.peso ?? null,
          cintura: m.cintura ?? null,
          quadril: m.quadril ?? null,
          peito: m.peito ?? null,
          braco: m.braco ?? null,
          coxa: m.coxa ?? null,
          gordura: m.gordura ?? null,
        }).select().single();
        if (data?.id) m.id = data.id;
      } catch (e) { /* salva local */ }
    }

    const list = (studentMeasuresMap[String(studentId)] ||= []);
    list.push(m);
    const st = allProfilesList.find(u => String(u.id) === String(studentId));
    if (st) {
      if (m.peso) {
        st.peso = m.peso;
        if (sb && studentId) {
          try { await sb.from('profiles').update({ peso: m.peso }).eq('id', studentId); } catch (e) { /* ignora */ }
        }
      }
      if (st.email) {
        const localSt = loadUserState(st.email);
        localSt.measures = list;
        if (m.peso) localSt.profile.peso = m.peso;
        localStorage.setItem(userStorageKey(st.email), JSON.stringify(localSt));
      }
    }
    render();
    toast('Medidas do aluno registradas');
  },

  workout: async f => {
    const targetUserId = f.target_user_id.value || currentUserId;
    const isForStudent = Boolean(targetUserId && String(targetUserId) !== String(currentUserId));
    if (isForStudent ? !canManagePhysicalStudentWorkouts() : !canManageOwnPhysicalWorkouts()) {
      return toast('Você não tem permissão para criar ou editar planos de treino físico.');
    }
    const exercicios = $$('.proto-row, .ex-row', f).map(r => {
      const grupo = (r.querySelector('[name="ex-grupo"]')?.value || '').trim();
      const nome = (r.querySelector('[name="ex-nome"]')?.value || '').trim();
      const observacoes = (r.querySelector('[name="ex-obs"]')?.value || '').trim();
      return {
        grupo_muscular: grupo,
        nome,
        series: Math.max(1, +(r.querySelector('[name="ex-series"]')?.value) || 1),
        reps: (r.querySelector('[name="ex-reps"]')?.value || '').trim() || '10',
        carga: '',
        observacoes,
      };
    }).filter(e => e.nome);

    if (!exercicios.length) {
      return toast('Selecione pelo menos um exercício cadastrado no banco de dados.');
    }

    const data = { nome: f.nome.value.trim(), foco: f.foco.value.trim(), exercicios };
    const targetList = isForStudent ? (studentWorkoutsMap[String(targetUserId)] ||= []) : S.workouts;
    const existing = targetList.find(x => String(x.id) === String(f.wid.value));

    if (sb && targetUserId) {
      try {
        if (existing && String(existing.id).length > 10) {
          await sb.from('workouts').update({ nome: data.nome, foco: data.foco }).eq('id', existing.id);
          await sb.from('workout_exercises').delete().eq('workout_id', existing.id);
          await insertWorkoutExercisesSafe(existing.id, exercicios);
        } else {
          const { data: wRow } = await sb.from('workouts').insert({
            user_id: targetUserId,
            trainer_id: isForStudent ? currentUserId : null,
            nome: data.nome,
            foco: data.foco,
            ordem: targetList.length + 1,
          }).select().single();
          if (wRow) {
            data.id = wRow.id;
            await insertWorkoutExercisesSafe(wRow.id, exercicios);
          }
        }
      } catch (e) { /* salva local */ }
    }

    if (isForStudent) {
      if (existing) {
        Object.assign(existing, data);
      } else {
        targetList.push({ id: data.id || uid(), user_id: targetUserId, trainer_id: currentUserId, ...data });
      }
      const stProfile = allProfilesList.find(u => String(u.id) === String(targetUserId));
      if (stProfile?.email) {
        const localSt = loadUserState(stProfile.email);
        localSt.workouts = targetList;
        localStorage.setItem(userStorageKey(stProfile.email), JSON.stringify(localSt));
      }
      $('#workout-dialog').close();
      render();
      toast(existing ? 'Plano de treino do aluno atualizado' : 'Novo plano de treino adicionado ao aluno');
      return;
    }

    if (existing) Object.assign(existing, data);
    else S.workouts.push({ id: data.id || uid(), ...data });
    $('#workout-dialog').close();
    commit(existing ? 'Treino atualizado' : 'Treino criado');
  },

  'pro-signup': async f => {
    const errEl = $('#pro-signup-error');
    if (errEl) errEl.textContent = '';

    const nome = (f.nome?.value || '').trim();
    const phone = (f.phone?.value || '').trim();
    const email = (f.email?.value || '').trim().toLowerCase();
    const senha = f.senha?.value || '';
    const selectedRoles = $$('input[name="roles"]:checked', f)
      .map(cb => cb.value)
      .filter(r => ['trainer', 'coach', 'nutritionist'].includes(r));

    if (!nome) { if (errEl) errEl.textContent = 'Informe seu nome completo.'; return; }
    if (!phone) { if (errEl) errEl.textContent = 'Informe seu telefone / WhatsApp.'; return; }
    if (!isValidEmail(email)) { if (errEl) errEl.textContent = 'Informe um endereço de Gmail válido.'; return; }
    if (senha.length < 6) { if (errEl) errEl.textContent = 'A senha deve ter no mínimo 6 caracteres.'; return; }
    if (!selectedRoles.length) { if (errEl) errEl.textContent = 'Selecione pelo menos uma área de atuação.'; return; }

    const roles = normalizeRoles(null, selectedRoles);
    const primaryRole = getPrimaryRole(roles);

    if (sb) {
      try {
        const { data, error } = await sb.auth.signUp({
          email,
          password: senha,
          options: { data: { nome, phone, role: primaryRole, roles } },
        });
        if (error) throw error;

        const userId = data.user?.id;
        if (!userId) {
          if (errEl) errEl.textContent = 'Conta criada! Verifique seu Gmail para confirmar o acesso e depois entre.';
          return;
        }

        const notifPayload = { roles, phone, proPlanStatus: 'trial' };
        const fullProfile = {
          id: userId,
          email,
          nome,
          phone,
          role: primaryRole,
          roles,
          pro_plan_status: 'trial',
          notifications: notifPayload,
        };
        const { error: profErr } = await sb.from('profiles').upsert(fullProfile, { onConflict: 'id' });
        if (profErr && /column|schema cache/i.test(profErr.message || '')) {
          await sb.from('profiles').upsert({
            id: userId,
            email,
            nome,
            role: primaryRole,
            notifications: notifPayload,
          }, { onConflict: 'id' });
        }

        if (!data.session) {
          if (errEl) errEl.textContent = 'Conta profissional criada! Confirme o e-mail enviado para o seu Gmail e faça login.';
          return;
        }

        const remoteState = await fetchUserDataFromSupabase(userId, email);
        const st = remoteState || loadUserState(email);
        st.profile.nome = nome;
        st.profile.phone = phone;
        st.profile.role = primaryRole;
        st.profile.roles = roles;
        st.profile.proPlanStatus = 'trial';

        const accs = loadAccounts();
        accs[email] = { ...(accs[email] || {}), id: userId, email, senha, role: primaryRole, roles, nome };
        saveAccounts(accs);
        await enterAppWithUser(email, st, userId);
        toast('Conta profissional criada com sucesso!');
        return;
      } catch (err) {
        if (errEl) errEl.textContent = err?.message || 'Não foi possível criar a conta profissional.';
        return;
      }
    }

    // Fallback modo local
    const accs = loadAccounts();
    if (accs[email]) {
      if (errEl) errEl.textContent = 'Este Gmail já está cadastrado.';
      return;
    }
    const localId = `local-pro-${uid()}`;
    accs[email] = { id: localId, email, senha, role: primaryRole, roles, nome, phone };
    saveAccounts(accs);
    const localSt = loadUserState(email);
    localSt.profile.nome = nome;
    localSt.profile.phone = phone;
    localSt.profile.role = primaryRole;
    localSt.profile.roles = roles;
    localSt.profile.proPlanStatus = 'trial';
    localStorage.setItem(userStorageKey(email), JSON.stringify(localSt));
    await enterAppWithUser(email, localSt, localId);
    toast('Conta profissional criada com sucesso!');
  },

  'invite-signup': async f => {
    const errEl = $('#invite-signup-error');
    if (errEl) errEl.textContent = '';

    const token = (f.invite_token?.value || extractInviteTokenFromUrl() || '').trim();
    const key = (f.verification_key?.value || '').trim().toUpperCase();
    const nome = (f.nome?.value || '').trim();
    const phone = (f.phone?.value || '').trim();
    const idade = Number(f.idade?.value || 0);
    const email = (f.email?.value || '').trim().toLowerCase();
    const senha = f.senha?.value || '';

    if (!key) { if (errEl) errEl.textContent = 'Informe a chave de verificação única enviada pelo profissional.'; return; }
    if (!nome) { if (errEl) errEl.textContent = 'Informe seu nome completo.'; return; }
    if (!phone) { if (errEl) errEl.textContent = 'Informe seu telefone / WhatsApp.'; return; }
    if (!idade || idade < 10 || idade > 110) { if (errEl) errEl.textContent = 'Informe uma idade válida.'; return; }
    if (!isValidEmail(email)) { if (errEl) errEl.textContent = 'Informe um endereço de Gmail válido.'; return; }
    if (senha.length < 6) { if (errEl) errEl.textContent = 'A senha deve ter no mínimo 6 caracteres.'; return; }

    if (sb) {
      try {
        const { data: vRes, error: vErr } = await sb.rpc('validate_invite', {
          p_token: token,
          p_key: key,
        });
        if (vErr) throw vErr;
        if (!vRes?.valid) {
          if (errEl) errEl.textContent = vRes?.error || 'Chave de verificação inválida, já utilizada ou expirada.';
          return;
        }

        const resolvedToken = vRes.token || token;
        const { data: sData, error: sErr } = await sb.auth.signUp({
          email,
          password: senha,
          options: { data: { nome, phone, idade, role: 'user', roles: ['user'] } },
        });
        if (sErr) throw sErr;

        const userId = sData.user?.id;
        if (!userId) {
          if (errEl) errEl.textContent = 'Não foi possível concluir o registro. Tente novamente.';
          return;
        }

        const { data: cRes, error: cErr } = await sb.rpc('consume_invite', {
          p_token: resolvedToken,
          p_key: key,
          p_user_id: userId,
          p_nome: nome,
          p_phone: phone,
          p_idade: idade,
        });
        if (cErr || !cRes?.ok) {
          if (errEl) errEl.textContent = cRes?.error || cErr?.message || 'Não foi possível validar o convite.';
          return;
        }

        try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignora */ }

        if (!sData.session) {
          if (errEl) errEl.textContent = 'Cadastro concluído! Confirme o link enviado ao seu Gmail e faça login.';
          return;
        }

        const remoteState = await fetchUserDataFromSupabase(userId, email);
        const st = remoteState || loadUserState(email);
        st.profile.nome = nome;
        st.profile.phone = phone;
        st.profile.idade = idade;
        st.profile.role = 'user';
        st.profile.roles = ['user'];
        st.profile.trainer_id = cRes.trainer_id || vRes.trainer_id || null;
        st.profile.trainerName = cRes.trainer_name || vRes.trainer_name || '';
        st.profile.planDueDate = cRes.plan_due_date || addDaysToDateStr(dkey(), 30);

        const accs = loadAccounts();
        accs[email] = { ...(accs[email] || {}), id: userId, email, senha, role: 'user', roles: ['user'], nome };
        saveAccounts(accs);
        await enterAppWithUser(email, st, userId);
        toast(`Bem-vindo(a), ${nome}! Conta vinculada a ${st.profile.trainerName || 'seu profissional'}.`);
        return;
      } catch (err) {
        if (errEl) errEl.textContent = err?.message || 'Erro ao concluir registro por convite.';
        return;
      }
    }

    // Fallback modo local (valida uso único e validade de 24h)
    const invites = loadLocalInvites();
    const inv = invites.find(i =>
      (!token || i.token === token)
      && String(i.verification_key || '').toUpperCase() === key
      && !i.used_at
      && Number(i.expires_at_ms || 0) > Date.now()
    );
    if (!inv) {
      if (errEl) errEl.textContent = 'Chave de verificação inválida, já utilizada ou expirada (limite de 24h).';
      return;
    }

    const accs = loadAccounts();
    if (accs[email]) {
      if (errEl) errEl.textContent = 'Este Gmail já está cadastrado.';
      return;
    }

    inv.used_at = new Date().toISOString();
    saveLocalInvites(invites.filter(i => i.token !== inv.token));

    const localId = `local-stu-${uid()}`;
    const dueDate = addDaysToDateStr(dkey(), 30);
    accs[email] = { id: localId, email, senha, role: 'user', roles: ['user'], nome, phone, idade, trainer_id: inv.trainer_id };
    saveAccounts(accs);

    const localSt = loadUserState(email);
    localSt.profile.nome = nome;
    localSt.profile.phone = phone;
    localSt.profile.idade = idade;
    localSt.profile.role = 'user';
    localSt.profile.roles = ['user'];
    localSt.profile.trainer_id = inv.trainer_id || null;
    localSt.profile.trainerName = inv.trainer_name || '';
    localSt.profile.planDueDate = dueDate;
    localStorage.setItem(userStorageKey(email), JSON.stringify(localSt));

    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignora */ }
    await enterAppWithUser(email, localSt, localId);
    toast(`Bem-vindo(a), ${nome}!`);
  },

  'settings-pix-key': async f => {
    if (!canManageStudents()) return toast('Apenas profissionais podem cadastrar chave PIX.');
    const pixKeyType = (f.pix_key_type?.value || 'cpf').trim();
    const pixKey = (f.pix_key?.value || '').trim();
    S.profile.pixKeyType = pixKeyType;
    S.profile.pixKey = pixKey;
    saveLocalState();
    await syncProfileToSupabase();
    render();
    toast(pixKey ? 'Chave PIX salva com sucesso!' : 'Chave PIX removida.');
  },

  'student-billing': async f => {
    if (!canManageStudents()) return toast('Apenas profissionais podem editar vencimentos.');
    const sid = (f.student_id?.value || '').trim();
    const st = allProfilesList.find(u => String(u.id) === sid);
    if (!st) return toast('Aluno não encontrado.');

    const planDueDate = (f.plan_due_date?.value || '').trim() || null;
    const rawAmount = (f.plan_amount?.value || '').trim();
    const planAmount = rawAmount !== '' ? Number(rawAmount) : null;
    const mergedNotif = {
      ...(st.notifications || {}),
      planDueDate: planDueDate || '',
      planAmount,
    };

    if (sb && String(st.id).length > 10) {
      try {
        const { error } = await sb.from('profiles').update({
          plan_due_date: planDueDate,
          plan_amount: planAmount,
          last_billing_notified_day: null,
          notifications: mergedNotif,
        }).eq('id', st.id);
        if (error && /column|schema cache/i.test(error.message || '')) {
          await sb.from('profiles').update({ notifications: mergedNotif }).eq('id', st.id);
        }
      } catch (e) { /* salva local */ }
    }

    st.plan_due_date = planDueDate;
    st.plan_amount = planAmount;
    st.last_billing_notified_day = null;
    st.notifications = mergedNotif;
    if (st.email) {
      const localSt = loadUserState(st.email);
      localSt.profile.planDueDate = planDueDate || '';
      localSt.profile.planAmount = planAmount;
      localStorage.setItem(userStorageKey(st.email), JSON.stringify(localSt));
    }
    render();
    toast('Vencimento e valor da mensalidade atualizados!');
  },
};

/* ---------- Eventos Globais ---------- */
document.addEventListener('click', e => {
  if (settingsDropdownOpen && !e.target.closest('.settings-menu-wrap')) {
    settingsDropdownOpen = false;
    syncSettingsDropdownUI();
  }
  if (e.target.id === 'profile-card-dialog' && e.target.open) {
    e.target.close();
    return;
  }
  if (e.target.id === 'exercise-media-dialog' && e.target.open) {
    e.target.close();
    const content = $('#exercise-media-dialog-content');
    if (content) content.innerHTML = '';
    return;
  }
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  if (btn.tagName === 'SELECT' || btn.tagName === 'INPUT') return;
  const fn = ACTIONS[btn.dataset.action];
  if (fn) { e.preventDefault(); fn(btn.dataset.id, btn); }
});

let adminMediaPreviewTimer = null;
document.addEventListener('input', e => {
  if (e.target.id === 'admin-media-url-input') {
    const url = e.target.value;
    const form = e.target.closest('form');
    const title = form?.querySelector('[name="nome"]')?.value?.trim() || 'Pré-visualização do exercício';
    clearTimeout(adminMediaPreviewTimer);
    adminMediaPreviewTimer = setTimeout(() => {
      const preview = $('#admin-media-preview');
      if (preview) preview.innerHTML = ExerciseMediaPlayer(url, title);
    }, 250);
  }
  if (e.target.matches('input[name="mp-grams"]')) {
    const row = e.target.closest('.meal-plan-row');
    if (row) updateMealPlanRowCalc(row);
  }
});

document.addEventListener('change', async e => {
  if (e.target.matches('select[name="mp-food"]')) {
    const row = e.target.closest('.meal-plan-row');
    if (row) {
      updateMealPlanRowCalc(row);
      const gramsInput = row.querySelector('input[name="mp-grams"]');
      if (gramsInput && !gramsInput.value) gramsInput.focus();
    }
    return;
  }

  // 0a. Protocolo de Treino: filtro dinâmico por Tipo / Esporte / Grupo Muscular -> Exercícios do banco
  if (e.target.id === 'proto-tipo' || e.target.id === 'proto-esporte') {
    refreshProtoDialogRows();
    return;
  }
  if (e.target.matches('select[name="pr-grupo"]')) {
    const row = e.target.closest('.proto-row');
    const f = $('#protocol-form');
    if (row && f) {
      populateProtoExerciseSelect(row, f.tipo?.value || 'fisico', f.esporte?.value || '', e.target.value, '');
    }
    return;
  }

  // 0b. Diálogo de Treino Físico: filtro por Grupo Muscular -> Exercícios do banco + preenchimento via Protocolo -> Treino
  if (e.target.matches('select[name="ex-grupo"]')) {
    const row = e.target.closest('.proto-row');
    if (row) populateWorkoutExerciseSelect(row, e.target.value, '');
    return;
  }
  if (e.target.id === 'wf-protocol-select') {
    const val = e.target.value;
    if (!val) return;
    const [pid, idxStr] = val.split('::');
    const proto = workoutProtocols.find(p => String(p.id) === String(pid));
    if (!proto) return;
    const treinos = normalizeProtocolTreinos(proto);
    const tr = treinos[Number(idxStr) || 0] || treinos[0];
    if (!tr) return;
    const f = $('#workout-form');
    if (f) {
      f.nome.value = tr.nome || proto.nome || '';
      f.foco.value = tr.foco || proto.foco || '';
      $('#ex-rows').innerHTML = '';
      (tr.exercicios?.length ? tr.exercicios : [undefined]).forEach(ex => addExRow(ex));
      toast(`${proto.nome} → ${tr.nome} carregado — edite se quiser e salve.`);
    }
    return;
  }
  if (e.target.id === 'swf-protocol-select') {
    const val = e.target.value;
    if (!val) return;
    const [pid, idxStr] = val.split('::');
    const proto = workoutProtocols.find(p => String(p.id) === String(pid));
    if (!proto) return;
    const treinos = normalizeProtocolTreinos(proto);
    const tr = treinos[Number(idxStr) || 0] || treinos[0];
    if (!tr) return;
    const f = $('#sport-workout-form');
    if (f) {
      if (proto.esporte && $('#swf-esporte')) {
        const espSel = $('#swf-esporte');
        if (![...espSel.options].some(o => o.value.toLowerCase() === String(proto.esporte).toLowerCase())) {
          const opt = document.createElement('option');
          opt.value = proto.esporte;
          opt.textContent = proto.esporte;
          espSel.appendChild(opt);
        }
        espSel.value = proto.esporte;
      }
      f.nome.value = tr.nome ? `${proto.nome} — ${tr.nome}` : (proto.nome || '');
      f.foco.value = tr.foco || proto.foco || '';
      $('#sw-rows').innerHTML = '';
      (tr.exercicios?.length ? tr.exercicios : [undefined]).forEach(ex => addSwRow(ex));
      toast(`${proto.nome} → ${tr.nome} carregado — edite se quiser e salve.`);
    }
    return;
  }

  // 0. Fotos de treino (caso existam)
  if (e.target.id === 'exec-start-photo-input') {
    const file = e.target.files?.[0];
    if (!file || !activeExecution) return;
    try {
      activeExecution.startPhotoUrl = await resizePhotoFile(file, 540);
      render();
      toast('Foto de início anexada');
    } catch (err) {
      toast('Não foi possível processar a foto de início.');
    }
    return;
  }

  if (e.target.id === 'exec-end-photo-input') {
    const file = e.target.files?.[0];
    if (!file || !activeExecution) return;
    try {
      activeExecution.endPhotoUrl = await resizePhotoFile(file, 540);
      render();
      toast('Foto final anexada');
    } catch (err) {
      toast('Não foi possível processar a foto final.');
    }
    return;
  }

  // 1. Upload de foto de perfil (redimensiona para manter leve)
  if (e.target.id === 'avatar-file-input') {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        S.profile.avatarUrl = canvas.toDataURL('image/jpeg', 0.82);
        commit('Foto de perfil atualizada');
      };
      img.onerror = () => toast('Não foi possível ler a imagem selecionada.');
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    return;
  }

  // 2. Switches booleanos de lembretes (Hidratação, Alimentação, Treino)
  if (e.target.matches('input[data-action="toggle-reminder"]')) {
    const key = e.target.dataset.id;
    const allowed = ['waterEnabled', 'mealEnabled', 'workoutEnabled'];
    if (!allowed.includes(key)) return;
    const isChecked = Boolean(e.target.checked);
    S.notifications[key] = isChecked;
    if (key === 'waterEnabled') {
      const intervalMin = Math.max(1, Number(S.notifications.waterIntervalMin) || 30);
      await enableAndSyncWaterPush({ enabled: isChecked, intervalMin });
      scheduleExactWaterTimer(false);
    } else if (key === 'mealEnabled' || key === 'workoutEnabled') {
      await syncAlarmPushSettingsToSupabase({ ensureSubscription: isChecked });
    }
    const labels = {
      waterEnabled: 'Lembrete de Hidratação',
      mealEnabled: 'Lembrete de Alimentação',
      workoutEnabled: 'Lembrete de Treino',
    };
    commit(`${labels[key]} ${S.notifications[key] ? 'habilitado' : 'desabilitado'}`);
    return;
  }

  // 3. Switch booleano para habilitar/desabilitar Planilha de Treinos Esportivos do aluno
  if (e.target.matches('input[data-action="toggle-student-sport-plan"]')) {
    if (!canManageSportStudentWorkouts()) return toast('Apenas o Técnico pode alterar esta opção.');
    const studentId = e.target.dataset.id;
    const enabled = Boolean(e.target.checked);
    const st = allProfilesList.find(u => String(u.id) === String(studentId));
    const mergedNotif = { ...(st?.notifications || {}), sportPlanEnabled: enabled };

    if (sb && studentId) {
      try {
        const { error } = await sb.from('profiles')
          .update({ sport_plan_enabled: enabled, notifications: mergedNotif })
          .eq('id', studentId);
        if (error && /column|schema cache/i.test(error.message || '')) {
          await sb.from('profiles').update({ notifications: mergedNotif }).eq('id', studentId);
        }
      } catch (err) { /* ignora */ }
    }
    if (st) {
      st.sport_plan_enabled = enabled;
      st.notifications = mergedNotif;
      if (st.email) {
        const localSt = loadUserState(st.email);
        localSt.profile.sportPlanEnabled = enabled;
        localStorage.setItem(userStorageKey(st.email), JSON.stringify(localSt));
      }
    }
    if (String(studentId) === String(currentUserId)) {
      S.profile.sportPlanEnabled = enabled;
      saveLocalState();
    }
    render();
    toast(enabled ? 'Treinos Esportivos habilitados para o aluno' : 'Treinos Esportivos desabilitados para o aluno');
    return;
  }

  // 4. Checkboxes de múltiplos cargos ilimitados no Painel Admin
  if (e.target.matches('input[data-action="toggle-user-role"]')) {
    if (!isRealAdmin()) {
      e.target.checked = !e.target.checked;
      return toast('Apenas administradores podem alterar cargos.');
    }
    const userId = e.target.dataset.userId;
    const userEmail = e.target.dataset.userEmail;
    const targetRole = e.target.dataset.role;
    const checked = Boolean(e.target.checked);
    const u = allProfilesList.find(x => String(x.id) === String(userId) || x.email === userEmail);
    const currentRoles = u ? getUserRoles(u) : ['user'];

    let nextRoles = checked
      ? [...new Set([...currentRoles, targetRole])]
      : currentRoles.filter(r => r !== targetRole);

    if (!nextRoles.length) {
      nextRoles = ['user'];
      toast('O usuário precisa ter pelo menos 1 cargo (mantido como Aluno).');
    }
    const nextPrimary = getPrimaryRole(nextRoles);
    const mergedNotif = { ...(u?.notifications || {}), roles: nextRoles };

    if (sb && userId) {
      try {
        const { error } = await sb.from('profiles')
          .update({ role: nextPrimary, roles: nextRoles, notifications: mergedNotif })
          .eq('id', userId);
        if (error && /column|schema cache/i.test(error.message || '')) {
          await sb.from('profiles').update({ role: nextPrimary, notifications: mergedNotif }).eq('id', userId);
        }
      } catch (err) { /* ignora */ }
    }
    if (u) {
      u.role = nextPrimary;
      u.roles = nextRoles;
      u.notifications = mergedNotif;
    }
    const accs = loadAccounts();
    if (userEmail && accs[userEmail]) {
      accs[userEmail].role = nextPrimary;
      accs[userEmail].roles = nextRoles;
      saveAccounts(accs);
    }
    if (userEmail === currentUserEmail) {
      S.profile.role = nextPrimary;
      S.profile.roles = nextRoles;
      saveLocalState();
    }
    toast(`Cargos de ${u?.nome || userEmail || userId}: ${formatRolesLabels(nextRoles, true)}`);
    render();
    return;
  }

  const sel = e.target.closest('select[data-action]');
  if (!sel) return;
  const action = sel.dataset.action;
  const userId = sel.dataset.userId;
  const userEmail = sel.dataset.userEmail;

  if (action === 'select-student-class') {
    studentSelectedClassId = sel.value;
    render();
    return;
  }

  if (action === 'change-user-role') {
    if (!isRealAdmin()) return toast('Apenas administradores podem alterar funções.');
    const newRole = sel.value;
    const nextRoles = normalizeRoles(newRole, [newRole]);
    if (sb) {
      try {
        const { error } = await sb.from('profiles').update({ role: newRole, roles: nextRoles }).eq('id', userId);
        if (error && /column|schema cache/i.test(error.message || '')) {
          await sb.from('profiles').update({ role: newRole }).eq('id', userId);
        }
      } catch (err) { /* ignora */ }
    }
    const u = allProfilesList.find(x => String(x.id) === String(userId) || x.email === userEmail);
    if (u) { u.role = newRole; u.roles = nextRoles; }
    const accs = loadAccounts();
    if (userEmail && accs[userEmail]) {
      accs[userEmail].role = newRole;
      accs[userEmail].roles = nextRoles;
      saveAccounts(accs);
    }
    if (userEmail === currentUserEmail) {
      S.profile.role = newRole;
      S.profile.roles = nextRoles;
      saveLocalState();
    }
    toast(`Função de ${userEmail || userId} alterada para "${ROLE_LABELS[newRole] || newRole}"`);
    render();
  }

  if (action === 'assign-user-trainer') {
    if (!isRealAdmin()) return toast('Apenas administradores podem vincular profissionais.');
    const trainerId = sel.value || null;
    const trObj = trainerId ? allProfilesList.find(t => String(t.id) === String(trainerId)) : null;
    const trainerName = trObj ? (trObj.nome || trObj.email || '') : '';
    const u = allProfilesList.find(x => String(x.id) === String(userId) || x.email === userEmail);
    const mergedNotif = { ...(u?.notifications || {}), trainerName };
    if (sb) {
      try { await sb.from('profiles').update({ trainer_id: trainerId, notifications: mergedNotif }).eq('id', userId); } catch (err) { /* ignora */ }
    }
    if (u) {
      u.trainer_id = trainerId;
      u.notifications = mergedNotif;
    }
    const accs = loadAccounts();
    if (userEmail && accs[userEmail]) {
      accs[userEmail].trainer_id = trainerId;
      saveAccounts(accs);
    }
    toast('Vínculo de profissional atualizado');
  }
});

document.addEventListener('submit', e => {
  const f = e.target, fn = FORMS[f.dataset.form];
  if (!fn) return;
  e.preventDefault();
  fn(f);
});

document.addEventListener('input', e => {
  if (e.target.id === 'meal-nome') {
    const food = FOODS.find(f => f[0] === e.target.value);
    if (food) { $('#meal-kcal').value = food[1]; $('#meal-prot').value = food[2]; }
  }
  if (activeExecution && (e.target.id === 'exec-min' || e.target.id === 'exec-tipo')) {
    activeExecution.min = +($('#exec-min')?.value || 60);
    activeExecution.tipo = $('#exec-tipo')?.value || 'musculacao';
  }
});

// Padrão Global de Transição Suave por Arraste Horizontal (live drag + snap) para Top Tabs:
// Suporta Nutrição, Turmas (class-tabs) e Editor do Aluno (student-editor)
const NUTRI_TABS_ORDER = ['resumo', 'agua', 'calorias'];
const TRAINING_TABS_ORDER = ['resumo', 'fisico', 'esportivo'];
const MEDIDAS_TABS_ORDER = ['resumo', 'perfil', 'medidas'];
let activeStudentEditorSections = ['dados', 'medidas', 'treinos', 'permissoes'];

function setNutriTabSmooth(tabId) {
  const validTab = NUTRI_TABS_ORDER.includes(tabId) ? tabId : 'resumo';
  nutriTab = validTab;
  const idx = NUTRI_TABS_ORDER.indexOf(validTab);
  const track = $('#nutri-swipe-track');
  if (track) {
    track.style.transition = 'transform .36s cubic-bezier(.22, 1, .36, 1)';
    track.style.transform = `translate3d(-${idx * 33.333333}%, 0, 0)`;
    $$('#nutri-top-tabs .top-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.id === validTab);
    });
  } else {
    render();
  }
}

function setSwipeGroupSmooth(group, nextIdx) {
  const viewport = document.querySelector(`.swipe-viewport[data-swipe-group="${group}"]`);
  const track = viewport?.querySelector('.swipe-track');
  if (!viewport || !track) return false;
  const count = Math.max(1, Number(viewport.dataset.swipeCount) || 1);
  const safeIdx = Math.max(0, Math.min(count - 1, Number(nextIdx) || 0));
  const stepPct = 100 / count;
  viewport.dataset.swipeIndex = String(safeIdx);
  track.style.transition = 'transform .36s cubic-bezier(.22, 1, .36, 1)';
  track.style.transform = `translate3d(-${safeIdx * stepPct}%, 0, 0)`;

  if (group === 'class-tabs' && editingClassWorkoutsId) {
    const tabs = getClassTabs(editingClassWorkoutsId);
    const targetTab = tabs[safeIdx];
    if (targetTab) {
      selectedClassWorkoutId = String(targetTab.id);
      classTabMenuOpen = false;
      $$('#class-top-tabs .top-tab').forEach(btn => {
        const isAct = String(btn.dataset.id) === String(targetTab.id);
        btn.classList.toggle('active', isAct);
        if (isAct && btn.scrollIntoView) {
          btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    }
  } else if (group === 'student-editor') {
    const order = activeStudentEditorSections.length ? activeStudentEditorSections : ['dados', 'medidas', 'treinos', 'permissoes'];
    const sec = order[safeIdx] || 'dados';
    editingStudentSection = sec;
    $$('#student-editor-top-tabs .top-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.id === sec);
    });
  } else if (group === 'medidas') {
    const tab = MEDIDAS_TABS_ORDER[safeIdx] || 'resumo';
    medidasTab = tab;
    $$('#medidas-top-tabs .top-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.id === tab);
    });
  } else if (group === 'my-training') {
    const tab = TRAINING_TABS_ORDER[safeIdx] || 'resumo';
    myTrainingTab = tab;
    $$('#my-training-top-tabs .top-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.id === tab);
    });
  } else if (group === 'inicio-pro') {
    const order = activeInicioProTabs.length ? activeInicioProTabs : ['pessoal'];
    const tab = order[safeIdx] || order[0];
    inicioProTab = tab;
    $$('#inicio-pro-top-tabs .top-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.id === tab);
    });
  }
  return true;
}

let swipeState = null;

function resolveSwipeContext(target) {
  if (currentArea !== 'app') return null;
  if (target.closest('input, select, textarea, .table-wrap, .class-tabs-scroll')) return null;

  // 1. Nutrição
  if (route === 'nutricao' && target.closest('#screen-nutricao')) {
    const viewport = $('#nutri-swipe-viewport');
    const track = $('#nutri-swipe-track');
    if (viewport && track) {
      return {
        group: 'nutri',
        viewport,
        track,
        count: NUTRI_TABS_ORDER.length,
        idx: Math.max(0, NUTRI_TABS_ORDER.indexOf(nutriTab)),
      };
    }
  }

  // 2. Qualquer .swipe-viewport genérico (Turma, Editor do Aluno, etc.)
  const vp = target.closest('.swipe-viewport[data-swipe-group]');
  if (vp) {
    const track = vp.querySelector('.swipe-track');
    const count = Math.max(1, Number(vp.dataset.swipeCount) || 1);
    const idx = Math.max(0, Math.min(count - 1, Number(vp.dataset.swipeIndex) || 0));
    if (track && count > 1) {
      return { group: vp.dataset.swipeGroup, viewport: vp, track, count, idx };
    }
  }
  return null;
}

document.addEventListener('touchstart', e => {
  if (e.touches.length !== 1) { swipeState = null; return; }
  const ctx = resolveSwipeContext(e.target);
  if (!ctx) { swipeState = null; return; }
  swipeState = {
    ...ctx,
    startX: e.touches[0].clientX,
    startY: e.touches[0].clientY,
    startAt: Date.now(),
    locked: false,
  };
}, { passive: true });

document.addEventListener('touchmove', e => {
  if (!swipeState || e.touches.length !== 1) return;
  const dx = e.touches[0].clientX - swipeState.startX;
  const dy = e.touches[0].clientY - swipeState.startY;

  if (!swipeState.locked) {
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
      swipeState = null; // usuário rolando verticalmente
      return;
    }
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      swipeState.locked = true;
    } else {
      return;
    }
  }

  const { viewport, track, count, idx } = swipeState;
  const width = viewport.clientWidth || 1;
  let adjustedDx = dx;
  if ((idx === 0 && dx > 0) || (idx === count - 1 && dx < 0)) {
    adjustedDx = dx * 0.28;
  }
  const stepPct = 100 / count;
  const basePct = -(idx * stepPct);
  const deltaPct = (adjustedDx / width) * stepPct;
  track.style.transition = 'none';
  track.style.transform = `translate3d(${basePct + deltaPct}%, 0, 0)`;
}, { passive: true });

document.addEventListener('touchend', e => {
  if (!swipeState || !e.changedTouches.length) { swipeState = null; return; }
  const st = swipeState;
  swipeState = null;

  const dx = e.changedTouches[0].clientX - st.startX;
  const dy = e.changedTouches[0].clientY - st.startY;
  const dt = Math.max(1, Date.now() - st.startAt);
  const velocity = Math.abs(dx) / dt;
  const shouldSwitch = (Math.abs(dx) >= 52 || (velocity > 0.35 && Math.abs(dx) >= 28)) && Math.abs(dx) > Math.abs(dy) * 1.15;

  let nextIdx = st.idx;
  if (shouldSwitch) {
    nextIdx = dx < 0 ? Math.min(st.count - 1, st.idx + 1) : Math.max(0, st.idx - 1);
  }

  if (st.locked || nextIdx !== st.idx) {
    if (st.group === 'nutri') {
      setNutriTabSmooth(NUTRI_TABS_ORDER[nextIdx]);
    } else {
      setSwipeGroupSmooth(st.group, nextIdx);
    }
    if (nextIdx !== st.idx) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}, { passive: true });

window.addEventListener('hashchange', go);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && currentUserEmail) {
    checkPeriodicNotifications();
  }
});

let lastDay = dkey();
setInterval(() => {
  if (dkey() !== lastDay) { lastDay = dkey(); if (currentUserEmail) render(); }
  if (currentUserEmail) {
    if (activeExecution?.phase === 'running' && activeExecution.startedAt) {
      const swEl = $('#exec-stopwatch');
      if (swEl) swEl.textContent = formatStopwatch(Date.now() - activeExecution.startedAt);
    }
    const cd = $('#water-timer-countdown');
    if (cd) {
      const k = dkey();
      cd.value = S.notifications.waterEnabled === false
        ? 'Lembrete desativado'
        : (waterOf(k) >= waterGoal(k)
          ? 'Meta de água concluída hoje'
          : formatWaterCountdown((S.notifications.nextWaterRemindAt || (Date.now() + getWaterIntervalMs())) - Date.now()));
    }
    checkPeriodicNotifications();
  }
}, 1000);

/* ---------- Inicialização ---------- */
(async function bootstrap() {
  await registerServiceWorker();
  catalogExercises = loadLocalCatalog();
  sportsList = loadLocalSports();
  sportWorkoutsCatalog = loadLocalSportWorkouts();
  trainerClasses = loadLocalClasses();
  classWorkoutsMap = loadLocalClassWorkouts();
  workoutProtocols = loadLocalProtocols();
  aiSettings = loadLocalAiSettings();
  await initSupabase();

  const hasInviteUrl = Boolean(extractInviteTokenFromUrl()) || String(location.hash || '').startsWith('#/convite');
  if (hasInviteUrl) {
    render();
    const handled = await checkIncomingInviteUrl();
    if (!handled) setAuthMode('invite');
    return;
  }

  if (sb) {
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (session?.user) {
        const email = session.user.email;
        const userId = session.user.id;
        const remote = await fetchUserDataFromSupabase(userId, email);
        await enterAppWithUser(email, remote || loadUserState(email), userId);
        if ('Notification' in window && Notification.permission === 'granted') {
          subscribeUserToWebPush();
        }
        return;
      }
    } catch (e) { /* fallback sessão local */ }
  }

  try {
    const savedRaw = localStorage.getItem(SESSION_KEY);
    if (savedRaw) {
      const parsed = JSON.parse(savedRaw);
      const email = parsed?.email || savedRaw;
      const userId = parsed?.id || email;
      const state = loadUserState(email);
      await enterAppWithUser(email, state, userId);
      if ('Notification' in window && Notification.permission === 'granted') {
        subscribeUserToWebPush();
      }
      return;
    }
  } catch (e) { /* ignora */ }

  render();
})();
