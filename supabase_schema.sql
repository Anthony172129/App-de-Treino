-- =============================================================================
-- PULSO — SCHEMA COMPLETO DO BANCO DE DADOS (SUPABASE / POSTGRESQL)
-- Inclui:
--   1. Controle de Acesso Baseado em Roles (RBAC): 'admin', 'trainer', 'user'
--   2. Trigger automático de criação de perfil em auth.users
--   3. Catálogo Base de Exercícios para IA (exercises_catalog)
--   4. Fichas de Treino (workouts), Exercícios da Ficha (workout_exercises) e Sessões Concluídas (workout_sessions)
--   5. Logs de Alimentação (nutrition_logs), Hidratação (hydration_logs) e Medidas Corporais (body_measurements)
--   6. Configurações do Motor de IA (ai_settings)
--   7. Políticas completas de Row Level Security (RLS) para user, trainer e admin
-- =============================================================================

-- Extensão para geração de UUIDs
create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. TABELA: public.profiles (Vinculada ao auth.users via Trigger)
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  nome text not null default '',
  role text not null default 'user' check (role in ('admin', 'trainer', 'user')),
  trainer_id uuid references public.profiles(id) on delete set null,
  sexo text not null default 'm' check (sexo in ('m', 'f')),
  nascimento jsonb not null default '{"dia": 1, "mes": 1, "ano": 2000}'::jsonb,
  idade integer not null default 25,
  altura numeric(5,2) not null default 175, -- em cm (ex: 175)
  altura_m numeric(4,2) not null default 1.75, -- em metros (ex: 1.75)
  peso numeric(5,2) not null default 75.0,
  atividade numeric(4,3) not null default 1.55,
  objetivo text not null default 'manter' check (objetivo in ('perder', 'manter', 'ganhar')),
  meta_agua integer not null default 2650,
  meta_calorias integer not null default 2200,
  pontuacao integer not null default 0,
  best_streak integer not null default 0,
  training_days integer[] not null default array[1, 2, 3, 4, 5, 6],
  last_workout_at bigint not null default 0,
  missed_reasons jsonb not null default '[]'::jsonb,
  notifications jsonb not null default '{
    "enabled": true,
    "waterIntervalMin": 90,
    "mealHours": [8, 12, 16, 20],
    "lastWaterRemindAt": 0,
    "nextWaterRemindAt": 0,
    "lastMealRemindHour": -1,
    "lastMissedPromptAt": 0
  }'::jsonb,
  configurado boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índices para buscas rápidas por role e vínculo de personal trainer
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_trainer_id on public.profiles(trainer_id);

-- =============================================================================
-- 2. FUNÇÕES AUXILIARES DE RBAC (SECURITY DEFINER PARA EVITAR RECURSÃO EM RLS)
-- =============================================================================
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'user');
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.get_my_role() = 'admin';
$$;

create or replace function public.is_trainer_of(student_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = student_uuid
      and trainer_id = auth.uid()
  ) and public.get_my_role() in ('trainer', 'admin');
$$;

-- Trigger de atualização automática de updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Trigger automático que cria o registro em public.profiles + fichas iniciais ao cadastrar em auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_peso numeric := coalesce((new.raw_user_meta_data->>'peso')::numeric, 75);
  v_altura_m numeric := coalesce((new.raw_user_meta_data->>'altura_m')::numeric, 1.75);
  v_altura_cm numeric := round(v_altura_m * 100);
  v_idade integer := coalesce((new.raw_user_meta_data->>'idade')::integer, 25);
  v_sexo text := coalesce(new.raw_user_meta_data->>'sexo', 'm');
  v_objetivo text := coalesce(new.raw_user_meta_data->>'objetivo', 'manter');
  v_role text := coalesce(new.raw_user_meta_data->>'role', 'user');
  v_trainer_id uuid := nullif(new.raw_user_meta_data->>'trainer_id', '')::uuid;
  v_meta_agua integer := round((v_peso * 35) / 50.0) * 50;
  v_w_a uuid;
  v_w_b uuid;
  v_w_c uuid;
begin
  if v_role not in ('admin', 'trainer', 'user') then
    v_role := 'user';
  end if;

  insert into public.profiles (
    id, email, nome, role, trainer_id, sexo, nascimento, idade, altura, altura_m, peso,
    atividade, objetivo, meta_agua, configurado
  ) values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)),
    v_role,
    v_trainer_id,
    v_sexo,
    coalesce(new.raw_user_meta_data->'nascimento', '{"dia": 1, "mes": 1, "ano": 2000}'::jsonb),
    v_idade,
    v_altura_cm,
    v_altura_m,
    v_peso,
    coalesce((new.raw_user_meta_data->>'atividade')::numeric, 1.55),
    v_objetivo,
    v_meta_agua,
    true
  )
  on conflict (id) do nothing;

  -- Cria medida corporal inicial
  insert into public.body_measurements (user_id, data, peso)
  values (new.id, current_date, v_peso);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- =============================================================================
-- 3. TABELA: public.exercises_catalog (Catálogo Base para Geração de Treinos IA)
-- =============================================================================
create table if not exists public.exercises_catalog (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  grupo_muscular text not null,
  equipamento text not null default 'Livre',
  nivel text not null default 'intermediario' check (nivel in ('iniciante', 'intermediario', 'avancado')),
  media_url text default '',
  instrucoes text default '',
  ativo_ia boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Seed inicial do catálogo de exercícios para a futura IA consultar
insert into public.exercises_catalog (nome, grupo_muscular, equipamento, nivel, media_url, instrucoes)
select * from (values
  ('Supino reto com barra', 'Peito', 'Barra e Banco', 'intermediario', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600', 'Mantenha escápulas retraídas e desça a barra até a linha do esterno.'),
  ('Supino inclinado com halteres', 'Peito', 'Halteres e Banco 30°', 'intermediario', '', 'Foco na porção clavicular do peitoral.'),
  ('Crucifixo na máquina (Peck Deck)', 'Peito', 'Máquina', 'iniciante', '', 'Movimento amplo controlando a fase excêntrica.'),
  ('Puxada frontal aberta', 'Costas', 'Polia Alta', 'iniciante', '', 'Traga a barra em direção à parte superior do peito.'),
  ('Remada curvada pronada', 'Costas', 'Barra Livre', 'avancado', '', 'Coluna neutra e tronco inclinado a 45 graus.'),
  ('Agachamento livre com barra', 'Pernas', 'Barra e Gaiola', 'avancado', '', 'Joelho alinhado com a ponta dos pés, descendo até quebrar a paralela.'),
  ('Leg press 45°', 'Pernas', 'Máquina Leg Press', 'intermediario', '', 'Não trave os joelhos na extensão total.'),
  ('Cadeira extensora', 'Pernas', 'Máquina', 'iniciante', '', 'Segure 1 segundo no pico de contração.'),
  ('Mesa flexora', 'Pernas', 'Máquina', 'iniciante', '', 'Mantenha o quadril apoiado no banco durante toda a execução.'),
  ('Desenvolvimento com halteres', 'Ombros', 'Halteres', 'intermediario', '', 'Empurre os halteres acima da cabeça sem arquear a lombar.'),
  ('Elevação lateral', 'Ombros', 'Halteres', 'iniciante', '', 'Eleve até a linha dos ombros com leve flexão de cotovelos.'),
  ('Tríceps corda na polia', 'Tríceps', 'Polia Alta', 'iniciante', '', 'Mantenha os cotovelos fixos ao lado do tronco.'),
  ('Rosca direta com barra W', 'Bíceps', 'Barra W', 'iniciante', '', 'Evite balançar o tronco durante a subida.')
) as seed(nome, grupo_muscular, equipamento, nivel, media_url, instrucoes)
where not exists (select 1 from public.exercises_catalog limit 1);

-- =============================================================================
-- 4. TABELA: public.ai_settings (Configurações de Geração de Treino por IA)
-- =============================================================================
create table if not exists public.ai_settings (
  id integer primary key default 1 check (id = 1),
  modelo text not null default 'gemini-2.5-flash',
  temperatura numeric(3,2) not null default 0.40,
  max_exercicios_por_treino integer not null default 6,
  priorizar_catalogo boolean not null default true,
  prompt_sistema text not null default 'Você é um fisiologista do exercício e personal trainer especialista. Monte fichas de treino personalizadas usando exclusivamente os exercícios ativos na tabela exercises_catalog.',
  updated_at timestamptz not null default now()
);

insert into public.ai_settings (id) values (1) on conflict (id) do nothing;

-- =============================================================================
-- 5. TABELAS: public.workouts, public.workout_exercises, public.workout_sessions
-- =============================================================================
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  trainer_id uuid references public.profiles(id) on delete set null,
  nome text not null,
  foco text not null default '',
  gerado_por_ia boolean not null default false,
  ordem integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workouts_user_id on public.workouts(user_id);
create index if not exists idx_workouts_trainer_id on public.workouts(trainer_id);

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  catalog_exercise_id uuid references public.exercises_catalog(id) on delete set null,
  nome text not null,
  series integer not null default 3,
  reps text not null default '10-12',
  carga text not null default '',
  ordem integer not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_exercises_workout_id on public.workout_exercises(workout_id);

-- Histórico de execuções/sessões de treino concluídas (Série por Série)
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  workout_id uuid references public.workouts(id) on delete set null,
  data date not null default current_date,
  hora text not null default '12:00',
  nome text not null,
  tipo text not null default 'musculacao',
  min integer not null default 60,
  kcal integer not null default 300,
  detalhes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_sessions_user_date on public.workout_sessions(user_id, data);

-- =============================================================================
-- 6. TABELA: public.nutrition_logs (Registros Diários de Alimentação / Calorias)
-- =============================================================================
create table if not exists public.nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  data date not null default current_date,
  hora text not null default '12:00',
  tipo text not null default 'Almoço',
  nome text not null,
  kcal integer not null default 0,
  prot numeric(6,2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_nutrition_logs_user_date on public.nutrition_logs(user_id, data);

-- =============================================================================
-- 7. TABELA: public.hydration_logs (Registros Diários de Água + Reposição de Suor)
-- =============================================================================
create table if not exists public.hydration_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  data date not null default current_date,
  hora text not null default '12:00',
  ml integer not null check (ml > 0),
  durante_treino boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_hydration_logs_user_date on public.hydration_logs(user_id, data);

-- =============================================================================
-- 8. TABELA: public.body_measurements (Medidas Corporais & Evolução de Peso)
-- =============================================================================
create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  data date not null default current_date,
  peso numeric(5,2),
  cintura numeric(5,2),
  quadril numeric(5,2),
  peito numeric(5,2),
  braco numeric(5,2),
  coxa numeric(5,2),
  gordura numeric(5,2),
  created_at timestamptz not null default now()
);

create index if not exists idx_body_measurements_user_date on public.body_measurements(user_id, data);

-- =============================================================================
-- 9. ROW LEVEL SECURITY (RLS) — POLÍTICAS DE SEGURANÇA POR ROLE
--    - 'user': acessa e edita apenas seus próprios dados
--    - 'trainer': acessa seus próprios dados e os dados dos alunos vinculados a ele (trainer_id = auth.uid())
--    - 'admin': permissão total (CRUD completo em todas as tabelas, inclusive catálogo de exercícios)
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.exercises_catalog enable row level security;
alter table public.ai_settings enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.hydration_logs enable row level security;
alter table public.body_measurements enable row level security;

-- ---------------- PROFILES ----------------
drop policy if exists "profiles_select_policy" on public.profiles;
create policy "profiles_select_policy" on public.profiles
for select to authenticated
using (
  id = auth.uid()
  or public.is_admin()
  or (public.get_my_role() = 'trainer' and trainer_id = auth.uid())
);

drop policy if exists "profiles_insert_policy" on public.profiles;
create policy "profiles_insert_policy" on public.profiles
for insert to authenticated
with check (
  id = auth.uid()
  or public.is_admin()
  or (public.get_my_role() = 'trainer' and trainer_id = auth.uid() and role = 'user')
);

drop policy if exists "profiles_update_policy" on public.profiles;
create policy "profiles_update_policy" on public.profiles
for update to authenticated
using (
  id = auth.uid()
  or public.is_admin()
  or (public.get_my_role() = 'trainer' and trainer_id = auth.uid())
)
with check (
  id = auth.uid()
  or public.is_admin()
  or (public.get_my_role() = 'trainer' and trainer_id = auth.uid())
);

drop policy if exists "profiles_delete_policy" on public.profiles;
create policy "profiles_delete_policy" on public.profiles
for delete to authenticated
using (public.is_admin());

-- ---------------- EXERCISES_CATALOG ----------------
drop policy if exists "catalog_select_all" on public.exercises_catalog;
create policy "catalog_select_all" on public.exercises_catalog
for select to authenticated
using (true);

drop policy if exists "catalog_admin_all" on public.exercises_catalog;
create policy "catalog_admin_all" on public.exercises_catalog
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------- AI_SETTINGS ----------------
drop policy if exists "ai_settings_select" on public.ai_settings;
create policy "ai_settings_select" on public.ai_settings
for select to authenticated
using (true);

drop policy if exists "ai_settings_admin_all" on public.ai_settings;
create policy "ai_settings_admin_all" on public.ai_settings
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------- WORKOUTS (Aluno apenas visualiza; Personal/Admin criam, editam e excluem) ----------------
drop policy if exists "workouts_access_policy" on public.workouts;
drop policy if exists "workouts_select_policy" on public.workouts;
create policy "workouts_select_policy" on public.workouts
for select to authenticated
using (
  user_id = auth.uid()
  or trainer_id = auth.uid()
  or public.is_trainer_of(user_id)
  or public.is_admin()
);

drop policy if exists "workouts_write_policy" on public.workouts;
create policy "workouts_write_policy" on public.workouts
for all to authenticated
using (
  public.is_admin()
  or (
    public.get_my_role() = 'trainer'
    and (user_id = auth.uid() or trainer_id = auth.uid() or public.is_trainer_of(user_id))
  )
)
with check (
  public.is_admin()
  or (
    public.get_my_role() = 'trainer'
    and (user_id = auth.uid() or trainer_id = auth.uid() or public.is_trainer_of(user_id))
  )
);

-- ---------------- WORKOUT_EXERCISES (Aluno apenas visualiza; Personal/Admin criam, editam e excluem) ----------------
drop policy if exists "workout_exercises_access_policy" on public.workout_exercises;
drop policy if exists "workout_exercises_select_policy" on public.workout_exercises;
create policy "workout_exercises_select_policy" on public.workout_exercises
for select to authenticated
using (
  exists (
    select 1 from public.workouts w
    where w.id = workout_exercises.workout_id
      and (
        w.user_id = auth.uid()
        or w.trainer_id = auth.uid()
        or public.is_trainer_of(w.user_id)
        or public.is_admin()
      )
  )
);

drop policy if exists "workout_exercises_write_policy" on public.workout_exercises;
create policy "workout_exercises_write_policy" on public.workout_exercises
for all to authenticated
using (
  exists (
    select 1 from public.workouts w
    where w.id = workout_exercises.workout_id
      and (
        public.is_admin()
        or (
          public.get_my_role() = 'trainer'
          and (w.user_id = auth.uid() or w.trainer_id = auth.uid() or public.is_trainer_of(w.user_id))
        )
      )
  )
)
with check (
  exists (
    select 1 from public.workouts w
    where w.id = workout_exercises.workout_id
      and (
        public.is_admin()
        or (
          public.get_my_role() = 'trainer'
          and (w.user_id = auth.uid() or w.trainer_id = auth.uid() or public.is_trainer_of(w.user_id))
        )
      )
  )
);

-- ---------------- WORKOUT_SESSIONS ----------------
drop policy if exists "workout_sessions_access_policy" on public.workout_sessions;
create policy "workout_sessions_access_policy" on public.workout_sessions
for all to authenticated
using (
  user_id = auth.uid()
  or public.is_trainer_of(user_id)
  or public.is_admin()
)
with check (
  user_id = auth.uid()
  or public.is_trainer_of(user_id)
  or public.is_admin()
);

-- ---------------- NUTRITION_LOGS ----------------
drop policy if exists "nutrition_logs_access_policy" on public.nutrition_logs;
create policy "nutrition_logs_access_policy" on public.nutrition_logs
for all to authenticated
using (
  user_id = auth.uid()
  or public.is_trainer_of(user_id)
  or public.is_admin()
)
with check (
  user_id = auth.uid()
  or public.is_trainer_of(user_id)
  or public.is_admin()
);

-- ---------------- HYDRATION_LOGS ----------------
drop policy if exists "hydration_logs_access_policy" on public.hydration_logs;
create policy "hydration_logs_access_policy" on public.hydration_logs
for all to authenticated
using (
  user_id = auth.uid()
  or public.is_trainer_of(user_id)
  or public.is_admin()
)
with check (
  user_id = auth.uid()
  or public.is_trainer_of(user_id)
  or public.is_admin()
);

-- ---------------- BODY_MEASUREMENTS (Aluno apenas visualiza; Personal/Admin criam, editam e excluem) ----------------
drop policy if exists "body_measurements_access_policy" on public.body_measurements;
drop policy if exists "body_measurements_select_policy" on public.body_measurements;
create policy "body_measurements_select_policy" on public.body_measurements
for select to authenticated
using (
  user_id = auth.uid()
  or public.is_trainer_of(user_id)
  or public.is_admin()
);

drop policy if exists "body_measurements_write_policy" on public.body_measurements;
create policy "body_measurements_write_policy" on public.body_measurements
for all to authenticated
using (
  public.is_admin()
  or (
    public.get_my_role() = 'trainer'
    and (user_id = auth.uid() or public.is_trainer_of(user_id))
  )
)
with check (
  public.is_admin()
  or (
    public.get_my_role() = 'trainer'
    and (user_id = auth.uid() or public.is_trainer_of(user_id))
  )
);

-- =========================================================================
-- ATUALIZAÇÃO: Foto de Perfil (avatar_url), Esporte do Aluno e Catálogo de Esportes
-- =========================================================================
alter table public.profiles
  add column if not exists avatar_url text not null default '',
  add column if not exists esporte text not null default '';

drop policy if exists "profiles_update_policy" on public.profiles;
create policy "profiles_update_policy" on public.profiles
for update to authenticated
using (
  id = auth.uid()
  or public.is_trainer_of(id)
  or public.is_admin()
)
with check (
  id = auth.uid()
  or public.is_trainer_of(id)
  or public.is_admin()
);

create table if not exists public.sports_catalog (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  created_at timestamptz not null default now()
);

alter table public.sports_catalog enable row level security;

drop policy if exists "sports_catalog_select_all" on public.sports_catalog;
create policy "sports_catalog_select_all" on public.sports_catalog
for select to authenticated
using (true);

drop policy if exists "sports_catalog_admin_all" on public.sports_catalog;
create policy "sports_catalog_admin_all" on public.sports_catalog
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

insert into public.sports_catalog (nome) values
  ('Atletismo'),
  ('Badminton'),
  ('Basquete'),
  ('Beach Tennis'),
  ('Beisebol'),
  ('Boxe'),
  ('Calistenia'),
  ('Caminhada'),
  ('Canoagem'),
  ('Capoeira'),
  ('Ciclismo'),
  ('Corrida de Rua'),
  ('CrossFit'),
  ('Dança'),
  ('Escalada'),
  ('Esgrima'),
  ('Fisiculturismo'),
  ('Futebol'),
  ('Futebol Americano'),
  ('Futevôlei'),
  ('Futsal'),
  ('Ginástica Artística'),
  ('Ginástica Rítmica'),
  ('Golfe'),
  ('Handebol'),
  ('Hidroginástica'),
  ('Hipismo'),
  ('Hóquei'),
  ('Jiu-Jitsu'),
  ('Judô'),
  ('Karatê'),
  ('Kickboxing'),
  ('Kitesurf'),
  ('Krav Maga'),
  ('Kung Fu'),
  ('Levantamento de Peso Olímpico (LPO)'),
  ('Luta Livre / Wrestling'),
  ('MMA'),
  ('Mountain Bike (MTB)'),
  ('Muay Thai'),
  ('Musculação'),
  ('Natação'),
  ('Padel'),
  ('Parkour'),
  ('Patinação'),
  ('Pilates'),
  ('Pole Dance'),
  ('Polo Aquático'),
  ('Powerlifting'),
  ('Remo'),
  ('Rugby'),
  ('Skate'),
  ('Spinning / Bike Indoor'),
  ('Squash'),
  ('Stand Up Paddle (SUP)'),
  ('Surfe'),
  ('Taekwondo'),
  ('Tênis'),
  ('Tênis de Mesa'),
  ('Tiro com Arco'),
  ('Trail Running'),
  ('Treinamento Funcional'),
  ('Triatlo'),
  ('Vela'),
  ('Vôlei'),
  ('Vôlei de Praia'),
  ('Yoga'),
  ('Zumba')
on conflict (nome) do nothing;

-- =========================================================================
-- ATUALIZAÇÃO: Treinos Esportivos (tabela única separada por esporte) & Turmas
-- =========================================================================

-- 1. Flag no perfil do aluno indicando se a planilha de Treinos Esportivos está habilitada
alter table public.profiles
  add column if not exists sport_plan_enabled boolean not null default false;

-- 2. Tabela única para todos os Treinos Esportivos (separados pela coluna `esporte`)
--    - user_id NULL  => modelo de treino esportivo no catálogo geral
--    - user_id UUID  => treino esportivo atribuído a um aluno específico
create table if not exists public.sport_workouts (
  id uuid primary key default gen_random_uuid(),
  esporte text not null,
  user_id uuid references public.profiles(id) on delete cascade,
  trainer_id uuid references public.profiles(id) on delete set null,
  nome text not null,
  foco text not null default '',
  descricao text not null default '',
  itens jsonb not null default '[]'::jsonb,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_sport_workouts_esporte on public.sport_workouts (esporte);
create index if not exists idx_sport_workouts_user on public.sport_workouts (user_id);

alter table public.sport_workouts enable row level security;

drop policy if exists "sport_workouts_select_policy" on public.sport_workouts;
create policy "sport_workouts_select_policy" on public.sport_workouts
for select to authenticated
using (
  user_id is null
  or user_id = auth.uid()
  or trainer_id = auth.uid()
  or public.is_trainer_of(user_id)
  or public.is_admin()
);

drop policy if exists "sport_workouts_write_policy" on public.sport_workouts;
create policy "sport_workouts_write_policy" on public.sport_workouts
for all to authenticated
using (
  public.is_admin()
  or (
    public.get_my_role() = 'trainer'
    and (user_id is null or trainer_id = auth.uid() or public.is_trainer_of(user_id))
  )
)
with check (
  public.is_admin()
  or (
    public.get_my_role() = 'trainer'
    and (user_id is null or trainer_id = auth.uid() or public.is_trainer_of(user_id))
  )
);

-- 3. Tabelas de Turmas do Personal Trainer
create table if not exists public.training_classes (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  nome text not null,
  esporte text not null default '',
  descricao text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.training_class_members (
  class_id uuid not null references public.training_classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (class_id, student_id)
);

alter table public.training_classes enable row level security;
alter table public.training_class_members enable row level security;

drop policy if exists "training_classes_access_policy" on public.training_classes;
create policy "training_classes_access_policy" on public.training_classes
for all to authenticated
using (
  trainer_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1 from public.training_class_members m
    where m.class_id = training_classes.id and m.student_id = auth.uid()
  )
)
with check (
  trainer_id = auth.uid()
  or public.is_admin()
);

drop policy if exists "training_class_members_access_policy" on public.training_class_members;
create policy "training_class_members_access_policy" on public.training_class_members
for all to authenticated
using (
  student_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1 from public.training_classes c
    where c.id = training_class_members.class_id and c.trainer_id = auth.uid()
  )
)
with check (
  public.is_admin()
  or exists (
    select 1 from public.training_classes c
    where c.id = training_class_members.class_id and c.trainer_id = auth.uid()
  )
);

-- =========================================================================
-- ATUALIZAÇÃO: Treinos de Turma (2, 3, 4+ alunos), Cronômetro e Fotos de Início/Fim
-- =========================================================================

-- 1. Permite que novos usuários tenham dados físicos em branco até serem preenchidos pelo Personal
alter table public.profiles
  alter column sexo drop not null,
  alter column idade drop not null,
  alter column altura drop not null,
  alter column altura_m drop not null,
  alter column peso drop not null,
  alter column atividade drop not null,
  alter column objetivo drop not null;

-- 2. Tabela de Treinos de Turma (separados pela quantidade de alunos presentes: 2, 3, 4, 5, etc.)
create table if not exists public.class_workouts (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.training_classes(id) on delete cascade,
  trainer_id uuid references public.profiles(id) on delete set null,
  group_size text not null,
  nome text not null,
  foco text not null default '',
  descricao text not null default '',
  itens jsonb not null default '[]'::jsonb,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

-- Caso a tabela já exista com a restrição antiga ('2', '3', '4+'), remove para permitir qualquer quantidade
alter table public.class_workouts drop constraint if exists class_workouts_group_size_check;

create index if not exists idx_class_workouts_class_size on public.class_workouts (class_id, group_size);

alter table public.class_workouts enable row level security;

drop policy if exists "class_workouts_select_policy" on public.class_workouts;
create policy "class_workouts_select_policy" on public.class_workouts
for select to authenticated
using (
  trainer_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1 from public.training_classes c
    where c.id = class_workouts.class_id and c.trainer_id = auth.uid()
  )
  or exists (
    select 1 from public.training_class_members m
    where m.class_id = class_workouts.class_id and m.student_id = auth.uid()
  )
);

drop policy if exists "class_workouts_write_policy" on public.class_workouts;
create policy "class_workouts_write_policy" on public.class_workouts
for all to authenticated
using (
  public.is_admin()
  or trainer_id = auth.uid()
  or exists (
    select 1 from public.training_classes c
    where c.id = class_workouts.class_id and c.trainer_id = auth.uid()
  )
)
with check (
  public.is_admin()
  or trainer_id = auth.uid()
  or exists (
    select 1 from public.training_classes c
    where c.id = class_workouts.class_id and c.trainer_id = auth.uid()
  )
);

-- 3. Colunas de cronômetro, fotos obrigatórias (início e fim) e vínculo de turma em workout_sessions
alter table public.workout_sessions
  add column if not exists started_at timestamptz,
  add column if not exists ended_at timestamptz,
  add column if not exists duration_sec int not null default 0,
  add column if not exists start_photo_url text not null default '',
  add column if not exists end_photo_url text not null default '',
  add column if not exists class_id uuid references public.training_classes(id) on delete set null,
  add column if not exists present_count text not null default '';

-- =========================================================================
-- ATUALIZAÇÃO: Arquitetura Real de Web Push Notifications (Hidratação no Backend)
-- =========================================================================
alter table public.profiles
  add column if not exists push_subscription jsonb,
  add column if not exists water_reminder_enabled boolean not null default false,
  add column if not exists water_interval_minutes integer not null default 30,
  add column if not exists next_water_reminder timestamptz;

create index if not exists idx_profiles_water_push_due
  on public.profiles (next_water_reminder)
  where water_reminder_enabled = true and push_subscription is not null;

-- Janela de Silêncio / Horário de Sono (padrão 22:00 às 07:00)
alter table public.profiles
  add column if not exists sleep_start time not null default '22:00:00',
  add column if not exists sleep_end time not null default '07:00:00';

-- Despertadores em segundo plano: Alimentação (horários fixos) e Treino (horário fixo)
alter table public.profiles
  add column if not exists meal_reminder_enabled boolean not null default false,
  add column if not exists meal_reminder_times jsonb not null default '["08:00","12:00","16:00","20:00"]'::jsonb,
  add column if not exists last_meal_alarm_key text not null default '',
  add column if not exists workout_reminder_enabled boolean not null default false,
  add column if not exists workout_reminder_time time not null default '18:00:00',
  add column if not exists last_workout_alarm_key text not null default '';

create index if not exists idx_profiles_any_push_enabled
  on public.profiles (id)
  where push_subscription is not null
    and (water_reminder_enabled = true or meal_reminder_enabled = true or workout_reminder_enabled = true);

-- =========================================================================
-- ATUALIZAÇÃO: Canal de Prompt IA do Personal + Protocolos de Treino Prontos
-- =========================================================================
alter table public.profiles
  add column if not exists trainer_ai_prompt text not null default '';

create table if not exists public.workout_protocols (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  nome text not null,
  foco text not null default '',
  descricao text not null default '',
  exercicios jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_protocols_trainer on public.workout_protocols (trainer_id, created_at desc);

alter table public.workout_protocols enable row level security;

drop policy if exists "workout_protocols_policy" on public.workout_protocols;
create policy "workout_protocols_policy" on public.workout_protocols
for all to authenticated
using (
  trainer_id = auth.uid()
  or public.is_admin()
)
with check (
  trainer_id = auth.uid()
  or public.is_admin()
);

-- =========================================================================
-- ATUALIZAÇÃO: Tipo (Físico/Esportivo) e Esporte no Banco de Exercícios e Protocolos
-- =========================================================================
alter table public.exercises_catalog
  add column if not exists tipo text not null default 'fisico',
  add column if not exists esporte text not null default '';

create index if not exists idx_exercises_catalog_tipo_grupo
  on public.exercises_catalog (tipo, grupo_muscular);

alter table public.workout_protocols
  add column if not exists tipo text not null default 'fisico',
  add column if not exists esporte text not null default '',
  add column if not exists treinos jsonb not null default '[]'::jsonb;

-- =========================================================================
-- ATUALIZAÇÃO: Observações por Exercício + Protocolos Multi-Treino (A/B/C/D...)
-- =========================================================================
alter table public.workout_exercises
  add column if not exists observacoes text not null default '';

-- =========================================================================
-- ATUALIZAÇÃO: Configurações de Nutrição (Meta de Água + Plano Alimentar)
-- e Permissões Individuais do Aluno gerenciadas pelo Personal
-- =========================================================================
alter table public.profiles
  add column if not exists water_goal_custom integer,
  add column if not exists meal_plan jsonb not null default '{}'::jsonb,
  add column if not exists student_permissions jsonb not null default '{}'::jsonb;

-- =========================================================================
-- ATUALIZAÇÃO: Catálogo de Alimentos (foods_catalog) para Planejar Refeição
-- =========================================================================
create table if not exists public.foods_catalog (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  categoria text not null default 'Geral',
  kcal_100g numeric not null default 0,
  proteina_100g numeric not null default 0,
  carbo_100g numeric not null default 0,
  gordura_100g numeric not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_foods_catalog_nome on public.foods_catalog (nome);

alter table public.foods_catalog enable row level security;

drop policy if exists "foods_catalog_select_all" on public.foods_catalog;
create policy "foods_catalog_select_all" on public.foods_catalog
for select to authenticated
using (true);

drop policy if exists "foods_catalog_manage_staff" on public.foods_catalog;
create policy "foods_catalog_manage_staff" on public.foods_catalog
for all to authenticated
using (
  public.is_admin()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'trainer')
)
with check (
  public.is_admin()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'trainer')
);

insert into public.foods_catalog (nome, categoria, kcal_100g, proteina_100g, carbo_100g, gordura_100g)
select * from (values
  ('Arroz branco cozido', 'Carboidratos', 128, 2.5, 28.1, 0.2),
  ('Arroz integral cozido', 'Carboidratos', 124, 2.6, 25.8, 1.0),
  ('Feijão carioca cozido', 'Leguminosas', 76, 4.8, 13.6, 0.5),
  ('Peito de frango grelhado', 'Proteínas', 159, 32.0, 0.0, 2.5),
  ('Patinho bovino moído cozido', 'Proteínas', 219, 35.9, 0.0, 7.3),
  ('Ovo de galinha cozido', 'Proteínas', 146, 13.3, 0.6, 9.5),
  ('Tilápia grelhada', 'Proteínas', 128, 26.2, 0.0, 2.7),
  ('Atum em água', 'Proteínas', 116, 25.5, 0.0, 0.8),
  ('Whey Protein concentrado', 'Suplementos', 400, 80.0, 8.0, 5.0),
  ('Batata-doce cozida', 'Carboidratos', 77, 0.6, 18.4, 0.1),
  ('Batata inglesa cozida', 'Carboidratos', 52, 1.2, 11.9, 0.0),
  ('Mandioca cozida', 'Carboidratos', 125, 0.6, 30.1, 0.3),
  ('Macarrão cozido', 'Carboidratos', 131, 5.0, 25.0, 1.1),
  ('Pão integral', 'Carboidratos', 253, 9.4, 49.9, 3.7),
  ('Pão francês', 'Carboidratos', 300, 8.0, 58.6, 3.1),
  ('Aveia em flocos', 'Carboidratos', 394, 13.9, 66.6, 8.5),
  ('Tapioca (goma hidratada)', 'Carboidratos', 240, 0.0, 60.0, 0.0),
  ('Banana prata', 'Frutas', 98, 1.3, 26.0, 0.1),
  ('Maçã', 'Frutas', 56, 0.3, 15.2, 0.0),
  ('Mamão papaia', 'Frutas', 40, 0.5, 10.4, 0.1),
  ('Leite desnatado', 'Laticínios', 35, 3.4, 5.0, 0.1),
  ('Leite integral', 'Laticínios', 61, 3.2, 4.7, 3.3),
  ('Iogurte natural integral', 'Laticínios', 51, 4.1, 1.9, 3.0),
  ('Queijo minas frescal', 'Laticínios', 264, 17.4, 3.2, 20.2),
  ('Pasta de amendoim integral', 'Gorduras boas', 588, 25.0, 20.0, 50.0),
  ('Abacate', 'Gorduras boas', 96, 1.2, 6.0, 8.4),
  ('Azeite de oliva extravirgem', 'Gorduras boas', 884, 0.0, 0.0, 100.0),
  ('Salada verde mista', 'Vegetais', 18, 1.4, 3.0, 0.2),
  ('Brócolis cozido', 'Vegetais', 25, 2.1, 4.4, 0.5)
) as seed(nome, categoria, kcal_100g, proteina_100g, carbo_100g, gordura_100g)
where not exists (select 1 from public.foods_catalog limit 1);

-- =========================================================================
-- ATUALIZAÇÃO: Novos Cargos ('particular' e 'nutritionist')
-- =========================================================================
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'trainer', 'nutritionist', 'particular', 'user'));

drop policy if exists "foods_catalog_manage_staff" on public.foods_catalog;
create policy "foods_catalog_manage_staff" on public.foods_catalog
for all to authenticated
using (
  public.is_admin()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('trainer', 'nutritionist'))
)
with check (
  public.is_admin()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('trainer', 'nutritionist'))
);







-- =========================================================================
-- ATUALIZAÇÃO: Cargo Técnico ('coach') + Múltiplos Cargos Ilimitados (roles text[])
-- =========================================================================
alter table public.profiles
  add column if not exists roles text[] not null default array['user']::text[];

-- Backfill: sincroniza roles[] com a coluna role existente
update public.profiles
set roles = array[coalesce(nullif(role, ''), 'user')]
where roles is null or array_length(roles, 1) is null;

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'trainer', 'coach', 'nutritionist', 'particular', 'user'));

create or replace function public.has_role(target_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (p.role = target_role or target_role = any(coalesce(p.roles, array[p.role])))
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role('admin');
$$;

-- Permite que o aluno leia o nome do profissional (treinador) vinculado ao seu perfil sem recursão RLS
create or replace function public.get_my_trainer_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select trainer_id from public.profiles where id = auth.uid() limit 1;
$$;

drop policy if exists "profiles_select_my_trainer" on public.profiles;
create policy "profiles_select_my_trainer" on public.profiles
for select to authenticated
using (id = public.get_my_trainer_id());

-- Atualiza policy do catálogo de alimentos (Admin ou Nutricionista)
drop policy if exists "foods_catalog_manage_staff" on public.foods_catalog;
create policy "foods_catalog_manage_staff" on public.foods_catalog
for all to authenticated
using (
  public.has_role('admin') or public.has_role('nutritionist')
)
with check (
  public.has_role('admin') or public.has_role('nutritionist')
);

-- Atualiza policies de treinos esportivos e turmas para o cargo Técnico ('coach') e Particular
drop policy if exists "sport_workouts_manage_staff" on public.sport_workouts;
create policy "sport_workouts_manage_staff" on public.sport_workouts
for all to authenticated
using (
  public.has_role('admin')
  or (public.has_role('coach') and (user_id = auth.uid() or trainer_id = auth.uid() or public.is_trainer_of(user_id)))
  or (public.has_role('particular') and user_id = auth.uid())
)
with check (
  public.has_role('admin')
  or (public.has_role('coach') and (user_id = auth.uid() or trainer_id = auth.uid() or public.is_trainer_of(user_id)))
  or (public.has_role('particular') and user_id = auth.uid())
);

drop policy if exists "training_classes_manage_coach" on public.training_classes;
create policy "training_classes_manage_coach" on public.training_classes
for all to authenticated
using (
  public.has_role('admin')
  or (public.has_role('coach') and trainer_id = auth.uid())
)
with check (
  public.has_role('admin')
  or (public.has_role('coach') and trainer_id = auth.uid())
);

drop policy if exists "class_workouts_manage_coach" on public.class_workouts;
create policy "class_workouts_manage_coach" on public.class_workouts
for all to authenticated
using (
  public.has_role('admin')
  or (public.has_role('coach') and trainer_id = auth.uid())
)
with check (
  public.has_role('admin')
  or (public.has_role('coach') and trainer_id = auth.uid())
);

drop policy if exists "workout_protocols_manage_staff" on public.workout_protocols;
create policy "workout_protocols_manage_staff" on public.workout_protocols
for all to authenticated
using (
  public.has_role('admin')
  or ((public.has_role('trainer') or public.has_role('coach')) and trainer_id = auth.uid())
)
with check (
  public.has_role('admin')
  or ((public.has_role('trainer') or public.has_role('coach')) and trainer_id = auth.uid())
);

-- =========================================================================
-- ATUALIZAÇÃO: Convites Únicos (24h), Registro Self-Service, Cobrança e PIX
-- =========================================================================
alter table public.profiles
  add column if not exists phone text not null default '',
  add column if not exists pix_key text not null default '',
  add column if not exists pix_key_type text not null default 'aleatoria',
  add column if not exists plan_due_date date,
  add column if not exists plan_amount numeric(10,2),
  add column if not exists pro_plan_status text not null default 'trial',
  add column if not exists last_billing_notified_day date;

-- Tabela de convites únicos com validade de 24h e uso único
create table if not exists public.invite_tokens (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  verification_key text not null,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  trainer_name text not null default '',
  expires_at timestamptz not null default (now() + interval '24 hours'),
  used_at timestamptz,
  used_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_invite_tokens_trainer on public.invite_tokens (trainer_id, created_at desc);
create index if not exists idx_invite_tokens_expires on public.invite_tokens (expires_at);

alter table public.invite_tokens enable row level security;

drop policy if exists "invite_tokens_owner_all" on public.invite_tokens;
create policy "invite_tokens_owner_all" on public.invite_tokens
for all to authenticated
using (trainer_id = auth.uid() or public.is_admin())
with check (trainer_id = auth.uid() or public.is_admin());

-- RPC pública (anon + authenticated) para validar link + chave única antes do cadastro
create or replace function public.validate_invite(p_token text, p_key text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv public.invite_tokens%rowtype;
begin
  -- Remove convites expirados automaticamente
  delete from public.invite_tokens where expires_at < now();

  if trim(coalesce(p_token, '')) <> '' then
    select * into v_inv
    from public.invite_tokens
    where token = trim(p_token)
    limit 1;
  elsif trim(coalesce(p_key, '')) <> '' then
    select * into v_inv
    from public.invite_tokens
    where upper(trim(verification_key)) = upper(trim(p_key))
    limit 1;
  end if;

  if not found then
    return jsonb_build_object('valid', false, 'error', 'Link ou chave de convite inválido ou expirado (validade de 24h).');
  end if;

  if v_inv.used_at is not null then
    return jsonb_build_object('valid', false, 'error', 'Este convite já foi utilizado.');
  end if;

  if v_inv.expires_at < now() then
    delete from public.invite_tokens where id = v_inv.id;
    return jsonb_build_object('valid', false, 'error', 'Este convite expirou (limite de 24 horas). Solicite um novo link.');
  end if;

  if p_key is not null and trim(p_key) <> '' then
    if upper(trim(v_inv.verification_key)) <> upper(trim(p_key)) then
      return jsonb_build_object('valid', false, 'error', 'Chave de verificação incorreta.');
    end if;
  end if;

  return jsonb_build_object(
    'valid', true,
    'token', v_inv.token,
    'trainer_id', v_inv.trainer_id,
    'trainer_name', v_inv.trainer_name,
    'expires_at', v_inv.expires_at
  );
end;
$$;

grant execute on function public.validate_invite(text, text) to anon, authenticated;

-- RPC para consumir convite atomicamente (uso único) e vincular o novo aluno com vencimento inicial de 30 dias
create or replace function public.consume_invite(
  p_token text,
  p_key text,
  p_user_id uuid,
  p_nome text,
  p_phone text,
  p_idade int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv public.invite_tokens%rowtype;
begin
  delete from public.invite_tokens where expires_at < now();

  select * into v_inv
  from public.invite_tokens
  where (trim(coalesce(p_token, '')) = '' or token = trim(p_token))
    and used_at is null
    and expires_at >= now()
    and upper(trim(verification_key)) = upper(trim(coalesce(p_key, '')))
  limit 1
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Chave de verificação inválida, já utilizada ou expirada.');
  end if;

  update public.invite_tokens
  set used_at = now(), used_by = p_user_id
  where id = v_inv.id;

  update public.profiles
  set
    nome = coalesce(nullif(trim(p_nome), ''), nome),
    phone = coalesce(trim(p_phone), ''),
    idade = coalesce(p_idade, idade),
    role = 'user',
    roles = array['user']::text[],
    trainer_id = v_inv.trainer_id,
    plan_due_date = coalesce(plan_due_date, (current_date + 30)),
    notifications = coalesce(notifications, '{}'::jsonb) || jsonb_build_object('trainerName', v_inv.trainer_name, 'roles', jsonb_build_array('user'))
  where id = p_user_id;

  return jsonb_build_object(
    'ok', true,
    'trainer_id', v_inv.trainer_id,
    'trainer_name', v_inv.trainer_name,
    'plan_due_date', (current_date + 30)
  );
end;
$$;

grant execute on function public.consume_invite(text, text, uuid, text, text, int) to anon, authenticated;

-- RPC para o aluno ler a Chave PIX e nome do profissional vinculado com segurança
create or replace function public.get_my_trainer_billing()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'trainer_id', tr.id,
        'trainer_name', coalesce(tr.nome, tr.email, ''),
        'pix_key', coalesce(tr.pix_key, ''),
        'pix_key_type', coalesce(tr.pix_key_type, 'aleatoria')
      )
      from public.profiles me
      join public.profiles tr on tr.id = me.trainer_id
      where me.id = auth.uid()
      limit 1
    ),
    jsonb_build_object('trainer_id', null, 'trainer_name', '', 'pix_key', '', 'pix_key_type', 'aleatoria')
  );
$$;

grant execute on function public.get_my_trainer_billing() to authenticated;
