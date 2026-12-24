-- ============================================================
-- SCHEMA BANCO DE DADOS - GESTÃO ASSESSORIA ZEZÉ MOREIRA
-- Compatível com PostgreSQL / Supabase
-- ============================================================

-- Habilitar extensão de UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TABELA DE PLANOS
CREATE TABLE IF NOT EXISTS public.planos (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    descricao TEXT,
    valor_base DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Carga dos Planos Oficiais
INSERT INTO public.planos (id, nome, descricao, valor_base) VALUES
('plano-50', 'Assessoria Esportiva (Plano R$ 50)', 'Plano Mensal Básico', 50.00),
('plano-100', 'Assessoria Esportiva (Plano R$ 100)', 'Plano Mensal Intermediário', 100.00),
('plano-150', 'Assessoria Esportiva (Plano R$ 150)', 'Plano Mensal Avançado / Performance', 150.00),
('plano-isento', 'Atleta Isento / Apoio', 'Isenção de Mensalidade / Parceria', 0.00)
ON CONFLICT (id) DO NOTHING;

-- 2. TABELA DE ATLETAS
CREATE TABLE IF NOT EXISTS public.atletas (
    id TEXT PRIMARY KEY,
    matricula INTEGER NOT NULL UNIQUE,
    nome TEXT NOT NULL,
    cpf VARCHAR(14),
    email TEXT,
    whatsapp VARCHAR(20) NOT NULL,
    data_ingresso DATE NOT NULL DEFAULT '2026-11-01',
    dia_vencimento INTEGER NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
    plano_id TEXT REFERENCES public.planos(id) ON DELETE SET NULL,
    plano_nome TEXT,
    valor_mensalidade DECIMAL(10,2) NOT NULL,
    forma_pagamento_preferencial VARCHAR(50) DEFAULT 'Pix',
    status VARCHAR(20) NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'trancado')),
    inicio_cobranca_competencia TEXT,
    observacoes TEXT,
    sexo TEXT DEFAULT 'a_confirmar',
    data_nascimento TEXT,
    cidade TEXT,
    endereco TEXT,
    contato_emergencia_nome TEXT,
    contato_emergencia_telefone TEXT,
    tipo_sanguineo TEXT,
    observacoes_medicas TEXT,
    ficha_gerada_em TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS sexo TEXT DEFAULT 'a_confirmar';
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS inicio_cobranca_competencia TEXT;

-- Compatibilidade incremental caso a tabela atletas já exista em versão anterior
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS plano_nome TEXT;
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS rg TEXT;
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS data_nascimento TEXT;
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS cidade TEXT;
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS endereco TEXT;
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS contato_emergencia_nome TEXT;
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS contato_emergencia_telefone TEXT;
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS tipo_sanguineo TEXT;
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS observacoes_medicas TEXT;
ALTER TABLE public.atletas ADD COLUMN IF NOT EXISTS ficha_gerada_em TIMESTAMPTZ;

-- 3. TABELA DE MENSALIDADES
CREATE TABLE IF NOT EXISTS public.mensalidades (
    id TEXT PRIMARY KEY,
    atleta_id TEXT NOT NULL REFERENCES public.atletas(id) ON DELETE CASCADE,
    atleta_nome TEXT,
    atleta_whatsapp VARCHAR(20),
    mes_referencia INTEGER NOT NULL CHECK (mes_referencia BETWEEN 1 AND 12),
    ano_referencia INTEGER NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    data_vencimento DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'pago', 'atrasado')),
    data_pagamento TIMESTAMPTZ,
    forma_pagamento VARCHAR(50),
    comprovante_url TEXT,
    comprovante_nome TEXT,
    comprovante_enviado_por_atleta BOOLEAN DEFAULT FALSE,
    comprovante_enviado_em TIMESTAMPTZ,
    observacoes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_atleta_mes_ano UNIQUE (atleta_id, mes_referencia, ano_referencia)
);

ALTER TABLE public.mensalidades ADD COLUMN IF NOT EXISTS comprovante_enviado_por_atleta BOOLEAN DEFAULT FALSE;
ALTER TABLE public.mensalidades ADD COLUMN IF NOT EXISTS comprovante_enviado_em TIMESTAMPTZ;

-- 4. TABELA DE DESPESAS
CREATE TABLE IF NOT EXISTS public.despesas (
    id TEXT PRIMARY KEY,
    descricao TEXT NOT NULL,
    detalhes TEXT,
    categoria VARCHAR(50) NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    data_despesa DATE NOT NULL DEFAULT CURRENT_DATE,
    comprovante_url TEXT,
    comprovante_nome TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.despesas ADD COLUMN IF NOT EXISTS comprovante_nome TEXT;
ALTER TABLE public.despesas ADD COLUMN IF NOT EXISTS detalhes TEXT;

-- 5. TABELA DE DISPAROS DE WHATSAPP (LOG DE AUDITORIA)
CREATE TABLE IF NOT EXISTS public.disparos_whatsapp (
    id TEXT PRIMARY KEY,
    mensalidade_id TEXT,
    atleta_id TEXT REFERENCES public.atletas(id) ON DELETE SET NULL,
    atleta_nome TEXT NOT NULL,
    numero_destino VARCHAR(20) NOT NULL,
    tipo_lembrete VARCHAR(30) NOT NULL,
    mensagem TEXT NOT NULL,
    status_envio VARCHAR(20) NOT NULL DEFAULT 'sucesso',
    erro TEXT,
    enviado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABELA DE USUÁRIOS / CREDENCIAIS (ADMIN E ATLETAS)
CREATE TABLE IF NOT EXISTS public.usuarios (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    senha TEXT NOT NULL,
    nome TEXT NOT NULL,
    papel TEXT NOT NULL CHECK (papel IN ('admin', 'atleta')),
    atleta_id TEXT,
    matricula_atleta INTEGER,
    avatar_url TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 7. TABELA DE TREINOS E EVENTOS (COM CONFIRMAÇÕES E AUSÊNCIAS)
CREATE TABLE IF NOT EXISTS public.treinos (
    id TEXT PRIMARY KEY,
    titulo TEXT NOT NULL,
    subtitulo TEXT,
    categoria TEXT NOT NULL,
    data TEXT NOT NULL,
    horario_inicio TEXT NOT NULL,
    horario_termino TEXT,
    local_nome TEXT NOT NULL,
    endereco TEXT NOT NULL,
    link_maps TEXT,
    valor_entrada NUMERIC DEFAULT 0,
    descricao_valor TEXT,
    banner_url TEXT,
    parceria TEXT,
    observacoes TEXT,
    vagas_limite INTEGER,
    participantes JSONB DEFAULT '[]'::jsonb,
    ausencias JSONB DEFAULT '[]'::jsonb,
    status TEXT DEFAULT 'agendado',
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 8. TABELA DE CONFIGURAÇÕES GLOBAIS (PIX E PARÂMETROS DO PORTAL)
CREATE TABLE IF NOT EXISTS public.configuracoes (
    chave TEXT PRIMARY KEY,
    valor JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- POLÍTICAS DE ACESSO (RLS) PARA SINCRONIZAÇÃO MULTI-DISPOSITIVO
-- ============================================================
ALTER TABLE public.planos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.atletas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mensalidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.despesas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disparos_whatsapp ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treinos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuracoes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acesso anon planos" ON public.planos;
CREATE POLICY "Acesso anon planos" ON public.planos FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso anon atletas" ON public.atletas;
CREATE POLICY "Acesso anon atletas" ON public.atletas FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso anon mensalidades" ON public.mensalidades;
CREATE POLICY "Acesso anon mensalidades" ON public.mensalidades FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso anon despesas" ON public.despesas;
CREATE POLICY "Acesso anon despesas" ON public.despesas FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso anon disparos" ON public.disparos_whatsapp;
CREATE POLICY "Acesso anon disparos" ON public.disparos_whatsapp FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso anon usuarios" ON public.usuarios;
CREATE POLICY "Acesso anon usuarios" ON public.usuarios FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso anon treinos" ON public.treinos;
CREATE POLICY "Acesso anon treinos" ON public.treinos FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso anon configuracoes" ON public.configuracoes;
CREATE POLICY "Acesso anon configuracoes" ON public.configuracoes FOR ALL USING (true) WITH CHECK (true);

-- Índices de Performance
CREATE INDEX IF NOT EXISTS idx_atletas_status ON public.atletas(status);
CREATE INDEX IF NOT EXISTS idx_atletas_matricula ON public.atletas(matricula);
CREATE INDEX IF NOT EXISTS idx_mensalidades_mes_ano ON public.mensalidades(ano_referencia, mes_referencia);
CREATE INDEX IF NOT EXISTS idx_mensalidades_status ON public.mensalidades(status);
CREATE INDEX IF NOT EXISTS idx_mensalidades_vencimento ON public.mensalidades(data_vencimento);

-- Storage bucket para comprovantes (Supabase Storage)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('comprovantes', 'comprovantes', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Acesso publico leitura comprovantes" ON storage.objects;
CREATE POLICY "Acesso publico leitura comprovantes" ON storage.objects
FOR SELECT USING (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Upload anonimo comprovantes" ON storage.objects;
CREATE POLICY "Upload anonimo comprovantes" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'comprovantes');

DROP POLICY IF EXISTS "Atualizacao anonima comprovantes" ON storage.objects;
CREATE POLICY "Atualizacao anonima comprovantes" ON storage.objects
FOR UPDATE USING (bucket_id = 'comprovantes') WITH CHECK (bucket_id = 'comprovantes');

-- ============================================================
-- CARGA OFICIAL DOS 36 ATLETAS (Matrículas #ZM-001 a #ZM-036)
-- ============================================================
INSERT INTO public.atletas (id, matricula, nome, cpf, email, whatsapp, data_ingresso, dia_vencimento, plano_id, valor_mensalidade, forma_pagamento_preferencial, status)
VALUES
('atl-1', 1, 'Alice de Carvalho Cury', '56517071822', 'alice.cury1214@gmail.com', '11942914259', '2026-11-01', 12, 'plano-isento', 0, 'Pix', 'ativo'),
('atl-2', 2, 'Anderson Menezes Pimenta', '27390889810', 'natacao954@gmail.com', '11986216016', '2026-11-01', 20, 'plano-50', 50, 'Pix', 'ativo'),
('atl-3', 3, 'André Sousa Lopes Gianotti', '15598371871', 'andre_lopes2003@yahoo.com.br', '11953047051', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-4', 4, 'Bruna Frossard Luca', '51112712879', 'brunafrossard1@gmail.com', '11962657051', '2026-11-01', 10, 'plano-isento', 0, 'Pix', 'ativo'),
('atl-5', 5, 'Bruno Martins Bueno', '32785048873', 'bruno.bueno84@hotmail.com.br', '11997107150', '2026-11-01', 15, 'plano-100', 100, 'Pix', 'ativo'),
('atl-6', 6, 'Diogo Lima de Moura', '33393858823', 'diogomoura@gmail.com', '11970368172', '2026-11-01', 10, 'plano-50', 50, 'Pix', 'ativo'),
('atl-7', 7, 'Dorivaldo Cordeiro Mota', '14938686830', 'maguuiimota@gmail.com', '11980706965', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-8', 8, 'Edson Rodrigues de Oliveira', '26479679890', 'edsoncbrodrigues@gmail.com', '11982279519', '2026-11-01', 10, 'plano-50', 50, 'Pix', 'ativo'),
('atl-9', 9, 'Edson Souza Rosa', '23093253845', 'edsonrpmon@gmail.com', '11940302522', '2026-11-01', 25, 'plano-50', 50, 'Pix', 'ativo'),
('atl-10', 10, 'Gilmar Avelino Pires', '04854986859', 'gilmar@alphawater.com.br', '11997334903', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-11', 11, 'Guilherme de Paula Mariano', '40012012831', 'guipmariano@gmail.com', '11975561445', '2026-11-01', 10, 'plano-100', 100, 'Pix', 'ativo'),
('atl-12', 12, 'Guilherme Tadeu da Cruz', '35558472871', 'gtc.cruz@gmail.com', '11960662160', '2026-11-01', 10, 'plano-50', 50, 'Pix', 'ativo'),
('atl-13', 13, 'Henrique Verza', '35073206819', 'Henriqueverza@yahoo.com.br', '11987242754', '2026-11-01', 10, 'plano-100', 100, 'Pix', 'ativo'),
('atl-14', 14, 'Ivan Luis dos Santos', '28387470880', 'ivanls.santos@gmail.com', '11966244143', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-15', 15, 'Joana Angélica Dognani', '01344731163', 'Joana.angelik@gmail.com', '11983954970', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-16', 16, 'Karina Fontes Frossard Luca', '30318026830', 'Karina_luca@hotmail.com', '11971684346', '2026-11-01', 10, 'plano-isento', 0, 'Pix', 'ativo'),
('atl-17', 17, 'Kevin Eduardo Aquino Dos Santos', '35039501846', 'kevinxeduardo@gmail.com', '11979678099', '2026-11-01', 10, 'plano-100', 100, 'Pix', 'ativo'),
('atl-18', 18, 'Lara Cavalcante Crema', '49504590829', 'laracrema2406@gmail.com', '11930926187', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-19', 19, 'Leandro Aires de Souza', '35117363825', 'leandroads4@gmail.com', '11979610584', '2026-11-01', 5, 'plano-100', 100, 'Pix', 'ativo'),
('atl-20', 20, 'Leandro Perez', '01009069586', 'leandrocokperez@gmail.com', '11995356898', '2026-11-01', 23, 'plano-50', 50, 'Pix', 'ativo'),
('atl-21', 21, 'Letícia Frossard Luca', '51112747826', 'leticia.frossard2012@gmail.com', '11917034346', '2026-11-01', 15, 'plano-isento', 0, 'Pix', 'ativo'),
('atl-22', 22, 'Liliane Raquel de Oliveira', '25359254866', 'liraqueloli@gmail.com', '11983155537', '2026-11-01', 10, 'plano-50', 50, 'Pix', 'ativo'),
('atl-23', 23, 'Lucca de Carvalho Cury', '654971900', 'regiane.decarvalho@gmail.com', '11978870470', '2026-11-01', 12, 'plano-isento', 0, 'Pix', 'ativo'),
('atl-24', 24, 'Marcos Alves do Nascimento', '31578282829', 'nmarcosalves@yahoo.com.br', '11992160929', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-25', 25, 'Marcos dos Santos Bezerra', '34594114814', 'marcosbeta0123@gmail.com', '11986812382', '2026-11-01', 15, 'plano-100', 100, 'Pix', 'ativo'),
('atl-26', 26, 'Maria José Moreira', '14924092860', 'zezemoreira2001@hotmail.com', '11998996156', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-27', 27, 'Mário Luciano Pereira', '33564495835', 'dr.marioluciano86@gmail.com', '11987473149', '2026-11-01', 14, 'plano-100', 100, 'Pix', 'ativo'),
('atl-28', 28, 'Rafael Rodrigues Martins', '42838035886', 'Rafa.rodriguesm@gmail.com', '11981309381', '2026-11-01', 6, 'plano-50', 50, 'Pix', 'ativo'),
('atl-29', 29, 'Renan Hipólito', '37907552818', 'renan7070.rh@gmail.com', '11969213042', '2026-11-01', 16, 'plano-100', 100, 'Pix', 'ativo'),
('atl-30', 30, 'Ricardo Spinoza', '25728705847', 'gerente.usados@gmail.com', '11947681047', '2026-11-01', 2, 'plano-50', 50, 'Pix', 'ativo'),
('atl-31', 31, 'Romualdo Cassiano Santos de Melo', '22041030801', 'romualdomelo@hotmail.com', '11984937030', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-32', 32, 'Rubens Ferreira Alves', '76628418804', 'Rf.alves@uol.com.br', '11999704255', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-33', 33, 'Same Cury Neto', '30775792861', 'samecury@gmail.com', '11993930100', '2026-11-01', 12, 'plano-150', 150, 'Pix', 'ativo'),
('atl-34', 34, 'Stephany Dias Tavares', '40259784826', 'stephanymozart@gmail.com', '11986538088', '2026-11-01', 5, 'plano-50', 50, 'Pix', 'ativo'),
('atl-35', 35, 'Leandro Leal Luca', '27846371827', 'leandro.luca@gmail.com', '11993024903', '2026-11-27', 15, 'plano-50', 50, 'Pix', 'ativo'),
('atl-36', 36, 'Guilherme de Freitas Leite', '76951480753', 'guilhermefleite@hotmail.com', '11913159678', '2026-11-27', 10, 'plano-50', 50, 'Pix', 'ativo')
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- CARGA DAS MENSALIDADES DE DEZEMBRO/2026 (Ciclo Financeiro Inicial)
-- ============================================================
INSERT INTO public.mensalidades (id, atleta_id, atleta_nome, atleta_whatsapp, mes_referencia, ano_referencia, valor, data_vencimento, status, forma_pagamento)
VALUES
('mens-atl-1-2026-12', 'atl-1', 'Alice de Carvalho Cury', '11942914259', 12, 2026, 0, '2026-12-12', 'pendente', 'Pix'),
('mens-atl-2-2026-12', 'atl-2', 'Anderson Menezes Pimenta', '11986216016', 12, 2026, 50, '2026-12-20', 'pendente', 'Pix'),
('mens-atl-3-2026-12', 'atl-3', 'André Sousa Lopes Gianotti', '11953047051', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-4-2026-12', 'atl-4', 'Bruna Frossard Luca', '11962657051', 12, 2026, 0, '2026-12-10', 'pendente', 'Pix'),
('mens-atl-5-2026-12', 'atl-5', 'Bruno Martins Bueno', '11997107150', 12, 2026, 100, '2026-12-15', 'pendente', 'Pix'),
('mens-atl-6-2026-12', 'atl-6', 'Diogo Lima de Moura', '11970368172', 12, 2026, 50, '2026-12-10', 'pendente', 'Pix'),
('mens-atl-7-2026-12', 'atl-7', 'Dorivaldo Cordeiro Mota', '11980706965', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-8-2026-12', 'atl-8', 'Edson Rodrigues de Oliveira', '11982279519', 12, 2026, 50, '2026-12-10', 'pendente', 'Pix'),
('mens-atl-9-2026-12', 'atl-9', 'Edson Souza Rosa', '11940302522', 12, 2026, 50, '2026-12-25', 'pendente', 'Pix'),
('mens-atl-10-2026-12', 'atl-10', 'Gilmar Avelino Pires', '11997334903', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-11-2026-12', 'atl-11', 'Guilherme de Paula Mariano', '11975561445', 12, 2026, 100, '2026-12-10', 'pendente', 'Pix'),
('mens-atl-12-2026-12', 'atl-12', 'Guilherme Tadeu da Cruz', '11960662160', 12, 2026, 50, '2026-12-10', 'pendente', 'Pix'),
('mens-atl-13-2026-12', 'atl-13', 'Henrique Verza', '11987242754', 12, 2026, 100, '2026-12-10', 'pendente', 'Pix'),
('mens-atl-14-2026-12', 'atl-14', 'Ivan Luis dos Santos', '11966244143', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-15-2026-12', 'atl-15', 'Joana Angélica Dognani', '11983954970', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-16-2026-12', 'atl-16', 'Karina Fontes Frossard Luca', '11971684346', 12, 2026, 0, '2026-12-10', 'pendente', 'Pix'),
('mens-atl-17-2026-12', 'atl-17', 'Kevin Eduardo Aquino Dos Santos', '11979678099', 12, 2026, 100, '2026-12-10', 'pendente', 'Pix'),
('mens-atl-18-2026-12', 'atl-18', 'Lara Cavalcante Crema', '11930926187', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-19-2026-12', 'atl-19', 'Leandro Aires de Souza', '11979610584', 12, 2026, 100, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-20-2026-12', 'atl-20', 'Leandro Perez', '11995356898', 12, 2026, 50, '2026-12-23', 'pendente', 'Pix'),
('mens-atl-21-2026-12', 'atl-21', 'Letícia Frossard Luca', '11917034346', 12, 2026, 0, '2026-12-15', 'pendente', 'Pix'),
('mens-atl-22-2026-12', 'atl-22', 'Liliane Raquel de Oliveira', '11983155537', 12, 2026, 50, '2026-12-10', 'pendente', 'Pix'),
('mens-atl-23-2026-12', 'atl-23', 'Lucca de Carvalho Cury', '11978870470', 12, 2026, 0, '2026-12-12', 'pendente', 'Pix'),
('mens-atl-24-2026-12', 'atl-24', 'Marcos Alves do Nascimento', '11992160929', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-25-2026-12', 'atl-25', 'Marcos dos Santos Bezerra', '11986812382', 12, 2026, 100, '2026-12-15', 'pendente', 'Pix'),
('mens-atl-26-2026-12', 'atl-26', 'Maria José Moreira', '11998996156', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-27-2026-12', 'atl-27', 'Mário Luciano Pereira', '11987473149', 12, 2026, 100, '2026-12-14', 'pendente', 'Pix'),
('mens-atl-28-2026-12', 'atl-28', 'Rafael Rodrigues Martins', '11981309381', 12, 2026, 50, '2026-12-06', 'pendente', 'Pix'),
('mens-atl-29-2026-12', 'atl-29', 'Renan Hipólito', '11969213042', 12, 2026, 100, '2026-12-16', 'pendente', 'Pix'),
('mens-atl-30-2026-12', 'atl-30', 'Ricardo Spinoza', '11947681047', 12, 2026, 50, '2026-12-02', 'pendente', 'Pix'),
('mens-atl-31-2026-12', 'atl-31', 'Romualdo Cassiano Santos de Melo', '11984937030', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-32-2026-12', 'atl-32', 'Rubens Ferreira Alves', '11999704255', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-33-2026-12', 'atl-33', 'Same Cury Neto', '11993930100', 12, 2026, 150, '2026-12-12', 'pendente', 'Pix'),
('mens-atl-34-2026-12', 'atl-34', 'Stephany Dias Tavares', '11986538088', 12, 2026, 50, '2026-12-05', 'pendente', 'Pix'),
('mens-atl-35-2026-12', 'atl-35', 'Leandro Leal Luca', '11993024903', 12, 2026, 50, '2026-12-15', 'pendente', 'Pix'),
('mens-atl-36-2026-12', 'atl-36', 'Guilherme de Freitas Leite', '11913159678', 12, 2026, 50, '2026-12-10', 'pendente', 'Pix')
ON CONFLICT (atleta_id, mes_referencia, ano_referencia) DO NOTHING;
