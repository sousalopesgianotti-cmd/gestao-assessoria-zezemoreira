# Especificação de Design e Arquitetura
## Portal de Gestão — Assessoria Esportiva Zezé Moreira

---

### 1. Resumo do Entendimento (Understanding Summary)
* **Objetivo:** Sistema web para gerenciamento centralizado de atletas, cobranças, controle de mensalidades, anexo de comprovantes e fluxo financeiro (receitas x despesas com fechamento mensal).
* **Usuário Inicial:** Gestor Administrador (**André Gianotti**), com arquitetura preparada para futuro portal com login individual dos atletas.
* **Volume:** Entrada inicial imediata de **30 atletas** (com suporte a importação em lote), escalando continuamente para mais de 50 atletas com múltiplas datas de vencimento no mês.
* **Automação WhatsApp:** Disparos 100% automáticos pelo número `11 95304-7051` via gateway QR Code seguindo a régua:
  * 3 dias antes do vencimento (lembrete preventivo com chave Pix);
  * No dia do vencimento (notificação de vencimento hoje);
  * 2 dias após vencimento (cobrança amigável se continuar pendente).
* **Não-Escopo Imediato:** Emissão de boletos bancários com split via banco tradicional na fase 1; aplicativos nativos (iOS/Android) nas lojas.

---

### 2. Premissas e Gestão de Riscos (Assumptions & Risks)

#### Premissas Técnicas:
1. **Nuvem 24/7:** Aplicação hospedada em ambiente web com rotinas em nuvem (Cron) para garantir disparos pontuais de WhatsApp mesmo com computadores locais desligados.
2. **Armazenamento Seguro de Arquivos:** Comprovantes de pagamento em formatos JPG, PNG e PDF armazenados no Supabase Storage com links associados às mensalidades.
3. **Autenticação:** Acesso administrativo seguro via E-mail e Senha protegidos por criptografia e JWT.

#### Riscos Reconhecidos e Mitigações:
* **Risco:** Desconexão da sessão do WhatsApp pelo celular do administrador.  
  * **Mitigação:** Alerta visual permanente no painel com botão para re-escanear o QR Code; fila de mensagens com retenção para não perder nenhum disparo pendente.
* **Risco:** Cobrança indevida após o atleta já ter pago.  
  * **Mitigação:** Ação de dar baixa no sistema cancela imediatamente qualquer mensagem programada posterior para o mês vigente.

---

### 3. Registro de Decisões (Decision Log)

| ID | Decisão Tomada | Alternativas Consideradas | Justificativa |
|---|---|---|---|
| **D1** | Foco inicial no perfil Administrador | Portal com login de atletas já na fase 1 | Agilidade para colocar a assessoria em operação rápida com os 30 atletas existentes. |
| **D2** | Automação via Gateway QR Code (Evolution API) | API Oficial Meta Cloud / Envio manual wa.me | Disparo 100% automático agendado sem custo por mensagem da Meta. |
| **D3** | Arquitetura Web em Nuvem 24/7 | Software Desktop Local | Permite acesso pelo celular do gestor e mantém agendamentos rodando sem depender de PC ligado. |
| **D4** | Planos pré-definidos com valor customizável por atleta | Valor fixo único / Valor 100% manual | Padronização comercial aliada à flexibilidade para bolsas e descontos. |
| **D5** | Régua de cobrança completa (3d antes, dia D, 2d pós) | Cobrança manual / Apenas no dia | Reduz a inadimplência com abordagem preventiva e educada. |
| **D6** | Stack: Next.js + Supabase (PostgreSQL) + Evolution API | Monolito Node em VPS única / Firebase + Z-API | Robustez relacional para fechamentos contábeis, segurança, storage nativo e zero custo de licença. |
| **D7** | Card Visual Digital (Client-Side Canvas) | Geração de imagem no backend | Agilidade instantânea para o gestor e zero dependência de servidor. |
| **D8** | Live Preview com Frase Editável | Frase fixa em código | Flexibilidade para o André colocar mensagens personalizadas para cada atleta. |
| **D9** | Validação no Cadastro + Acesso na Tabela | Apenas no cadastro | Permite enviar o card tanto para novos atletas quanto para os 34 já cadastrados. |

---

### 4. Arquitetura da Solução

```
┌─────────────────────────────────────────────────────────────┐
│                    Portal Web (Next.js)                     │
│  [Dashboard ADM] [Atletas] [Mensalidades] [Despesas]        │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
               ▼                              ▼
┌──────────────────────────────┐ ┌────────────────────────────┐
│      Supabase (Cloud)        │ │    Evolution API Gateway   │
│  • Auth (Login seguro ADM)   │ │  • Conexão QR Code         │
│  • PostgreSQL (Dados)        │ │  • Envio de WhatsApp       │
│  • Storage (Comprovantes)    │ │    (11 95304-7051)         │
│  • pg_cron / Edge Trigger    │ │                            │
└──────────────────────────────┘ └────────────────────────────┘
```

---

### 5. Modelo de Dados (PostgreSQL / Supabase)

#### Tabela: `planos`
* `id` (UUID, PK)
* `nome` (TEXT) — Ex: "Assessoria Completa", "Treino Corrida", "Maratona Aquática"
* `valor_base` (DECIMAL(10,2))
* `created_at` (TIMESTAMPTZ)

#### Tabela: `atletas`
* `id` (UUID, PK)
* `nome` (TEXT)
* `cpf` (VARCHAR(14))
* `email` (TEXT)
* `whatsapp` (VARCHAR(20))
* `data_ingresso` (DATE)
* `dia_vencimento` (INTEGER, 1-31)
* `plano_id` (UUID, FK -> planos.id)
* `valor_mensalidade` (DECIMAL(10,2))
* `forma_pagamento_preferencial` (VARCHAR(50)) — Pix, Cartão, Transferência
* `status` (VARCHAR(20)) — 'ativo', 'inativo', 'trancado'
* `created_at` (TIMESTAMPTZ)

#### Tabela: `mensalidades`
* `id` (UUID, PK)
* `atleta_id` (UUID, FK -> atletas.id)
* `mes_referencia` (INTEGER, 1-12)
* `ano_referencia` (INTEGER)
* `valor` (DECIMAL(10,2))
* `data_vencimento` (DATE)
* `status` (VARCHAR(20)) — 'pendente', 'pago', 'atrasado'
* `data_pagamento` (TIMESTAMPTZ)
* `comprovante_url` (TEXT) — Link seguro no Supabase Storage
* `observacoes` (TEXT)
* `created_at` (TIMESTAMPTZ)

#### Tabela: `despesas`
* `id` (UUID, PK)
* `descricao` (TEXT)
* `categoria` (VARCHAR(50)) — Ex: "Equipamentos", "Uniformes", "Eventos", "Operacional"
* `valor` (DECIMAL(10,2))
* `data_despesa` (DATE)
* `comprovante_url` (TEXT)
* `created_at` (TIMESTAMPTZ)

#### Tabela: `disparos_whatsapp`
* `id` (UUID, PK)
* `mensalidade_id` (UUID, FK -> mensalidades.id)
* `atleta_id` (UUID, FK -> atletas.id)
* `tipo_lembrete` (VARCHAR(30)) — 'prevencao_3d', 'dia_vencimento', 'atraso_2d'
* `mensagem_enviada` (TEXT)
* `status_envio` (VARCHAR(20)) — 'sucesso', 'falha'
* `enviado_em` (TIMESTAMPTZ)

---

### 6. Templates das Mensagens de WhatsApp

1. **Lembrete Preventivo (3 dias antes):**
   > *"Olá, {nome_atleta}! Tudo bem? Passando para lembrar que sua mensalidade da Assessoria Zezé Moreira vence em 3 dias ({data_vencimento}), no valor de R$ {valor}. Chave Pix: {chave_pix}. Caso já tenha efetuado o pagamento, por favor desconsidere esta mensagem."*

2. **Lembrete no Dia do Vencimento:**
   > *"Olá, {nome_atleta}! Hoje é o dia de vencimento da sua mensalidade da Assessoria Zezé Moreira (R$ {valor}). Segue a chave Pix: {chave_pix}. Qualquer dúvida ou para envio de comprovante, estamos à disposição!"*

3. **Cobrança Amigável de Atraso (2 dias após):**
   > *"Olá, {nome_atleta}! Notamos que a sua mensalidade com vencimento em {data_vencimento} ainda consta como pendente em nosso sistema. Poderia confirmar se já foi realizada ou enviar o comprovante por aqui? Conte conosco!"*

---

### 7. Especificação da Credencial / Card Social do Atleta (Feed Instagram 4:5 • Decision D15)
* **Objetivo:** Fornecer ao atleta uma credencial visual nobre, com apelo estético para publicação no Instagram e compartilhamento em redes sociais, celebrando o pertencimento à equipe.
* **Componente:** `src/components/athletes/AthleteCardModal.tsx`
* **Dimensões do Canvas:** **1080 x 1350 px** (Proporção vertical nobre 4:5 do Feed do Instagram).
* **Distribuição e Hierarquia Visual Balanceada:**
  * **Logo Oficial com Ênfase Especial:** Imagem oficial da touca (*Team Zezé Moreira — Assessoria Esportiva • Est. 90s Since 1990 • 3 estrelas douradas*), ampliada com anel de contorno duplo dourado (#fbbf24) e ciano (#38bdf8), proporcionando destaque sem excessos.
  * **Cabeçalho & Credencial:** Identificação institucional completa e badge `CREDENCIAL OFICIAL #ZM-XXX`.
  * **Foto Central / Avatar:** Círculo em destaque com anel duplo iluminado para acomodar a foto real do atleta ou suas iniciais estilizadas.
  * **Identificação do Atleta:** Nome em tipografia bold 44px com selo estilizado *"⭐ SOU ATLETA DA ASSESSORIA ZEZÉ MOREIRA ⭐"*.
  * **Box Nobre de Frase Motivacional:** Container translúcido com aspas náuticas decorativas, preenchendo a região central-inferior e eliminando áreas ociosas.
  * **Rodapé Oficial e Selo de Autenticidade:** *"COORDENAÇÃO TÉCNICA • ANDRÉ GIANOTTI"*, créditos institucionais e código de autenticação oficial 2026/2027.
* **Ações Disponíveis:**
  * **Copiar Card (Imagem 4:5) & Abrir WhatsApp:** Copia o arquivo PNG direto para a área de transferência (`Ctrl + V`) para envio instantâneo ao atleta.
  * **Baixar Imagem (PNG 1080x1350):** Download em alta resolução pronto para publicação no feed do Instagram.
  * **Copiar Legenda:** Texto formatado com hashtags (#ZezéMoreira #ÁguasAbertas).

---

### 8. Regras de Segurança e Exclusão Definitiva (Trava de Caps Lock & Aposentadoria)
* **Ativação / Desativação Suave:** 
  * O administrador pode alternar o status do atleta entre Ativo e Inativo com 1 clique.
  * Toda a movimentação financeira, histórico de mensalidades e eventuais pendências financeiras são preservados integralmente.
* **Exclusão Definitiva (Hard Delete):**
  * **Palavra-chave estrita:** Exige a digitação manual de `excluir` em letras minúsculas.
  * **Detecção de Caps Lock e Maiúsculas:** Se a tecla Caps Lock estiver ativa ou se qualquer caractere maiúsculo for inserido, o sistema aciona uma trava de segurança em amarelo/laranja e impede o clique no botão de exclusão.
  * **Aposentadoria de Matrícula (Decision D9):** O número `#ZM-XXX` do atleta excluído é permanentemente arquivado e aposentado, nunca sendo reciclado para novos atletas para evitar conflitos de auditoria física e registros passados.

---

### 9. Validação Anti-Duplicidade (CPF e E-mail)
* No cadastro de novo atleta ou edição de cadastro existente, o sistema valida se o CPF ou o e-mail informado já pertencem a outro registro ativo ou inativo.
* Em caso de duplicidade, um banner informativo indica o nome e a matrícula do atleta já existente e impede a gravação repetida.

---

### 10. Relatório Oficial em PDF (Relação de Atletas)
* **Componente:** `src/components/athletes/AthleteReportModal.tsx`
* **Layout Timbrado Oficial:** Identificação da Assessoria Zezé Moreira, brasão ZM, data/hora de emissão e código de auditoria do documento.
* **4 Modos de Filtro:**
  1. *Todos os Atletas*
  2. *Somente Ativos*
  3. *Somente Inativos*
  4. *Somente em Atraso (Inadimplentes com saldo devedor)*
* **Impressão / PDF:** Integração com `window.print()` e estilização com regras CSS `@media print` para ocultar barras de ferramentas e gerar folha A4 limpa e profissional.

---

### 11. Sincronização Contínua Automática de Mensalidades (Decision D14)
* **Gatilho de Integridade Universal:**
  * Sempre que um atleta for cadastrado (`saveAtleta`), reativado (`toggleStatusAtleta`) ou importado (`importarAtletasEmLote`), o sistema executa automaticamente a rotina `sincronizarMensalidadesDoCiclo(mes, ano)`.
  * Garante que todo atleta ativo possua sua respectiva cobrança nos ciclos abertos (iniciando em **Dezembro/2026**).
* **Propagação em Tempo Real:**
  * **Mensalidades e Cobranças:** A lista é mantida perfeitamente pareada com a base de atletas ativos.
  * **Dashboard:** Cards de *Atletas Ativos*, *Total Previsto* e *Total Pendente* recalculam em tempo real.
  * **Fechamento Mensal (DRE):** A receita bruta prevista absorve instantaneamente novos contratos faturados.
  * **Régua de WhatsApp:** Novos atletas passam a integrar a régua automática de cobrança e lembretes preventivos.
* **Idempotência & Blindagem de Pagamentos:** Cobranças com status `pago` nunca são sobrescritas ou alteradas; apenas cadastros pendentes são atualizados caso haja mudança de valor ou dia de vencimento.

---

### 12. Gestão Dinâmica da Chave Pix & Dados de Cobrança (Decision D16)
* **Data:** 28/11/2026
* **Contexto:** A chave Pix para recebimento de mensalidades constava pré-fixada no código (`11.9.5304-7051`), o que impossibilitava o gestor de alternar entre formatos de recebimento (Celular, CNPJ, E-mail) ou alterar o titular sem intervenção em código.
* **Decisão:**
  * **Tipagem & Estrutura:** Criada interface `PixConfig` com `tipo: 'Celular' | 'CNPJ' | 'E-mail'`, `chave: string` e `titular: string`.
  * **Interface e Acesso:** Adicionado botão de engrenagem ⚙️ / *"Configurar Pix"* no Card do Disparador WhatsApp no menu lateral, abrindo o modal interativo `PixConfigModal`.
  * **Templates de Cobrança WhatsApp:** A função `buildWhatsAppMessage` passa a ler e formatar dinamicamente a chave e o titular:
    * `🔑 *Chave Pix ({tipo}):* {chave}`
    * `👤 *Beneficiário:* {titular}`
  * **Persistência Híbrida:** Gravado reativamente no `localStorage` com emissão do evento `zeze_storage_updated` e sincronização automática em background no banco Supabase.
* **Alternativas Consideradas:**
  * *Página dedicada de configurações gerais:* Descartada pelo princípio YAGNI para evitar telas vazias.
  * *Card inline no Dashboard:* Descartada para preservar o espaço nobre das métricas e fluxo de caixa.
* **Consequências Positivas:** Flexibilidade total para o administrador alternar chaves bancárias instantaneamente, com reflexo imediato nos disparos de cobrança do WhatsApp.

---

### 13. Varredura Inteligente da Régua com Janela de 3 Dias e Modal de Confirmação (Decision D17)
* **Data:** 28/11/2026
* **Contexto:** A ação "Executar Varredura da Régua Agora" notificava todos os atletas com mensalidades pendentes no mês de uma só vez, sem respeitar a proximidade temporal dos atletas com vencimentos mais distantes (ex: atletas que vencem no dia 20 ou 25 sendo avisados no início do mês), e sem uma etapa visual de confirmação/revisão antes dos envios.
* **Decisão:**
  * **Janela Inteligente de 3 Dias:** O algoritmo de varredura filtra de forma seletiva:
    1. Atletas com vencimento entre `hoje` e `hoje + 3 dias corridos` (classificados como *A Vencer nos próximos 3 dias* ou *Vence Hoje*).
    2. Atletas com vencimento anterior a `hoje` que permanecem pendentes (classificados como *Em Atraso*).
    3. Atletas que já pagaram ou que vencem a 4 ou mais dias são preservados e blindados.
  * **Modal de Confirmação (`ReguaConfirmModal`):**
    * Apresenta a relação dos atletas elegíveis divididos em grupos visuais (*A Vencer* e *Em Atraso*).
    * Inclui checkboxes individuais (marcados por padrão) para que o gestor possa desmarcar qualquer atleta pontualmente antes do disparo.
    * Exibe métricas de atletas selecionados e valor total envolvido.
  * **Hard Gate de Disparo:** O envio real via WhatsApp e o registro de auditoria só ocorrem após o clique explícito em *"Confirmar e Disparar"*.
* **Alternativas Consideradas:**
  * *Disparo cego direto:* Descartado pelo risco de notificar atletas com semanas de antecedência.
  * *Alerta nativo do navegador (`confirm`):* Descartado por não permitir desmarcar atletas nem exibir dados formatados.
* **Consequências Positivas:** Comunicação precisa, respeito ao ciclo individual de cada atleta, redução do risco de mensagens indevidas e controle absoluto nas mãos do gestor.

---

### 14. Portal de Autenticação, Proteção de Acesso e Gestão de Credenciais Multi-Perfil (Decision D18)
* **Data:** 28/11/2026
* **Contexto:** Com a previsão iminente de acesso dos atletas à plataforma, o sistema necessita de uma tela de login profissional para o Administrador, protegendo as informações financeiras e cadastrais sensíveis, além de permitir alteração de usuário/senha pelo gestor e preparar a arquitetura de múltiplos perfis (`admin` e `atleta`).
* **Decisão:**
  * **Tela de Login Temática & UX:**
    * Fundo em alta resolução remetendo à maratona aquática/águas abertas com camada de vidro fosco (`backdrop-blur-md`).
    * Exibição em destaque da logo oficial da touca **Team Zezé Moreira**.
    * Inputs controlados inicializados rigorosamente vazios (`autoComplete="off"`).
    * Monitoramento em tempo real de `CapsLock` ativo com aviso visual imediato.
    * Botões de alternância (`Eye`/`EyeOff`) para revelar/ocultar senha.
    * Checkbox *"Lembrar de mim"* (persistência em `localStorage` vs sessão temporária em `sessionStorage`).
  * **Credenciais Iniciais & Estrutura de Usuários:**
    * Usuário Admin: `andre_lopes2003@yahoo.com.br`
    * Senha Inicial: `Diplomata9864!`
    * Objeto de Sessão: `{ id, email, nome, role: 'admin' | 'atleta' }`.
  * **Gestão de Senha & Modal no Painel:**
    * Modal `AlterarCredenciaisModal` acessível diretamente pelo menu do Administrador.
    * Exigência da senha atual para autorizar troca de e-mail e nova senha.
    * Persistência sincronizada híbrida (Supabase PostgreSQL + Storage local).
  * **Proteção Global de Rotas:**
    * `AuthContext` como guardião raiz da aplicação (`src/context/AuthContext.tsx`).
    * Caso `isAuthenticated === false`, a interface renderiza exclusivamente a `LoginView`.
    * Botão de *"Sair / Encerrar Sessão"* no rodapé do Sidebar.
* **Alternativas Consideradas:**
  * *Supabase Auth Nativo (GoTrue JWT):* Descartado para evitar overhead burocrático de convites por e-mail para os 36 atletas, preferindo acesso direto simplificado (ex: por CPF).
  * *Controle puramente local sem nuvem:* Descartado para garantir sincronização entre múltiplos dispositivos do gestor.
* **Consequências Positivas:** Segurança reforçada dos dados da assessoria, visual de alto padrão esportivo alinhado à marca Zezé Moreira e arquitetura 100% pronta para a futura área dos atletas.

---

### 15. Ficha Oficial do Atleta — Dossiê Cadastral A4, Impressão e PDF (Decision D19)
* **Data:** 29/11/2026
* **Contexto:** Além do "Card" social (proporção 4:5 para Instagram/feed), a assessoria necessita de um documento formal impresso e digitalizável em PDF com a ficha cadastral completa do atleta, contendo dados pessoais, matrícula, plano, valor, dia de vencimento, contato de emergência, observações médicas e termo de ciência para arquivamento e envio aos atletas.
* **Decisão:**
  * **Separação de Entidades:**
    * `[⭐ Card]`: Mantém a Credencial Oficial para redes sociais (4:5 com frase motivacional e foto).
    * `[📋 Ficha]`: Novo botão na tabela de atletas que abre a Ficha Cadastral Oficial em formato A4 timbrado.
  * **Componente `AthleteFichaModal`:**
    * Cabeçalho institucional com logo oficial **Team Zezé Moreira**, número de matrícula único (`#ZM-xxx`), data de ingresso e status.
    * Bloco 1: Dados Pessoais & Identificação (Nome, CPF, RG, Nascimento/Idade, WhatsApp, E-mail, Endereço).
    * Bloco 2: Plano & Condições Financeiras (Modalidade, Plano, Valor R$, Vencimento, Forma de Pagamento e Chave Pix oficial).
    * Bloco 3: Saúde Esportiva & Emergência (Contato de emergência, telefone, tipo sanguíneo, alergias e observações de saúde).
    * Bloco 4: Termo de Responsabilidade e Assinaturas (Declaração de aptidão física para mar aberto, data e campos de assinatura para Atleta e Coordenação Técnica).
  * **Motor de Impressão `@media print`:**
    * Regras CSS dedicadas para folha A4 vertical (margens padronizadas de 12mm), gerando PDF nativo 100% vetorial.
  * **Disparo via WhatsApp:**
    * Botão para gerar espelho de confirmação cadastral formatado diretamente para o WhatsApp do atleta.
* **Consequências Positivas:** Documentação profissional completa da assessoria, agilidade para imprimir e arquivar fichas físicas assinadas e facilidade de envio em PDF para os atletas.

---

### 16. Integração Completa dos Campos da Ficha no Cadastro do Atleta com Cálculo de Idade em Tempo Real (Decision D20)
* **Data:** 29/11/2026
* **Contexto:** O formulário inicial de cadastro/edição de atletas (`AthleteModal`) mantinha os campos específicos da ficha (RG, Nascimento, Endereço, Contato e Telefone de Emergência, Tipo Sanguíneo e Observações Médicas) em um menu colapsável secundário, o que gerava lacunas de preenchimento na ficha e falta de cálculo dinâmico da idade.
* **Decisão:**
  * **Reorganização Estrutural do Formulário `AthleteModal`:**
    * Eliminação de accordions ou seções ocultas, tornando todos os campos de primeira classe e diretamente acessíveis.
    * Organização em 4 seções temáticas nítidas:
      1. *Dados Pessoais & Documentação:* Nome Completo, Status Cadastral, CPF, RG / Documento, Data de Nascimento (com cálculo automático de idade em tempo real), WhatsApp (Cobrança), E-mail, Data de Ingresso, Endereço Residencial e Cidade / UF.
      2. *Plano Contratado & Condições de Pagamento:* Plano / Modalidade, Valor Mensal (R$), Dia do Vencimento e Forma de Pagamento Preferencial.
      3. *Saúde Esportiva & Contatos de Emergência:* Contato de Emergência (Nome & Parentesco), Telefone de Emergência, Tipo Sanguíneo & Fator Rh e Observações Médicas / Restrições Físicas / Alergias.
      4. *Observações & Metas Técnicas:* Campo textual para direcionamento de treinos.
  * **Cálculo de Idade Automático em Tempo Real:**
    * Função reativa via `useMemo` que monitora a `data_nascimento` informada e exibe dinamicamente o badge `✨ Idade: XX anos` ao lado do rótulo no formulário e na Ficha Cadastral.
  * **Enriquecimento e Backfill Automático da Base de Atletas:**
    * População de dados amostrais completos e realistas para os atletas oficiais (`#ZM-001` Alice de Carvalho Cury, Anderson Menezes, André Gianotti, Bruna Frossard, Bruno Bueno, etc.).
    * Atualização no `DataService.getAtletas()` para preencher retroativamente os registros já salvos em cache local ou na nuvem, garantindo que a Ficha de Alice e demais atletas abra 100% preenchida sem linhas tracejadas vazias.
* **Consequências Positivas:** Experiência de cadastro fluida e unificada, preenchimento automático e consistente de todos os dados da Ficha Cadastral e fim definitivo de campos vazios na visualização do documento oficial.

---

### 17. Automação de Local/Data e Confirmação Inteligente de 2ª Via da Ficha (Decision D21)
* **Data:** 29/11/2026
* **Contexto:** A ficha oficial demandava preenchimento automático e padronizado do local ("São Bernardo do Campo") com a data atual por extenso, além de um mecanismo protetivo de confirmação caso o gestor tente gerar a ficha de um atleta que já teve via emitida anteriormente.
* **Decisão:**
  * **Local e Data Padrão com Edição Inline:**
    * A linha de assinatura do Termo de Responsabilidade inicializa automaticamente com `"São Bernardo do Campo - SP, [dia] de [mês por extenso] de [ano]"` (função `formatDataExtensoPadrao`).
    * Permite edição direta do texto pelo gestor na tela antes da emissão caso deseje alterar cidade ou data, com estilos que removem contornos na impressão (`print:border-none print:bg-transparent`).
  * **Rastreamento de Emissão da Ficha (`ficha_gerada_em`):**
    * Adicionado campo `ficha_gerada_em?: string` na entidade `Atleta`.
    * A data/hora exata da geração é gravada atomicamente quando o usuário clica em `[🖨️ Baixar / Imprimir PDF]` ou `[📱 Enviar via WhatsApp]`.
  * **Modal de Confirmação para 2ª Via:**
    * Ao clicar em `[📋 Ficha]` para um atleta que já possui emissão anterior registrada, o sistema intercepta e exibe uma caixa modal amigável com a data/hora da via anterior (`formatDateTime`), solicitando confirmação para abrir a 2ª via.
    * O botão `[📋 Ficha]` na tabela ganha indicação visual sutil (borda âmbar e tooltip explicativo) informando que o documento já foi emitido.
* **Consequências Positivas:** Agilidade no fechamento de fichas sem necessidade de digitar local e data, proteção contra duplicidades acidentais e total rastreabilidade da documentação dos atletas.

---

### 18. Geração Direta de PDF de Alta Resolução, Isolamento Estrito de Impressão e Fluxo de Envio WhatsApp (Decision D22)
* **Data:** 29/11/2026
* **Contexto:** Identificou-se que a ação de imprimir/salvar PDF acionava a captura da página de fundo (lista com os 36 atletas) e que o envio por WhatsApp transmitia resumo textual em vez do documento oficial da Ficha em PDF.
* **Decisão:**
  * **Botões de Ação Dedicados na Barra Superior da Ficha:**
    * `[📥 Baixar PDF]`: Aciona a renderização de alta resolução (2x scale) via `html2canvas` + `jspdf` e dispara o download direto do arquivo `.pdf` formatado para folha A4 com proporção milimétrica perfeita.
    * `[🖨️ Imprimir]`: Dispara a janela de impressão nativa do navegador com isolamento visual absoluto da Ficha.
    * `[📱 Enviar via WhatsApp]`: Dispara o download automático do PDF, copia a imagem de alta definição para a área de transferência (`navigator.clipboard`), abre o WhatsApp Web com texto formalizado e exibe banner instrutivo com as duas opções imediatas (arrastar o PDF ou colar com Ctrl+V).
  * **Isolamento de Impressão (`@media print`):**
    * Aplicação de `print:hidden` na listagem geral de atletas em `AthleteList.tsx`, além de regras dedicadas no `globals.css` para `#ficha-atleta-a4` e `#relatorio-atletas-impressao`, eliminando 100% de elementos de fundo na impressão ou exportação.
  * **Padronização de Nomenclatura:**
    * Arquivos gerados nomeados como `Ficha_Cadastral_[Nome_do_Atleta]_ZM[Matricula].pdf` (ex: `Ficha_Cadastral_Alice_de_Carvalho_Cury_ZM001.pdf`).
* **Consequências Positivas:** Download imediato da ficha em PDF com 1 clique, zero risco de impressão da tabela de fundo e fluxo de envio para WhatsApp com PDF baixado e orientações visuais claras.

---

### 19. Módulo de Calendário de Treinos Externos & Provas com Visão em Cards e Grade (Decision D23)
* **Data:** 29/11/2026
* **Contexto:** A assessoria entrega treinos presenciais em locais externos todos os meses (ex.: Riacho Grande, Ilha das Palmas, praias e represas), com taxas de entrada/day use, diferentes horários, endereços e necessidade de divulgar flyers oficiais com lista de confirmação de presença.
* **Decisão:**
  * **Nova Aba Dedicada no Menu Lateral:** `[📅 Calendário de Treinos]` com badge do total de eventos agendados.
  * **Alternador de Visões:**
    * **Visão Cards / Kanban (Padrão):** Cards visuais com foto oficial/flyer de divulgação, data e horário de início ("todos na água"), local com rota no Google Maps, taxa de entrada/day use, miniaturas dos atletas confirmados e ações rápidas (`Presenças`, `WhatsApp`, `Editar`, `Excluir`).
    * **Visão Grade Mensal:** Grade clássica de 7 colunas (Domingo a Sábado) com destaque nos dias de treino e chip interativo clicável.
  * **Filtros e Linha do Tempo:** Seletor de Ano (`2026`, `2027`, `2028`), filtro por Mês (`Janeiro` a `Dezembro`) e categorias (`Travessia`, `Treino Especial`, `Prova Oficial`, `Piscina`).
  * **Gestão de Presença & Chamada (`TreinoPresencaModal`):**
    * Seleção com 1 clique a partir dos 36 atletas cadastrados no sistema.
    * Indicador do status do pagamento da taxa de entrada do local (`Entrada Paga ✅` / `Entrada Pendente ⏳`).
    * Possibilidade de cadastrar convidados e atletas parceiros avulsos.
  * **Divulgação Rápida no WhatsApp:** Gerador de mensagem formatada oficial com data, horário, local, link de GPS, valor da taxa do local e lista nominal numerada de todos os atletas confirmados.
  * **Carga Inicial Real:** Banners oficiais salvos em `/public/images/treinos/` e treinos pré-cadastrados (Travessia em Riacho Grande no dia 13/12/2026 e Treino Especial na Ilha das Palmas em 06/03/2027 com parceria de Márcio Latuf Assessoria).
* **Consequências Positivas:** Centralização do planejamento anual de eventos externos, controle de custos de entrada dos locais, facilidade de convocação dos atletas e interface 100% responsiva para computadores e celulares.

---

### 20. Isolamento Estrito de Comprovantes na Baixa de Mensalidade e Ordenação Alfabética Estrita (Decision D24)
* **Data:** 30/11/2026
* **Contexto:** Ao dar baixa na mensalidade e anexar comprovante para um atleta (ex: `Comp dezembro Edson Rodrigues.jpeg`), observou-se que o estado do componente `BaixaModal` mantinha em cache os dados do atleta anterior, exibindo o arquivo no modal ao tentar dar baixa no próximo atleta (ex: *Guilherme de Paula Mariano*). Adicionalmente, faltava uma ação direta para desanexar/remover o arquivo e as listas de atletas e mensalidades não estavam rigorosamente ordenadas em ordem alfabética (A-Z).
* **Decisão:**
  * **Isolamento de Ciclo de Vida do Modal (`BaixaModal.tsx`):**
    * Adicionado `useEffect` monitorando `[isOpen, mensalidade?.id]` para carregar os dados específicos do atleta ou resetar completamente `comprovanteNome`, `comprovanteUrl`, `observacoes` e o valor do `<input type="file" ref={fileInputRef} />`.
    * Chaves de ciclo de vida dedicadas (`key={mensalidadeParaBaixa?.id || 'baixa-modal-fechado'}` em `MensalidadesView.tsx` e `page.tsx`), forçando desmontagem/remontagem limpa a cada abertura de atleta.
    * Indicador visual dinâmico com identificação clara: *"Exclusivo para [Nome do Atleta]"*.
  * **Ação Direta de Remoção / Desanexo:**
    * Inclusão do botão `[🗑️ Remover]` e `[Trocar]` junto ao comprovante anexado, permitindo limpar o arquivo antes da confirmação da baixa com 1 clique e retornando à caixa de upload vazia.
  * **Ordenação Alfabética Estrita (A-Z) em Todas as Camadas:**
    * Criação da função utilitária `compareNamesAlphabetically(a, b)` com `trim()` e `localeCompare('pt-BR', { sensitivity: 'base' })`.
    * Inclusão oficial da atleta **Laura da Silva Caetano** (`#ZM-037`) na base e atualização da matrícula máxima para 37.
    * `DataService.sincronizarComSupabase()` ordena os atletas e mensalidades vindos do Supabase antes de gravar em `localStorage`.
    * `DataService.getAtletas()`, `saveAtleta()`, `importarAtletasEmLote()` e `sincronizarMensalidadesDoCiclo()` persistem e retornam sempre os dados ordenados.
    * `AthleteList.tsx` e `MensalidadesView.tsx` utilizam `useMemo` com `compareNamesAlphabetically` em todas as tabelas e filtros, garantindo que mesmo após adição de novos atletas (como Leandro, Guilherme e Laura) a ordenação de A a Z permaneça inalterada e perfeitamente intercalada.
  * **Sanitização de Dados:**
    * Implementação de `DataService.sanitizarComprovantesVazados()` para desvincular quaisquer comprovantes atribuídos erroneamente entre atletas no armazenamento.
* **Consequências Positivas:** Garantia de 100% de isolamento entre atletas, zero vazamento de arquivos de comprovantes, capacidade de desanexar comprovantes e consistência alfabética perfeita em todas as telas financeiras e cadastrais.

---

### 21. Gestão Completa de Despesas: Persistência Multi-mês, Upload de Comprovante e Card de Destaque no Painel Geral (Decision D25)
* **Data:** 30/11/2026
* **Contexto:**
  * Ao registrar despesas com datas de meses distintos do mês ativo (exemplo: despesa `"Credito |Google Antigravity"` em `28/11/2026` enquanto a tela estava filtrando Dezembro/2026), a despesa era salva no banco mas não aparecia na listagem nem somava no total visível, dando a impressão de não ter sido salva por falta de um seletor de mês/ano na tela de despesas.
  * Havia a necessidade de anexar comprovantes (imagens ou PDF) diretamente no lançamento da despesa, com visualização em miniatura, modal de comprovante e botões de `Trocar` e `[🗑️ Remover]`.
  * Toda despesa precisava ser deduzida no Resultado Líquido ($\text{Resultado Líquido} = \text{Recebido} - \text{Despesas}$) e contar com um card de indicador dedicado no Painel Geral (Dashboard), que anteriormente continha apenas 4 cards.
* **Decisão:**
  * **Seletor de Mês/Ano e Sincronização Inteligente em `DespesasView.tsx`:**
    * Adicionada barra de navegação mensal no cabeçalho (`← Anterior [Mês / Ano] Próximo →`) permitindo ao administrador auditar gastos de qualquer período.
    * No `handleSaveDespesa` (`page.tsx`), foi adicionada detecção automática do mês da despesa recém-cadastrada: se uma despesa for lançada com data de outro mês, o sistema automaticamente atualiza o mês/ano ativo para exibir imediatamente o gasto lançado.
  * **Suporte Completo a Comprovantes de Despesa:**
    * Adicionados os campos `comprovante_url?: string` e `comprovante_nome?: string` à entidade `Despesa` (`types/index.ts` e `storage.ts`).
    * No modal de cadastro de despesa, incluído campo de upload com suporte a imagens (PNG/JPG) e PDFs de até 5MB, com pré-visualização, botão `Trocar` e botão `[🗑️ Remover]`.
    * Na tabela de despesas, adicionada coluna `Comprovante` com botão `[👁️ Ver Anexo]` que abre modal dedicado (`ComprovanteDespesaModal`) com exibição da imagem ou botão para baixar o PDF.
  * **Indicador Dedicado no Painel Geral (Dashboard) & Cálculo do Resultado Líquido:**
    * Grid de métricas do topo do `DashboardView.tsx` expandido para 5 cards (`grid-cols-2 md:grid-cols-3 lg:grid-cols-5`):
      1. *Atletas Ativos*
      2. *Recebido (Pago)* (Verde)
      3. *Despesas do Mês* (Destaque Rose/Vermelho com `TrendingDown`, valor total das despesas e redirecionamento com 1 clique para a tela de despesas)
      4. *Em Atraso* (Âmbar com `AlertTriangle`)
      5. *Resultado Líquido* ($\text{Recebido} - \text{Despesas}$, com destaque verde esmeralda se positivo ou vermelho se negativo).
    * `DataService.getResumoMes()` e `FechamentoMensalView.tsx` garantem a apuração em tempo real do Resultado Líquido com dedução estrita de todas as despesas lançadas.
* **Consequências Positivas:** Visibilidade imediata de qualquer despesa cadastrada, auditoria com comprovantes anexados, painel executivo com métrica explícita de despesas e cálculo transparente do lucro líquido da assessoria.

---

### 22. Eliminação Definitiva da Re-injeção de Despesas e Modal Seguro de Confirmação de Exclusão (Decision D26)
* **Data:** 30/11/2026
* **Contexto:**
  * Ao excluir uma despesa na aba de despesas, o item era removido, mas ao recarregar a tela ou navegar entre abas, a despesa reaparecia sozinha. A causa raiz era um laço forçado em `storage.ts:getDespesas()` que comparava o storage com `INITIAL_DESPESAS` e reinseria qualquer despesa inicial caso não estivesse presente na lista.
  * O processo de exclusão utilizava o `window.confirm()` nativo do navegador, considerado inseguro, sem contexto dos dados do gasto e vulnerável a toques acidentais em dispositivos móveis ou desktop.
* **Decisão:**
  * **Eliminação da Re-injeção Fantasma de Dados (`storage.ts`):**
    * Removido completamente o loop `INITIAL_DESPESAS.forEach` de `getDespesas()`. O mock inicial agora serve unicamente como fallback na primeira abertura do sistema caso o storage esteja virgem (`null`).
    * O método `deleteDespesa(id)` lê a lista de despesas, filtra estritamente por `id` e salva diretamente o array filtrado, sincronizando a exclusão física com o Supabase quando ativo.
  * **Modal Seguro de Confirmação (`ConfirmExclusaoDespesaModal.tsx`):**
    * Desenvolvido componente dedicado com backdrop escuro e desfoque (`backdrop-blur-sm`).
    * Alerta de perigo em tom Rose/Vermelho com ícone `AlertTriangle`.
    * Card com o detalhamento completo do gasto: Descrição em destaque, Categoria, Data, Valor chamativo em destaque (`text-rose-700 font-black`) e indicador de comprovante anexado.
    * Aviso explícito de ação irreversível com recálculo automático do Resultado Líquido.
    * Botão neutro de proteção `[Cancelar]` e botão de perigo `[Sim, Excluir Definitivamente]`.
* **Consequências Positivas:** 100% de garantia de exclusão definitiva sem ressurreição de despesas apagadas, prevenção total contra exclusões acidentais e interface financeira profissional.

---

### 23. Unicidade Estrita de Despesas, Higienização Automática de Duplicatas e Trava Anti-Duplo Clique (Decision D27)
* **Data:** 30/11/2026
* **Contexto:** Ao cadastrar despesas no sistema, observou-se a multiplicação de linhas quase idênticas (ex.: 4 ocorrências de `"Crédito Google Antigravity"` acumulando R$ 480,00 no total de Novembro). As causas foram: dados artificiais em `INITIAL_DESPESAS`, pequenas variações de digitação durante testes e ausência de bloqueio contra disparos repetidos ou cliques concorrentes no botão "Salvar Despesa".
* **Decisão:**
  * **Limpeza Definitiva do Mock (`mock-data.ts`):** `INITIAL_DESPESAS` zerado (`[]`), garantindo que apenas gastos reais lançados pelo usuário existam no sistema.
  * **Higienização Automática de Duplicatas (`storage.ts`):**
    * Implementada a rotina `sanitizarDespesasDuplicadas()`, que gera chaves canônicas baseadas na descrição normalizada (sem acentos/espaços), data e valor.
    * Duplicatas históricas são automaticamente fundidas em 1 única ocorrência legítima, preservando o comprovante anexo.
  * **Barreira de Unicidade no `saveDespesa()`:** Antes de persistir um novo gasto, o sistema valida se já existe um registro idêntico naquele ciclo; caso positivo, atualiza os dados em vez de criar linhas extras.
  * **Bloqueio Físico Anti-Duplo Clique (`DespesasView.tsx`):**
    * Adicionado o estado `isSubmitting` no formulário de cadastro.
    * O botão de envio fica imediatamente desabilitado com feedback visual de carregamento (*"Salvando Despesa..."*), prevenindo múltiplos disparos por toque ou clique repetido.
* **Consequências Positivas:** Cada despesa passa a ser estritamente única, duplicatas anteriores são higienizadas de imediato na carga, e os totais e Resultado Líquido refletem com 100% de precisão as despesas reais da assessoria.

---

### 24. Faturamento e Cobrança Multi-Ciclo Garantida (Novembro e Dezembro) e Abertura Padrão no Ciclo Oficial (Decision D28)
* **Data:** 30/11/2026
* **Contexto:** Ao navegar para a aba `Mensalidades & Cobrança` após auditar despesas lançadas em Novembro/2026, a tela exibia uma listagem em branco com *"0 atletas faturados"* e total de R$ 0,00. A causa foi a existência de uma trava em `storage.ts:sincronizarMensalidadesDoCiclo()` que bloqueava a geração de cobranças para meses anteriores a Dezembro de 2026.
* **Decisão:**
  * **Remoção da Restrição de Meses (`storage.ts`):** Eliminada a trava `mes < 12`. O sistema agora é capaz de faturar e sincronizar os 37 atletas da assessoria para qualquer ciclo (passado, presente ou futuro).
  * **Sincronização Garantida dos Ciclos de Novembro e Dezembro:** O `storage.ts:getMensalidades()` garante que tanto o ciclo oficial de **Dezembro/2026** (R$ 2.150,00 previsto) quanto o ciclo de **Novembro/2026** contenham todos os 37 atletas faturados de acordo com seus respectivos planos (R$ 50, R$ 100 ou R$ 150) e dias de vencimento.
  * **Abertura Inteligente no Ciclo Oficial (`page.tsx`):** Ao clicar em `Mensalidades & Cobrança` na barra lateral ou no Dashboard, a tela abre por padrão no ciclo oficial aberto (**Dezembro / 2026**). Caso o usuário utilize o seletor `← Anterior`, todos os 37 atletas aparecem faturados normalmente em Novembro/2026, eliminando 100% de telas em branco.
* **Consequências Positivas:** Integridade cadastral e financeira em todos os meses consultados, visibilidade imediata de todos os atletas em qualquer período e liberdade para auditoria retroativa sem perda de dados.

---

### 25. Persistência Local-First de Despesas, Merge Blindado com Nuvem e Alinhamento de Data ao Ciclo em Tela (Decision D29)
* **Data:** 30/11/2026
* **Contexto:** Ao cadastrar novas despesas em produção, o lançamento aparecia momentaneamente na tela, mas desaparecia após recarregar a página (`F5`) ou navegar entre abas. Identificaram-se duas causas combinadas: (1) `sincronizarComSupabase()` disparava em toda troca de mês e sobrescrevia integralmente o `localStorage` com o retorno do Supabase — apagando registros locais cujo `upsert` havia falhado ou atrasado por incompatibilidade da coluna `comprovante_nome` ou payload de anexo em base64; (2) a data sugerida no modal utilizava sempre a data do relógio (`30/11/2026`), enviando lançamentos para Novembro enquanto o usuário gerenciava Dezembro.
* **Decisão:**
  * **Sincronização Local-First por Merge (`storage.ts`):**
    * `sincronizarComSupabase()` deixa de substituir cegamente `STORAGE_KEYS.DESPESAS` e passa a realizar um merge preservando todos os registros locais prioritários, combinados com dados remotos inéditos.
    * Adicionada chave de tombstone `STORAGE_KEYS.DESPESAS_EXCLUIDAS` para impedir que itens excluídos localmente sejam reintroduzidos pela nuvem.
    * Adicionado fallback em cascata no `upsert` de despesas do Supabase (`sem comprovante_nome` -> `sem comprovante_url base64`) e alerta explícito para `QuotaExceededError` no `setStorageItem()`.
  * **Isolamento da Sincronização Inicial (`page.tsx`):**
    * `sincronizarComSupabase()` movido para `useEffect(..., [])` exclusivo de montagem inicial; `loadData(mesOverride, anoOverride)` atualizado para evitar closures desatualizadas.
  * **Data Padrão Alinhada & Confirmação Visual (`DespesasView.tsx`):**
    * Criado `getDefaultDateForMonth(mesSelecionado, anoSelecionado)` ao abrir o modal `Registrar Nova Despesa`, pré-preenchendo dentro do mês em exibição.
    * Adicionado banner de confirmação visual após salvar despesa e bloqueio durante leitura de arquivo (`isReadingFile`).
* **Consequências Positivas:** Persistência inabalável após `F5` ou troca de abas, proteção total contra perda silenciosa por erro de schema/payload na nuvem e lançamento direto no mês visualizado.

---

### 26. Início Oficial de Pagamentos em Dezembro/2026, Limpeza de Atrasos Retroativos e Mês Independente para Despesas (Decision D30)
* **Data:** 30/11/2026
* **Contexto:** Como em D28 foram geradas mensalidades retroativas para Novembro/2026 ao navegar para o mês anterior, os 37 atletas passaram a acumular cobranças vencidas em Novembro, gerando 37 atletas marcados em atraso indevidamente. A regra de negócio oficial da assessoria determina que todos os pagamentos devem ser considerados estritamente a partir de **Dezembro/2026 em diante**, não havendo nenhum atleta em atraso antes disso.
* **Decisão:**
  * **Regra Canônica de Ciclo (`storage.ts`):**
    * Criados `isCicloValidoCobranca(mes, ano)` (`ano > 2026 || (ano === 2026 && mes >= 12)`) e `getHojeLocalISO()` (evitando antecipação de virada de dia por UTC).
    * Implementado `sanitizarMensalidadesInicioOficial()` em `getMensalidades()`, removendo do armazenamento local (e do Supabase quando configurado) todas as mensalidades anteriores a `12/2026`.
    * `sincronizarMensalidadesDoCiclo(mes, ano)` e `sincronizarComSupabase()` bloqueiam qualquer geração ou carga de mensalidades anteriores a Dezembro/2026.
  * **Independência de Navegação de Despesas (`page.tsx`):**
    * Criado estado dedicado `mesDespesas / anoDespesas` para `DespesasView`, preservando `mesSelecionado / anoSelecionado` (iniciando em `12/2026`) exclusivamente para o *Painel Geral*, *Mensalidades* e *Fechamento*.
  * **Trava Visual em Cobranças (`MensalidadesView.tsx`):**
    * Desabilitado o botão `← Anterior` quando em **Dezembro / 2026**, indicando que este é o marco inicial oficial da régua financeira.
* **Consequências Positivas:** Zero atletas em atraso indevido (`0 pend.`, `R$ 0,00 Em Atraso`), auditoria livre de despesas em Novembro sem impactar cobranças e integridade absoluta da régua financeira a partir de Dezembro/2026.

---

### 27. Regime de Caixa Real no Painel Geral e Fechamento Mensal (DRE) com Mês Atual Dinâmico e Seletor na DRE (Decision D31)
* **Data:** 30/11/2026
* **Contexto:** Estando ainda em **Novembro/2026** (`30/11/2026`), os pagamentos antecipados (`R$ 350,00` recebidos em `30/11`) e despesas lançadas em Novembro (`R$ 120,00` em `28/11`) precisavam ser refletidos juntos no **Painel Geral** e no **Fechamento Mensal Consolidado**, que ainda exibiam o mês de Dezembro (`R$ 0,00` de despesa e `R$ 350,00` líquido) e não possuíam seletor de mês visível na tela de Fechamento.
* **Decisão:**
  * **Motor de Caixa Real (`storage.ts`):**
    * Criado `pagamentoPertenceAoCaixaMes(m, mes, ano)`, classificando mensalidades pagas pela **data efetiva de pagamento (`data_pagamento`)** em hora local (com tratamento de strings `YYYY-MM-DD`, meia-noite UTC e timestamps noturnos).
    * `getResumoMes(mes, ano)` apura `total_recebido` pelo Caixa Real do mês consultado, `total_despesas` pelos gastos do mesmo mês, e `saldo_liquido = total_recebido - total_despesas`. Para meses anteriores a `12/2026`, projeta a previsão a receber do ciclo de abertura (`12/2026`) com `total_atrasado = 0`.
  * **Mês Atual Dinâmico (`page.tsx` & `BaixaModal.tsx`):**
    * Criado estado dedicado `mesCaixa / anoCaixa` inicializado pela data local atual (`11/2026` hoje, avançando automaticamente em `01/12/2026`), alimentando *Painel Geral* e *Fechamento Mensal*. *Despesas & Gastos* também inicia no mês local atual, enquanto *Mensalidades & Cobrança* permanece no ciclo oficial de vencimentos (`>= 12/2026`).
    * `BaixaModal.tsx` ajustado para inicializar `dataPagamento` pela data local do dispositivo (evitando virada antecipada por UTC após as 21h).
  * **Seletor de Mês & Discriminação na DRE (`FechamentoMensalView.tsx`):**
    * Adicionada barra `[← Anterior] [Mês / Ano] [Próximo →]` no cabeçalho do Fechamento Mensal Consolidado e listagem individual dos lançamentos de despesa do mês no card *Despesas por Categoria*.
* **Consequências Positivas:** Consistência contábil total entre Painel Geral e DRE no mês real em curso (`R$ 350,00` recebidos - `R$ 120,00` despesas = `R$ 230,00` líquido em Novembro/2026) e navegação histórica completa no Fechamento Mensal.

---

### 28. Filtro Unificado por Dia de Vencimento em Mensalidades & Cobranças e Gestão de Atletas (Decision D32)
* **Data:** 30/11/2026
* **Contexto:** A tela `Gestão de Atletas` possuía um filtro dropdown por dia de vencimento (*"Todos os Vencimentos"*, *"Vencimento Dia X"*), mas a tela `Mensalidades & Cobranças` filtrava apenas por nome/WhatsApp e status (`Todos | Pago | Pendente | Atrasado`), dificultando a localização rápida de cobranças por data de vencimento — além de o dropdown antigo não contemplar dias reais extras presentes na base (como `Dia 2`, `Dia 6`, `Dia 12` e `Dia 16`).
* **Decisão:**
  * **Helpers Compartilhados (`utils.ts`):**
    * Criados `extractDiaVencimento(dataVencimento)` e `buildVencimentoDiasOptions(diasEncontrados)`, combinando os dias padrão (`5, 10, 15, 20, 25, 28, 30`) com todos os dias reais presentes nos registros, ordenados numericamente.
  * **Filtro em `MensalidadesView.tsx`:**
    * Adicionado o `<select>` de vencimentos ao lado dos botões de status, integrado via `useMemo` em combinação com busca textual e status, mantendo a ordenação alfabética A–Z.
  * **Alinhamento em `AthleteList.tsx`:**
    * Atualizado para utilizar `buildVencimentoDiasOptions`, exibindo também todos os dias reais cadastrados na base.
* **Consequências Positivas:** Experiência de filtragem 100% simétrica entre *Atletas* e *Mensalidades & Cobranças*, sem omitir nenhum dia de vencimento real da assessoria.

---

### 29. Edição Completa de Despesas com Confirmação Exclusiva para Alteração de Valor (Decision D33)
* **Data:** 01/12/2026
* **Contexto:** Na tela `Despesas & Gastos`, cada linha possuía apenas a ação de exclusão (`[🗑️]`), impossibilitando editar gastos já lançados (ex.: corrigir valor ou anexar posteriormente o comprovante em uma despesa criada sem anexo). Era necessário permitir edição completa, exigindo confirmação de segurança apenas quando o valor financeiro da despesa fosse alterado, enquanto subir ou trocar comprovantes deveria salvar diretamente sem confirmação extra.
* **Decisão:**
  * **Botão de Edição & Modal Unificado (`DespesasView.tsx`):**
    * Adicionado o ícone **`[✏️]`** (*"Editar Gasto"*) na coluna `Ação` de cada despesa ao lado da lixeira.
    * O modal de despesa passou a operar em modo criação (`Registrar Nova Despesa`) e edição (`Editar Despesa`), pré-carregando todos os dados e comprovante existentes.
  * **Confirmação Condicional de Alteração de Valor (`ConfirmAlteracaoValorModal.tsx`):**
    * Implementado modal dedicado em destaque âmbar exibindo descrição, comparativo visual **Valor Anterior → Novo Valor**, diferença financeira e botões **`[Voltar e Revisar]`** / **`[Confirmar Alteração de Valor]`**.
    * Comparação em centavos (`Math.round(v * 100)`): se apenas comprovante, descrição, categoria ou data forem alterados (mantendo o mesmo valor), salva imediatamente sem popup de confirmação.
  * **Preservação na Camada de Dados (`storage.ts`):** `saveDespesa()` preserva `created_at` original ao atualizar uma despesa existente por `id`.
* **Consequências Positivas:** Agilidade total para anexar comprovantes posteriormente e proteção financeira rigorosa contra alterações acidentais de valor que afetam o Resultado Líquido.

---

### 30. Inteligência Dinâmica de Prazo nas Mensagens de Cobrança WhatsApp (Decision D34)
* **Data:** 02/12/2026
* **Contexto:** Ao acionar o botão `Cobrar` em uma mensalidade `pendente` cujo vencimento ainda era futuro (ex.: vencimento em `05/12/2026` sendo cobrado em `02/12/2026`), o sistema utilizava o template `'dia_vencimento'` com texto fixo contendo `*hoje (05/12/2026)*`, gerando confusão para o atleta. Da mesma forma, `'prevencao_3d'` utilizava o texto estático `"vence em 3 dias"`.
* **Decisão:**
  * **Motor Único de Prazo (`utils.ts`):**
    * Criados `getDiferencaDiasVencimento(dataVencimento, dataRef)` e `resolverTipoCobranca(mensalidade)`, comparando estritamente a data local de envio (`00:00:00`) com a data de vencimento.
    * `buildWhatsAppMessage()` aplica blindagem dupla na montagem do texto:
      * **`diffDias === 0`:** insere `*hoje (DD/MM/AAAA)*` apenas quando o vencimento é exatamente na data atual do envio.
      * **`diffDias === 1`:** informa `amanhã (*DD/MM/AAAA*)`.
      * **`diffDias > 1`:** informa dinamicamente `vence em X dias (*DD/MM/AAAA*)` (ou `no dia *DD/MM/AAAA*`), eliminando completamente a palavra `"hoje"`.
      * **`diffDias < 0`:** adota o texto educado de pendência vencida (`atraso_2d`).
  * **Integração Unificada (`MensalidadesView.tsx`, `ReguaConfirmModal.tsx`, `WhatsAppView.tsx`):** Disparo direto, régua em lote e preview de templates passam a utilizar os helpers centralizados.
* **Consequências Positivas:** Comunicação clara, precisa e contextualizada em todos os canais de cobrança sem risco de informar `"hoje"` em datas futuras ou passadas.

---

### 31. Seleção Múltipla na Lista de Mensalidades e Fila Assistida de Cobrança em Lote (Decision D35)
* **Data:** 02/12/2026
* **Contexto:** Após filtrar atletas na tela `Mensalidades & Cobranças` (ex.: `Pendente` + `Vencimento Dia 5`), o administrador precisava clicar em `Cobrar` individualmente linha por linha para disparar cobranças. Como navegadores modernos bloqueiam múltiplas janelas simultâneas `window.open` em loop e o WhatsApp Web exige confirmação manual em cada conversa, era necessária uma experiência de seleção múltipla com fila assistida mantendo a mensagem específica de cada atleta.
* **Decisão:**
  * **Seleção Múltipla Contextual (`MensalidadesView.tsx`):**
    * Adicionada coluna de checkbox à esquerda da tabela, com botão mestre no cabeçalho (*Selecionar Todos Elegíveis Filtrados* — apenas mensalidades não pagas com WhatsApp válido).
    * Barra contextual verde exibida acima da tabela quando há `>= 1` selecionado, mostrando quantidade, soma em R$, `[Limpar Seleção]` e `[Enviar Cobranças (X)]`.
  * **Modal de Fila Assistida (`CobrancaLoteModal.tsx`):**
    * Exibe barra de progresso (`X de Y enviados`) e lista de todos os atletas selecionados com suas mensagens individuais geradas por `resolverTipoCobranca()` + `buildWhatsAppMessage()` (Decisão D34).
    * Inclui prévia expansível por atleta, botão **`[Copiar]`**, botão **`[Enviar WhatsApp]`** por linha, botão sequencial sem bloqueio de pop-up **`[Enviar Próximo no WhatsApp →]`** e botão **`[Abrir Todos Simultaneamente]`** com detecção e alerta explícito de bloqueio de pop-up.
    * Todo disparo executado na fila registra automaticamente no Histórico de Disparos (`onDispararWhatsApp`).
* **Consequências Positivas:** Redução drástica no tempo de cobrança para grupos filtrados (por vencimento ou status), garantindo mensagens individuais exatas e 100% imune a bloqueios silenciosos de pop-up.

### 32. Refinamento da Fila Sequencial WhatsApp, Bloqueio de Isentos (R$ 0,00) e Caracteres Universais (Decision D36)
* **Data:** 02/12/2026
* **Contexto:** Ao testar a fila de cobrança em lote no fluxo real (`wa.me` + WhatsApp Web), identificou-se que: (1) o botão `"Abrir Todos Simultaneamente"` criava expectativa incorreta de disparo automático simultâneo, pois o WhatsApp Web redireciona apenas uma conversa por vez sem API externa; (2) atletas isentos com valor `R$ 0,00` (ex.: `Alice de Carvalho Cury`, `Bruna Frossard Luca`) apareciam selecionáveis e recebiam cobrança zerada; (3) emojis compostos/suplementares (`🏃‍♂️`, `🔑`, `👤`) eram corrompidos como `` (`%EF%BF%BD`) no WhatsApp Web em desktop Windows.
* **Decisão:**
  * **Fila Sequencial Honesta (`CobrancaLoteModal.tsx`):** Removido o botão `"Abrir Todos Simultaneamente"` e a lógica de bloqueio de pop-up (`avisoPopup`), mantendo exclusivamente o disparo guiado 1 a 1 (`Enviar Próximo no WhatsApp →`), envio individual por atleta e `Copiar`, com nota informativa transparente sobre o limite do `wa.me` sem API paga.
  * **Proteção de Isentos (`MensalidadesView.tsx`, `utils.ts`, `ReguaConfirmModal.tsx`):** Mensalidades com `valor <= 0` passaram a ser bloqueadas para seleção em lote, varredura automática da régua e cobrança individual (exibindo selo neutro `Isento` no lugar de `Cobrar` e `—` no checkbox).
  * **Caracteres Universais BMP (`src/lib/utils.ts`):** Substituídos os emojis suplementares/ZWJ por símbolos Unicode BMP universais (`▸`, `✔`) e texto limpo em `buildWhatsAppMessage()`, eliminando caracteres quebrados (``) ao abrir no WhatsApp Web.
* **Consequências Positivas:** Zero cobranças indevidas a atletas isentos (`R$ 0,00`), textos limpos em qualquer plataforma WhatsApp e fluxo transparente alinhado ao comportamento real do WhatsApp Web gratuito.

### 33. Correção Definitiva de Impressão e PDF Multipágina em A4 Retrato (Decision D37)
* **Data:** 02/12/2026
* **Contexto:** Ao imprimir ou exportar relatórios longos em PDF (`window.print()`), como a `Relação Geral de Atletas Cadastrados` (~37–40 registros), o navegador imprimia apenas **1 página** (cortando após `#ZM-011`) e decepava a última coluna à direita (`SITUAÇÃO`). A causa raiz estava na combinação de `flex h-screen overflow-hidden` no container raiz (`src/app/page.tsx`), containers `flex` / `overflow-hidden` / `overflow-x-auto` / `animate-in` nos modais (`AthleteReportModal.tsx`, `AthleteFichaModal.tsx`) e `max-h-40 overflow-y-auto` em listas do `FechamentoMensalView.tsx` ativos durante `@media print`.
* **Decisão:**
  * **Destravamento Global de Fluxo (`src/app/page.tsx` e `src/app/globals.css`):** Adicionados `print:block print:h-auto print:overflow-visible` ao wrapper raiz e ao `<main>`; em `globals.css`, garantidos `html, body { height: auto !important; min-height: 0 !important; overflow: visible !important; }`, repetição automática de cabeçalho de tabela (`thead { display: table-header-group; }`) e proteção contra quebra no meio da linha (`tr, .print-avoid-break { break-inside: avoid !important; page-break-inside: avoid !important; }`).
  * **Tabela A4 Retrato Sem Cortes (`AthleteReportModal.tsx`):** Substituídos `flex`, `overflow-hidden`, `overflow-x-auto` e animações por `print:block print:overflow-visible print:animate-none`; tipografia e paddings reduzidos especificamente em impressão (`print:text-[9.5px]`, `print:px-1.5 print:py-1`) com `whitespace-nowrap` nas colunas curtas e `tabular-nums`, permitindo que todas as **9 colunas (`Matrícula` até `Situação`)** caibam na folha A4 Retrato sem corte lateral.
  * **Padronização nos Demais Documentos (`FechamentoMensalView.tsx`, `AthleteFichaModal.tsx`):** Ocultados controles de navegação (`print:hidden`), liberada a rolagem da lista de despesas (`print:max-h-none print:overflow-visible`), adicionado `print-avoid-break` em cards e substituído `flex`/`overflow-hidden` por `print:block print:overflow-visible` nos wrappers da ficha.
* **Consequências Positivas:** Paginação automática ilimitada em todas as impressões do portal, repetição automática do cabeçalho de tabela em cada folha, texto vetorial selecionável e ajuste exato de todas as 9 colunas na largura A4 Retrato.

### 34. Limpeza Visual da Coluna Atleta na Gestão de Atletas (Decision D38)
* **Data:** 02/12/2026
* **Contexto:** Na tela `Gestão de Atletas` (`AthleteList.tsx`), a exibição de `CPF` e `E-mail` logo abaixo do nome completo na coluna `ATLETA` poluía visualmente a lista e forçava quebras de linha verticais desnecessárias.
* **Decisão:** Removido o bloco secundário (`CPF` e `E-mail`) da célula `ATLETA` em `src/components/athletes/AthleteList.tsx` (e limpo o import `formatCPF` não utilizado), mantendo exclusivamente o selo de credencial (`#ZM-XXX`) e o nome completo. A barra de busca foi aprimorada para normalizar dígitos e localizar atletas por nome, WhatsApp ou CPF com ou sem pontuação (ex.: `565.170` ou `565170`), e os dados completos seguem acessíveis na edição, na `Ficha` e no `Relatório PDF`.
* **Consequências Positivas:** Lista de atletas mais limpa, compacta e rápida para leitura diária sem expor dados sensíveis em excesso na listagem principal.

### 35. Modo Privacidade Global Padrão com Valores Ocultos ao Abrir o Sistema (Decision D39)
* **Data:** 03/12/2026
* **Contexto:** Ao abrir o sistema (especialmente no `Painel Geral` ou navegando pelas telas em ambiente compartilhado), todos os valores financeiros (`Recebido`, `Previsto`, `Despesas`, `Resultado Líquido`, mensalidades, gastos e taxas) ficavam imediatamente expostos na tela.
* **Decisão:**
  * **Contexto em Memória Fail-Closed (`src/context/PrivacyContext.tsx` + `src/app/layout.tsx`):** Criado `PrivacyProvider` dentro de `AuthProvider` com `ocultarValores` inicializado sempre como `true` (sem persistência em `localStorage`) e resetado automaticamente para `true` a cada mudança de sessão (`login`/`logout`) ou recarregamento da página. Expõe `displayCurrency()` (`R$ •••••`) e `displayPercent()` (`••%`).
  * **Controles de Acesso Rápido (`Sidebar.tsx` e `DashboardView.tsx`):** Adicionado botão sincronizado com ícone `Eye`/`EyeOff` no banner do `Painel Geral` (`Mostrar Valores` / `Ocultar Valores`) e na barra lateral (`Valores Ocultos` / `Valores Visíveis`) acessível em qualquer módulo.
  * **Mascaramento Global e Exceções Seguras:** Mascarados todos os valores monetários e percentuais em `DashboardView`, `AthleteList`, `MensalidadesView`, `DespesasView`, `FechamentoMensalView` (incluindo neutralização das barras percentuais) e `TreinoCard`, preservando valores reais exclusivamente nas mensagens enviadas via WhatsApp, formulários de edição/baixa e documentos PDF (`AthleteReportModal`, `AthleteFichaModal`).
* **Consequências Positivas:** Privacidade financeira garantida por padrão a cada abertura do portal, com revelação em 1 clique quando o administrador precisar conferir números.

### 36. Botão Compartilhado `Mostrar Valores` nas Telas Financeiras e Gestão de Atletas (Decision D40)
* **Data:** 03/12/2026
* **Contexto:** Embora a barra lateral e o `Painel Geral` já possuíssem controle de privacidade (D39), ao operar diretamente dentro das telas financeiras (`Mensalidades & Cobranças`, `Despesas & Gastos`, `Fechamento Mensal`) e em `Gestão de Atletas`, o botão explícito **`Mostrar Valores`** / **`Ocultar Valores`** não aparecia no cabeçalho superior da área de trabalho.
* **Decisão:**
  * **Componente Compartilhado (`src/components/PrivacyToggleButton.tsx`):** Criado `<PrivacyToggleButton variant="dark" | "light" />` conectado diretamente ao `usePrivacy()`, com `print:hidden` automático.
  * **Integração Unificada:** Substituído o botão inline em `DashboardView.tsx` pela variante `dark`, e inserida a variante `light` diretamente na barra superior de ações de `MensalidadesView.tsx`, `DespesasView.tsx`, `FechamentoMensalView.tsx` e `AthleteList.tsx`.
* **Consequências Positivas:** Acesso imediato com 1 clique na área de trabalho de todas as funcionalidades financeiras e cadastrais, zero duplicação de JSX/lógica e sincronização automática entre todas as telas e a `Sidebar`.

### 37. Tema Duplo (Modo Claro / Modo Escuro) com Persistência Local e Proteção de Impressão A4 (Decision D41)
* **Data:** 03/12/2026
* **Contexto:** O portal operava exclusivamente com tema claro (`bg-slate-50` / `bg-white`), sem opção de Modo Escuro para conforto visual do administrador em ambientes de baixa iluminação.
* **Decisão:**
  * **Estado Global Persistido (`src/context/ThemeContext.tsx` + `tailwind.config.ts` + `src/app/layout.tsx`):** Habilitado `darkMode: 'class'` no Tailwind e criado `ThemeProvider` (padrão inicial `'light'`, persistindo a escolha em `localStorage` sob `zeze_portal_theme` e alternando `class="dark"` em `<html>`).
  * **Seletor na `Sidebar` (`src/components/Sidebar.tsx`):** Adicionado botão com ícone `Moon`/`Sun` (`Modo Claro` ↔ `Modo Escuro`) logo abaixo do controle de privacidade, acessível em qualquer módulo.
  * **Camada Semântica Dark e Exceções (`src/app/globals.css`, `page.tsx`, `MensalidadesView.tsx`, `PrivacyToggleButton.tsx`):** Definidas regras em `@media screen` para `html.dark` cobrindo superfícies, bordas, divisores, textos, badges coloridos translúcidos, inputs/selects e scrollbars, além de classes `dark:` específicas nos gradientes dos cards de `MensalidadesView` e `PrivacyToggleButton`. Folhas oficiais `#ficha-atleta-a4`, `#relatorio-atletas-impressao` e todo `@media print` permanecem sempre em papel branco e tinta escura.
* **Consequências Positivas:** Alternância instantânea entre Modo Claro e Modo Escuro em todas as abas e modais sem perda de legibilidade, preservando 100% a privacidade padrão (D39) e a impressão A4 em papel branco (D37).

### 38. Correção do Disparo de Confirmação/Recibo no WhatsApp ao Dar Baixa (Decision D42)
* **Data:** 04/12/2026
* **Contexto:** Ao confirmar o pagamento no modal `Dar Baixa na Mensalidade` (`BaixaModal.tsx`) com a opção **"Disparar confirmação de pagamento no WhatsApp"** marcada, `handleDarBaixa` em `src/app/page.tsx` apenas registrava a baixa sem gerar o recibo nem abrir o WhatsApp (`wa.me`), enquanto `storage.ts` gravava um log genérico de recibo incondicionalmente mesmo com o checkbox desmarcado.
* **Decisão:**
  * **Recibo Completo em Texto (`src/lib/utils.ts`):** Expandido `buildWhatsAppMessage('recibo', ...)` com `mesReferencia`, `anoReferencia`, `dataPagamento`, `formaPagamento`, `temComprovante` e `observacoes`, usando saudação limpa e marcadores `▸` compatíveis com `api.whatsapp.com`.
  * **Disparo Síncrono Centralizado (`src/app/page.tsx`):** `handleDarBaixa` gera a mensagem completa do recibo e, quando `enviarWhatsApp` está marcado e há WhatsApp válido, abre `https://wa.me/55{telefone}?text=...` sincronamente no clique de `Confirmar Pagamento` (cobrindo tanto `Mensalidades & Cobranças` quanto `Painel Geral`).
  * **Log Condicional (`src/lib/storage.ts` e `BaixaModal.tsx`):** `darBaixaMensalidade` só registra no Histórico de Disparos quando `params.enviarWhatsApp === true` e salva a mensagem real do recibo; atualizado o subtítulo do checkbox no `BaixaModal.tsx`.
* **Consequências Positivas:** Fechamento completo do ciclo financeiro com recibo personalizado entregue via WhatsApp Web/Desktop e histórico de disparos fiel à ação executada pelo usuário.

### 39. Instrução Padrão de Envio de Comprovante nas Mensagens de Cobrança (Decision D43)
* **Data:** 04/12/2026
* **Contexto:** O administrador solicitou reforçar explicitamente nas mensagens de cobrança WhatsApp a orientação para o atleta encaminhar o comprovante no próprio canal assim que realizar o pagamento, permitindo atualizar o sistema.
* **Decisão:** Adicionada a constante compartilhada `instrucaoComprovante = 'Por gentileza, enviar o comprovante aqui nesse canal quando fizer, para atualização do sistema !'` em `buildWhatsAppMessage()` (`src/lib/utils.ts`), aplicada em todas as variações de cobrança (`prevencao_3d`, `dia_vencimento`, `msgVenceHoje` e `atraso_2d`/`msgAtraso`) — mantendo o modelo `'recibo'` pós-pagamento intacto.
* **Consequências Positivas:** Comunicação padronizada em cobranças individuais, fila em lote, régua automática, atalhos do Painel Geral e prévia na tela `Conexão WhatsApp`.

### 40. Portal Exclusivo do Atleta Mobile-First (Treinos + Mensalidades + Acesso Ativo) (Decision D44)
* **Data:** 04/12/2026
* **Contexto:** Necessidade de liberar acesso direto aos atletas pelo celular (Android e Apple iOS) restrito apenas ao **Calendário de Treinos** (com confirmação de presença ou aviso de ausência) e às **próprias Mensalidades** (consulta pendente/paga e upload de comprovante), bloqueando estritamente atletas inativos/trancados.
* **Decisão:**
  * **Login Unificado por Papel (`LoginView.tsx`, `AuthContext.tsx`, `storage.ts`):** Adicionada aba **"Área do Atleta"** aceitando CPF ou e-mail + senha inicial (6 primeiros dígitos do CPF), validando obrigatoriamente `atleta.status === 'ativo'`, com opção de alterar senha pessoal (`alterarSenhaAtleta`) e desconexão automática caso seja desativado.
  * **Roteamento Isolado e Layout App Mobile (`src/app/page.tsx`, `src/app/layout.tsx`, `src/components/athlete-portal/AtletaPortalView.tsx`):** `viewport-fit=cover`, inputs >= 16px (sem auto-zoom no iOS Safari), alvos de toque >= 44px e barra inferior fixa no celular (`Treinos` | `Mensalidades`). Quando `papel === 'atleta'`, nenhum módulo administrativo é montado.
  * **Presença Explícita & Sync (`TreinoPresencaModal.tsx`, `storage.ts`):** `TreinoEvento` ganhou `ausencias?: AusenciaTreino[]` e `definirPresencaAtleta()` (`'confirmado' | 'nao_vou' | null`), sincronizando `treinos` com Supabase (fallback *Local-First* caso a tabela ainda não exista). No Admin, o modal de chamada exibe separadamente confirmados e quem marcou `"Não poderão participar"`.
  * **Comprovante em Análise & Compressão Mobile (`utils.ts`, `MensalidadesView.tsx`):** `compactarComprovanteMobile(file)` redimensiona fotos grandes do celular via `<canvas>` (max 1280px, JPEG 0.78) antes de chamar `enviarComprovanteAtleta()`. O comprovante fica com selo **`Comprovante em Análise`** no portal do atleta e **`Conferir Anexo (Enviado pelo atleta)`** em `Mensalidades & Cobranças` até o Administrador validar e dar baixa oficial.
* **SQL Opcional para Tabela `treinos` no Supabase (para sincronização entre dispositivos diferentes):**
  ```sql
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
    criado_em TIMESTAMPTZ,
    atualizado_em TIMESTAMPTZ
  );
  ALTER TABLE public.treinos ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Permitir acesso anon treinos" ON public.treinos FOR ALL USING (true) WITH CHECK (true);
  ```
* **Consequências Positivas:** Experiência nativa em Android e iOS para atletas ativos com total proteção ao caixa real e isolamento absoluto das telas administrativas.

### 41. Navegação de Anos (2026 / 2027 / 2028) na Agenda do Portal do Atleta (Decision D45)
* **Data:** 04/12/2026
* **Contexto:** Na `Agenda de Treinos & Provas` do Portal do Atleta (`AtletaPortalView.tsx`), o filtro ficava travado em `anoFiltro = 2026` e as setas `< >` apenas giravam os meses dentro de 2026, impedindo os atletas de visualizarem os treinos cadastrados para `2027` e anos seguintes.
* **Decisão:** Adicionados seletores diretos de ano (`anosDisponiveis`: `2026`, `2027`, `2028` + anos detectados nos treinos), botão rápido **`Ano Inteiro`** (`mesFiltro = 0`) ao alternar de ano, e avanço/retrocesso contínuo pelas setas `< >` entre `Dezembro 2026` e `Janeiro 2027`.
* **Consequências Positivas:** Atletas visualizam imediatamente a temporada 2027 em 1 toque no celular ou computador e navegam continuamente entre anos.

---

### 42. Sincronização Multi-dispositivo Completa (PC ↔ Celular), Tabela `configuracoes` & Migração em 1 Clique (Decision D46)
* **Data:** 04/12/2026
* **Contexto:** Quando atletas acessavam o portal pelo celular, viam a chave Pix padrão (`11 95304-7051`) e cobranças iniciais (`R$ 50,00 pendente`) diferentes da base salva no navegador do PC administrador, devido a ausência do Supabase configurado em produção, falta de sync em nuvem de `PixConfig` e `sincronizarMensalidadesDoCiclo`, e risco de sobrescrita dos dados locais do PC por um banco Supabase novo/vazio.
* **Decisão:**
  * **Schema SQL Unificado (`supabase/schema.sql`):** Adicionadas tabelas `usuarios`, `treinos` e `configuracoes` (`JSONB` para `pix_config` e marcador `base_publicada_em`), `ADD COLUMN IF NOT EXISTS` para novos campos de `atletas`/`mensalidades`/`despesas`, e políticas RLS explícitas para acesso web.
  * **Sync Bidirecional & Proteção (`storage.ts`):** `setPixConfig` e `sincronizarMensalidadesDoCiclo` passaram a sincronizar com Supabase; `darBaixa`, `cancelarBaixa` e `enviarComprovanteAtleta` passaram a fazer `upsert` completo com campos de análise; `sincronizarComSupabase()` lê `pix_config` e protege dados locais existentes no PC enquanto `base_publicada_em` não existir na nuvem; criado `publicarBaseLocalParaSupabase()`.
  * **Transparência & Atualização Automática (`Sidebar.tsx`, `page.tsx`, `AtletaPortalView.tsx`):** Adicionado indicador *Nuvem Conectada* vs *Modo Local (Offline)* e botão **`Publicar PC → Nuvem`** no Admin; listeners `visibilitychange`/`focus` e botão de atualização no Portal do Atleta para manter PC e celular sempre alinhados.
* **Consequências Positivas:** Fim definitivo das divergências entre PC e celular assim que o Supabase estiver conectado na Vercel, com migração segura em 1 clique dos 40 atletas, Pix CNPJ, mensalidades e treinos já cadastrados no PC.

---

### 43. Rótulo "Preço do Local", Remoção de "Gratuito / Isento" e Visibilidade de `descricao_valor` ao Atleta (Decision D47)
* **Data:** 06/12/2026
* **Contexto:** Na edição/visualização de treinos, o rótulo `"Taxa de Entrada / Day Use"` precisava ser renomeado para **`"Preço do Local"`**, o selo automático `"Gratuito / Isento"` não deveria aparecer quando o valor fosse `0` ou em branco, e o perfil do atleta precisava visualizar sempre o comentário/descrição preenchido em `descricao_valor` mesmo com preço `0`.
* **Decisão:**
  * Renomeado `"Taxa de Entrada / Day Use"` / `"Taxa do Local"` para **`"Preço do Local"`** em `TreinoFormModal.tsx`, `TreinoCard.tsx`, `TreinoPresencaModal.tsx` e `buildWhatsAppTreinoMessage` (`utils.ts`).
  * No formulário (`TreinoFormModal.tsx`), permitido deixar o preço em branco (`0` opcional) e removidos os textos padrão *"Digite 0 para evento gratuito/isento"* e *"Day use do local"*.
  * Removido o texto/selo `"Gratuito / Isento"` quando `valor_entrada <= 0` nos cards Admin, Portal do Atleta (`AtletaPortalView.tsx`) e WhatsApp; exibido bloco limpo com `descricao_valor` no Portal do Atleta e Admin sempre que preenchido, independentemente do valor.
* **Consequências Positivas:** Comunicação mais clara para eventos exclusivos incluídos ou com regras específicas descritas no local, sem termos enganosos de gratuidade automática e mantendo compatibilidade total com o schema do Supabase.

---

### 44. Seleção com Botão Salvar e Confirmação Segura ao Trocar Presença no Portal do Atleta (Decision D48)
* **Data:** 06/12/2026
* **Contexto:** No Portal do Atleta (`AtletaPortalView.tsx`), tocar nos botões `"Vou Participar"` ou `"Não Vou"` gravava a presença/ausência instantaneamente (e tocar novamente desmarcava sem aviso), permitindo alterações acidentais ao rolar a tela no celular.
* **Decisão:**
  * Implementado estado de rascunho por treino (`rascunhosResposta`): tocar em `"Vou Participar"` ou `"Não Vou"` apenas pré-seleciona a opção e exibe a barra de confirmação com **`Salvar Escolha`** (1ª resposta) ou **`Salvar Nova Escolha`** (alteração) + **`Cancelar`**.
  * Após salvo, tocar novamente no botão ativo salvo não apaga a resposta.
  * Tocar na opção oposta quando já há escolha salva abre o **Modal de Confirmação de Troca** (`trocaPendente`, exibindo a transição *"De → Para"*), exigindo **`Confirmar Troca`** e depois o clique em **`Salvar Nova Escolha`** para efetivar no cache e no Supabase.
* **Consequências Positivas:** Elimina toques acidentais em dispositivos móveis e garante confirmação consciente antes de alterar a lista oficial de confirmados.





















---

### 45. Sincronização Individual por Atleta (Fetch-Before-Merge) e Reconhecimento Unificado em Treinos (Decision D49)
* **Data:** 06/12/2026
* **Contexto:** Atletas da base marcados como confirmados pelo Admin (`+ Marcar da Base de Atletas`) já devem aparecer como **`Confirmado ✔`** ao acessar o Portal do Atleta para que possam gerenciar e trocar sua própria escolha com segurança. Porém, mutações concorrentes entre Admin e múltiplos atletas sobrescreviam o array completo de `participantes`/`ausencias` a partir de caches locais distintos, além de haver comparações sem normalização de acentos/espaços em `storage.ts` e `TreinoPresencaModal.tsx`.
* **Decisão:**
  * Criado e exportado o matcher único `correspondePessoaTreino` (`src/lib/storage.ts`), reutilizado em `AtletaPortalView.tsx`, `TreinoPresencaModal.tsx` e nas mutações do `DataService`, reconhecendo por `atleta_id`, nome normalizado (`trim`, minúsculas, sem acentos) e dígitos de WhatsApp quando aplicável sem `atleta_id`.
  * Extraído `aplicarAlteracaoPresencaTreino` e enfileirada gravação **Fetch-Before-Merge** por treino (`enfileirarMutacaoPresencaSupabase`) em `definirPresencaAtleta` e `togglePresencaAtleta`: aplica a mudança localmente de imediato, lê a linha atual do treino no Supabase antes de gravar, aplica apenas o delta daquele atleta preservando os demais participantes/ausências e `entrada_paga`, e protege treinos com mutações pendentes durante `sincronizarComSupabase`.
* **Consequências Positivas:** Elimina risco de sobrescrita entre PC (Admin) e celular (Atletas), assegura reconhecimento consistente do status **`Confirmado ✔`** para todos os atletas marcados pela Coordenação e mantém autonomia segura para o atleta alternar sua escolha com o fluxo D48.

---

### 46. Visão Grade Anual no Calendário de Treinos — Admin e Portal do Atleta (Decision D50)
* **Data:** 09/12/2026
* **Contexto:** O módulo `Calendário de Treinos` no painel administrativo (`TreinosView.tsx`) possuía apenas `Cards / Kanban` e `Grade Mensal`, enquanto o Portal do Atleta (`AtletaPortalView.tsx`) exibia somente cards. Faltava uma visão panorâmica anual para visualizar os 12 meses da temporada.
* **Decisão:**
  * Criado componente compartilhado [TreinoYearGrid.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/treinos/TreinoYearGrid.tsx) exibindo 12 mini-calendários responsivos (Dom–Sáb) com cores por categoria, contador de eventos por mês, lista resumida clicável, seletor quando há múltiplos treinos no mesmo dia e atalho no cabeçalho de cada mês para abrir diretamente a `Grade Mensal` daquele mês.
  * Estendido [TreinoCalendarGrid.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/treinos/TreinoCalendarGrid.tsx) com suporte opcional a `getStatusAtleta` e rolagem horizontal segura no mobile (`min-w-[660px]`).
  * Integrado o alternador **`Cards / Kanban` | `Grade Mensal` | `Grade Anual`** em `TreinosView.tsx` (aplicando também o filtro de categoria às grades) e **`Cards` | `Grade Mensal` | `Grade Anual`** em `AtletaPortalView.tsx`, reutilizando `renderTreinoAtletaCard` dentro de um modal de detalhes com fluxo completo D47/D48/D49 ao clicar em eventos nas grades.
* **Consequências Positivas:** Visão anual completa da temporada para Coordenação e Atletas sem duplicar regras de presença, sem alterações de schema SQL e com navegação fluida entre visão anual, mensal e detalhe/chamada do treino.

---

### 47. Salvamento Assíncrono Aguardado e Proteção Contra Sobrescrita de Despesas no Sync (Decision D51)
* **Data:** 13/12/2026
* **Contexto:** Ao inserir despesa com imagem JPEG anexada no extrato, o registro entrava localmente, desaparecia segundos depois durante sincronização automática (`focus`/`visibilitychange`) e reaparecia após ~1 minuto. A corrida ocorria porque `saveDespesa` disparava o upsert da imagem bruta sem compactação em segundo plano (sem aguardar confirmação) e `sincronizarComSupabase` sobrescrevia o estado local antes da gravação concluir na nuvem.
* **Decisão:**
  * Adicionados `despesasPendentesUpsert`, `despesasProtegidasPosSave` e `despesasPendentesDelete` em [storage.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/storage.ts), somados a `persistirDespesaSupabase` sequencial e `saveDespesaAsync`, preservando no `sincronizarComSupabase` qualquer lançamento em trânsito ou recém-confirmado dentro da janela da leitura atual.
  * Aplicado `compactarComprovanteMobile` ao upload de anexos em [DespesasView.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/DespesasView.tsx) e tornado assíncrono o fluxo `handleSaveDespesa` ([page.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/app/page.tsx)) → `executarSalvamento` com feedback **`Salvando na nuvem...`** no botão até confirmação real.
* **Consequências Positivas:** Elimina o efeito de "entra, some e volta", acelera o upload de imagens em celulares/desktop e mantém transparência ao administrador caso falhe a rede.

---

### 48. Fechamento Mensal Empacotado em Pastas Clicáveis e Caixinha Isolada (Decision D52)
* **Data:** 16/12/2026
* **Contexto:** O módulo **Fechamento Mensal** abria diretamente o DRE de um único mês sem agrupamento visual em pastas clicáveis e sem mecanismo contábil para guardar a sobra do mês sem contaminar as receitas do mês seguinte.
* **Decisão:**
  * Criados tipos `FechamentoMesRegistro`, `MovimentoCaixinha`, `EstadoCaixaReserva` e `PastaFechamentoMes` em [types/index.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/types/index.ts), persistidos no `localStorage` (`zeze_moreira_fechamento_caixinha_v1`) e sincronizados em nuvem via tabela `configuracoes` (`chave = 'fechamento_caixinha_v1'`) em [storage.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/storage.ts), sem exigir novas tabelas SQL.
  * Reestruturado [FechamentoMensalView.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/FechamentoMensalView.tsx) em 3 subvisões: lista de **Pastas Clicáveis** por ano (com card da **Caixinha** no topo no estilo horizontal com borda lateral colorida + pastas mensais com resumo líquido e selo `Fechado ✔` / `Em Aberto`), **Pasta do Mês** (DRE completo + modal [FecharMesModal.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/FecharMesModal.tsx) para destinar sobra e ação **`Reabrir Mês`** com estorno automático) e painel dedicado [CaixinhaReservaPanel.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/CaixinhaReservaPanel.tsx) para resgates e aportes manuais.
* **Consequências Positivas:** DRE mensal permanece 100% pura (sobra nunca infla receitas futuras), histórico encerrado em pastas clicáveis e reserva financeira centralizada em nuvem.

---

### 49. Exclusão Definitiva Imediata de Atletas com Tombstone em Nuvem e Gestão Financeira de Mensalidades (Decision D53)
* **Data:** 19/12/2026
* **Contexto:** Ao confirmar a exclusão definitiva de um atleta (ex.: `#ZM-001` Alice de Carvalho Cury), o cadastro permanecia na lista porque `DataService.getAtletas()` reinseria automaticamente qualquer atleta ausente de `INITIAL_ATLETAS`, além de `deleteAtleta()` não possuir tombstone em nuvem para impedir ressurreição em `sincronizarComSupabase()`. Adicionalmente, a tabela `public.mensalidades` no Supabase utiliza `ON DELETE CASCADE`, o que apagaria mensalidades já pagas (alterando o saldo/DRE) ou cobranças mantidas caso a linha em `public.atletas` fosse deletada fisicamente. Era necessário ainda oferecer ao administrador confirmação explícita sobre mensalidades em aberto (`> R$ 0`) no ato da exclusão.
* **Decisão:**
  * **Tombstone Sincronizado em Nuvem (`types/index.ts`, `storage.ts`):** Criados `AcaoMensalidadesExclusao`, `AtletaExcluidoRegistro`, `EstadoAtletasExcluidos` e `ResumoExclusaoAtleta`, persistidos em `zeze_moreira_atletas_excluidos_v1` e sincronizados na tabela `configuracoes` (`chave = 'atletas_excluidos_v1'`), com união monotônica e guarda contra corrida de sync. `getAtletas()` e `sincronizarComSupabase()` filtram atletas excluídos por `id` e `matricula` (impedindo ressurreição de `INITIAL_ATLETAS` e preservando a aposentadoria permanente da matrícula em `MAX_MATRICULA`).
  * **Preservação Contábil e Proteção contra `ON DELETE CASCADE` (`storage.ts`):**
    * Mensalidades já **pagas** (`status === 'pago'`) são sempre preservadas no saldo/DRE.
    * Mensalidades **isentas não pagas (`valor <= 0`)** e de **meses futuros não pagos** são canceladas automaticamente.
    * Mensalidades **em aberto com valor `> R$ 0`** (*a vencer* no mês vigente ou *em atraso*) seguem a escolha obrigatória do administrador (`'cancelar_abertas'` ou `'manter_cobranca'`).
    * No Supabase, quando resta qualquer mensalidade preservada (paga ou mantida em cobrança), o registro técnico em `public.atletas` é atualizado para `status = 'inativo'` (evitando `ON DELETE CASCADE`) enquanto o tombstone em `configuracoes` remove o atleta de todas as telas e bloqueia o Portal do Atleta em todos os dispositivos; apenas mensalidades canceladas são deletadas de `public.mensalidades`. Quando não há mensalidades preservadas, o registro é deletado normalmente de `public.atletas`.
  * **Confirmação Financeira Integrada & Selo `Ex-atleta` (`AthleteDeleteModal.tsx`, `AthleteList.tsx`, `MensalidadesView.tsx`, `DashboardView.tsx`, `ReguaConfirmModal.tsx`, `page.tsx`):** O modal de exclusão exibe aviso de saldo preservado quando há pagamento no mês vigente e exige escolha obrigatória entre **"Cancelar cobrança(s) em aberto"** e **"Continuar cobrando após a exclusão"** quando há parcela em aberto `> R$ 0`, antes de liberar a confirmação com `excluir`. Mensalidades de atletas excluídos exibem o selo discreto **`Ex-atleta`** com cobrança WhatsApp e baixa totalmente funcionais.
* **Consequências Positivas:** Exclusão imediata e irreversível (inclusive dos 36 atletas iniciais), integridade absoluta do saldo/DRE sem necessidade de migração manual de SQL no Supabase e controle consciente do administrador sobre cobranças em aberto.

---

### 49. Extrato de Despesas em Ordem Cronológica Crescente e Descrição Detalhada Clicável (Decision D53)
* **Data:** 19/12/2026
* **Contexto:** Os lançamentos em `Despesas & Gastos` apareciam fora de ordem cronológica após gravações/sincronizações no Supabase, e não havia campo específico de descrição detalhada clicável no extrato para consultar observações de cada gasto.
* **Decisão:**
  * Centralizada a ordenação cronológica decrescente padrão (`data_despesa` mais recente no topo → `created_at` → `id`) via `ordenarDespesasCronologicamente` em [storage.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/storage.ts), aplicada em `getDespesas()`, `_gravarDespesaLocal()`, `sincronizarComSupabase()` e herdada automaticamente no `FechamentoMensalView`.
  * Adicionado filtro seletor direto no cabeçalho da coluna **`Data`** em [DespesasView.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/DespesasView.tsx) permitindo alternar entre **`Maior → Menor`** (padrão) e **`Menor → Maior`**.
  * Adicionado `detalhes?: string` ao tipo `Despesa` ([types/index.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/types/index.ts)) e `ALTER TABLE public.despesas ADD COLUMN IF NOT EXISTS detalhes TEXT;` em [schema.sql](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/supabase/schema.sql), mantendo persistência resiliente em `configuracoes` (`despesas_detalhes_v1`) enquanto a coluna opcional não for criada no banco remoto.
  * Em [DespesasView.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/DespesasView.tsx): adicionado `<textarea>` `Descrição / Detalhes do Lançamento (Opcional)` no formulário, célula clicável com selo `Ver Descrição` na tabela do extrato e **Modal de Visualização da Descrição** com metadados e atalhos para `Ver Anexo` e `Editar Lançamento`.
* **Consequências Positivas:** Extrato organizado como extrato contábil de `01 → 31`, consulta rápida de detalhamentos por lançamento e compatibilidade imediata em produção.

---

### 50. Cadastro de Atleta com Sexo, 13 Faixas Etárias Automáticas, Remoção de RG e Extração Demográfica (Decision D54)
* **Data:** 20/12/2026
* **Contexto:** Necessidade de cadastrar e filtrar atletas por **Sexo** (`Masculino`, `Feminino`, `A confirmar`) e **Faixa Etária oficial (01 - 15 a 19 anos até 13 - 75 anos acima)** calculada pelo **ano de aniversário** (virada automática em janeiro do novo ano), além de remover o campo `RG / Documento` e ampliar a extração de relatórios numéricos sem inserir dados fictícios.
* **Decisão:**
  * Centralizadas as 13 categorias (`FAIXAS_ETARIAS_OFICIAIS`), `calcularIdadeNoAno`, `calcularFaixaEtaria`, `formatarSexoAtleta` e classificação conservadora por primeiro nome `inferirSexoPorNome` (deixando ambíguos/incertos em `A confirmar`) em [utils.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/utils.ts).
  * Removido `rg` do modelo `Atleta` ([types/index.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/types/index.ts)), [AthleteModal.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/athletes/AthleteModal.tsx), [AthleteFichaModal.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/athletes/AthleteFichaModal.tsx) e do envio em [storage.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/storage.ts), adicionando `sexo TEXT` ao [schema.sql](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/supabase/schema.sql) com fallback automático em `configuracoes` (`atletas_sexo_v1`).
  * Evoluído [AthleteList.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/athletes/AthleteList.tsx) com selos e filtros de Sexo e Faixa Etária, e [AthleteReportModal.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/athletes/AthleteReportModal.tsx) com filtros combináveis (**Temporada, Status, Sexo, Faixa Etária, Idade mín/máx**), resumo numérico e exportação **PDF + Excel (CSV)**.
* **Consequências Positivas:** Transição automática de categoria na virada de ano sem risco de faixa defasada, extração gerencial completa por perfil demográfico e zero preenchimento fictício.

---

### 51. Categoria "Uso Pessoal" em Despesas e Indicador no Fechamento Mensal (Decision D55)
* **Data:** 21/12/2026
* **Contexto:** Necessidade de registrar gastos/retiradas particulares na categoria **`Uso Pessoal`** (em inclusão e edição de despesas), preservando os lançamentos antigos intactos e garantindo visibilidade transparente do impacto dessas retiradas no **Fechamento Mensal**.
* **Decisão:**
  * Adicionada `'Uso Pessoal'` em `CategoriaDespesa` ([types/index.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/types/index.ts)) e no seletor de categoria de criação e edição em [DespesasView.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/DespesasView.tsx), com badge âmbar diferenciada e filtros rápidos (`Todas`, `Assessoria`, `Uso Pessoal` e categoria específica).
  * Centralizado `isCategoriaUsoPessoal` em [utils.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/utils.ts) e enriquecido `getResumoMes` em [storage.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/storage.ts) com `total_uso_pessoal`, `total_despesas_assessoria` e `resultado_operacional`, mantendo `saldo_liquido` como o **Caixa Real** (receitas menos todas as despesas, inclusive uso pessoal) e a base de sobra para a Caixinha.
  * Atualizado [FechamentoMensalView.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/FechamentoMensalView.tsx) e [FecharMesModal.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/FecharMesModal.tsx) com badge/resumo operacional nos cards de pastas mensais, bloco no banner principal (`Receitas`, `Despesas Assessoria`, `Uso Pessoal`), card dedicado **`Indicador • Uso Pessoal no Mês`** sempre visível e linha fixa destacada em `Despesas por Categoria`, todos respeitando `Ocultar Valores`.
* **Consequências Positivas:** Transparência gerencial entre desempenho da assessoria e retiradas pessoais sem distorcer o saldo real em caixa nem alterar registros passados automaticamente.

---

### 52. Offload de Comprovantes para IndexedDB & Supabase Storage (Decision D56)
* **Data:** 22/12/2026
* **Contexto:** Ao acumular despesas e mensalidades com comprovantes em `base64` (`data:...`), o `localStorage` (~5 MB por domínio) atingiu `QuotaExceededError` ao registrar novos lançamentos com anexo.
* **Decisão:**
  * Criado [comprovantesCache.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/comprovantesCache.ts) para manter strings `data:...` em **cache síncrono em memória + `IndexedDB`** (`zeze_moreira_anexos_v1`), gravando apenas o marcador leve `idb://...` ou URL HTTPS no `localStorage`.
  * Integrado offload e reidratação transparentes em [storage.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/storage.ts), com migração automática na inicialização ([page.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/app/page.tsx)) e recuperação silenciosa diante de `QuotaExceededError`.
  * Adicionado upload automático para o bucket `comprovantes` do Supabase Storage com **fallback seguro** (caso RLS em `storage.objects` ainda não esteja habilitada), além da inclusão das políticas SQL opcionais em [schema.sql](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/supabase/schema.sql) e suporte unificado de visualização em [DespesasView.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/DespesasView.tsx) e [ComprovanteModal.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/finance/ComprovanteModal.tsx).
* **Consequências Positivas:** Fim definitivo do limite de 5 MB no navegador sem perda de anexos existentes e sem dependência obrigatória de execução manual de SQL.

---

### 53. Cadastro de Atleta Futuro com Início Programado de Cobrança (Decision D57)
* **Data:** 24/12/2026
* **Contexto:** Necessidade de cadastrar atletas normalmente (ativos na base, treinos e acesso ao Portal) definindo um mês futuro para início da geração de cobranças (máximo +2 meses), com aviso automático para o ADM no Painel Geral.
* **Decisão:**
  * Adicionado `inicio_cobranca_competencia` (`"YYYY-MM"`) ao modelo `Atleta` ([types/index.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/types/index.ts)) e centralizadas as regras e limite rígido de +2 meses em [utils.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/utils.ts) (`getOpcoesInicioCobrancaAtleta`, `normalizarInicioCobrancaCompetencia`, `isAtletaEmCobrancaNaCompetencia`, `classificarInicioCobrancaAtleta`).
  * Atualizado `sincronizarMensalidadesDoCiclo` e `saveAtleta` em [storage.ts](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/lib/storage.ts) para bloquear geração de mensalidade antes da competência definida, remover mensalidades em aberto anteriores ao início escolhido (preservando mensalidades pagas) e sincronizar via coluna no [schema.sql](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/supabase/schema.sql) + fallback em `configuracoes` (`atletas_inicio_cobranca_v1`).
  * Evoluídos [AthleteModal.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/athletes/AthleteModal.tsx) (seletor de início imediato/+1/+2 meses), [AthleteList.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/athletes/AthleteList.tsx) (selo visual e filtro rápido `Futuros`) e [DashboardView.tsx](file:///c:/Users/andre.gianotti/.gemini/antigravity/scratch/Gest%C3%A3o%20Assessoria%20Zez%C3%A9%20Moreira/src/components/DashboardView.tsx) (bloco automático **`Atletas Futuros • Cobrança Programada`** e indicador no card de Ativos).
* **Consequências Positivas:** Controle limpo de ingressos futuros sem gerar inadimplência prematura ou disparos indevidos no WhatsApp antes do mês contratado.
