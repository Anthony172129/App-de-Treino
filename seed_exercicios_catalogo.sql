-- =============================================================================
-- Inserção de novos exercícios no catálogo (public.exercises_catalog)
-- Preenche apenas: nome, tipo, esporte, grupo_muscular, equipamento, nivel
-- Protegido contra duplicatas via NOT EXISTS (ignora automaticamente se já existir)
-- =============================================================================

insert into public.exercises_catalog (nome, tipo, esporte, grupo_muscular, equipamento, nivel)
select v.nome, v.tipo, v.esporte, v.grupo_muscular, v.equipamento, v.nivel
from (values
  -- Peito
  ('Supino inclinado com barra', 'fisico', '', 'Peito', 'Barra e Banco 30°', 'intermediario'),

  -- Ombros
  ('Elevação frontal', 'fisico', '', 'Ombros', 'Halteres', 'iniciante'),
  ('Remada alta', 'fisico', '', 'Ombros', 'Barra ou Polia Baixa', 'intermediario'),
  ('Crucifixo invertido (Fly invertido)', 'fisico', '', 'Ombros', 'Máquina ou Halteres', 'iniciante'),

  -- Tríceps
  ('Tríceps testa', 'fisico', '', 'Tríceps', 'Barra W e Banco', 'intermediario'),
  ('Tríceps na polia com barra', 'fisico', '', 'Tríceps', 'Polia Alta', 'iniciante'),
  ('Tríceps invertido na polia', 'fisico', '', 'Tríceps', 'Polia Alta', 'intermediario'),

  -- Costas
  ('Puxada baixa', 'fisico', '', 'Costas', 'Polia Baixa', 'iniciante'),
  ('Remada na máquina unilateral', 'fisico', '', 'Costas', 'Máquina', 'iniciante'),
  ('Remada cavalinho', 'fisico', '', 'Costas', 'Barra T / Cavalinho', 'intermediario'),
  ('Remada baixa', 'fisico', '', 'Costas', 'Polia Baixa', 'iniciante'),

  -- Bíceps
  ('Rosca bíceps na polia unilateral', 'fisico', '', 'Bíceps', 'Polia Baixa', 'iniciante'),
  ('Rosca direta invertida na polia', 'fisico', '', 'Bíceps', 'Polia Baixa', 'intermediario'),
  ('Rosca martelo alternada', 'fisico', '', 'Bíceps', 'Halteres', 'iniciante'),
  ('Rosca inclinada 45°', 'fisico', '', 'Bíceps', 'Halteres e Banco 45°', 'intermediario'),

  -- Pernas e Glúteos
  ('Agachamento hack na máquina', 'fisico', '', 'Pernas', 'Máquina Hack', 'intermediario'),
  ('Leg press 180° unilateral', 'fisico', '', 'Pernas', 'Máquina Leg Press 180°', 'intermediario'),
  ('Cadeira abdutora', 'fisico', '', 'Glúteos', 'Máquina', 'iniciante'),
  ('Panturrilha em pé', 'fisico', '', 'Pernas', 'Máquina', 'iniciante'),
  ('Agachamento búlgaro', 'fisico', '', 'Pernas', 'Halteres e Banco', 'avancado'),
  ('Flexora em pé unilateral', 'fisico', '', 'Pernas', 'Máquina', 'iniciante'),
  ('Cadeira flexora', 'fisico', '', 'Pernas', 'Máquina', 'iniciante'),
  ('Panturrilha sentado', 'fisico', '', 'Pernas', 'Máquina', 'iniciante')
) as v(nome, tipo, esporte, grupo_muscular, equipamento, nivel)
where not exists (
  select 1
  from public.exercises_catalog e
  where lower(trim(e.nome)) = lower(trim(v.nome))
);
