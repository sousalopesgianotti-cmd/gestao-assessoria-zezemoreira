# Portal de Gestão — Assessoria Esportiva Zezé Moreira

Sistema web moderno e completo para gerenciamento de atletas, controle de mensalidades, anexo de comprovantes de pagamento, fluxo financeiro (receitas x despesas com fechamento mensal DRE) e régua de cobrança automática via WhatsApp.

Desenvolvido para o gestor administrador **André Gianotti**, com arquitetura modular preparada para futuro portal com login individual dos atletas.

---

## 🚀 Funcionalidades Principais

### 1. Gestão Completa de Atletas
* **Cadastro Individual Ágil:** Nome, CPF, E-mail, WhatsApp (com formatação e link direto wa.me), Data de Ingresso, Dia do Vencimento (5, 10, 15, 20, 25, 28, 30), Plano e Forma de Pagamento.
* **Valores Flexíveis por Atleta:** Planos pré-configurados (Corrida de Rua, Maratona Aquática, Assessoria Completa, etc.) com liberdade total para personalizar o valor acordado individualmente (descontos, bolsas ou condições especiais).
* **Carga Inicial em Lote (Importador dos 30 Atletas):** Ferramenta dedicada no painel para colar a lista de atletas de uma só vez (a partir de texto, WhatsApp ou Excel) com identificação automática de colunas.
* **Filtros e Busca em Tempo Real:** Localize atletas por nome, WhatsApp ou CPF, além de filtrar por status (*Ativo*, *Inativo*, *Trancado*) e dia do mês em que vencem.

### 2. Mensalidades & Baixa com Comprovantes
* **Visão Mensal Dinâmica:** Navegue entre os meses do ano visualizando o total faturado, recebido, a vencer e em atraso.
* **Ação de "Dar Baixa":** Registre o pagamento com data, forma utilizada (Pix, Transferência, etc.) e anexo de comprovante (imagem ou PDF).
* **Disparo Automático de Recibo:** Ao confirmar a baixa, o sistema pode enviar uma mensagem de confirmação de recebimento para o WhatsApp do atleta.
* **Visualizador de Comprovantes:** Clique em "Ver Anexo" na tabela para inspecionar ou baixar o comprovante anexado a qualquer momento.

### 3. Despesas & Fechamento Mensal (DRE)
* **Controle de Gastos:** Cadastro categorizado de despesas (Equipamentos, Uniformes, Eventos/Competições, Operacional, etc.).
* **DRE Consolidado:** Cálculo automático em tempo real do **Resultado Líquido do Mês** (`Receitas Recebidas - Despesas = Saldo Líquido`).
* **Indicadores:** Taxa de inadimplência percentual e gráfico de distribuição de custos por categoria.
* **Exportação / Impressão:** Botão de impressão formatada para relatórios e prestação de contas.

### 4. Automação de WhatsApp (Número: 11 95304-7051)
* **Régua Automática:**
  * **3 dias antes:** Lembrete preventivo cordial informando valor, data e chave Pix da assessoria.
  * **No dia do vencimento:** Aviso amigável do vencimento na data de hoje.
  * **2 dias após (se pendente):** Notificação educada de acompanhamento da pendência.
* **Prevenção de Cobrança Indevida:** Ao dar baixa no pagamento, o sistema suspende imediatamente os lembretes posteriores do atleta.
* **Simulador de Mensagens:** Preview visual estilo chat do WhatsApp para visualizar o texto exato de cada template antes do disparo.
* **Botão "Executar Varredura Agora":** Dispara a checagem manual de todos os atletas que necessitam de lembrete no dia.

---

## 💻 Como Rodar o Projeto Localmente

1. **Instalar dependências (caso necessário):**
   ```bash
   npm install
   ```

2. **Iniciar o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```

3. **Acessar no navegador:**
   Abra [http://localhost:3000](http://localhost:3000) no seu navegador ou celular na mesma rede local.

---

## 🗄️ Estrutura do Banco de Dados (Supabase / PostgreSQL)

O arquivo `supabase/schema.sql` contém a definição completa das tabelas e índices para implantação em nuvem:
* `planos` — Modalidades e valores sugeridos da assessoria
* `atletas` — Cadastro dos atletas
* `mensalidades` — Registros financeiros mês a mês com URLs de comprovantes
* `despesas` — Gastos da assessoria
* `disparos_whatsapp` — Histórico de auditoria de mensagens enviadas
