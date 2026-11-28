# Plano de Implementação
## Portal de Gestão — Assessoria Esportiva Zezé Moreira

---

### Visão Geral do Roadmap

O desenvolvimento é dividido em 6 etapas incrementais, garantindo que cada bloco seja testado e validado antes do próximo.

```
[Etapa 1: Setup] ──> [Etapa 2: Banco & Modelos] ──> [Etapa 3: Gestão Atletas] 
                                                              │
[Etapa 6: Validação Final] <── [Etapa 5: WhatsApp] <── [Etapa 4: Financeiro & DRE]
```

---

### Etapa 1: Inicialização do Projeto e Dependências
- [ ] Inicialização do projeto Next.js 14/15 com TypeScript, App Router e Tailwind CSS.
- [ ] Instalação de ícones (Lucide React), utilitários de data (date-fns) e componentes de UI modernos.
- [ ] Configuração do layout base responsivo com barra lateral/navegação (Dashboard, Atletas, Mensalidades, Despesas, Conexão WhatsApp, Configurações).

### Etapa 2: Camada de Dados e Migrations
- [ ] Definição do schema SQL no Supabase/PostgreSQL com as tabelas:
  - `planos`, `atletas`, `mensalidades`, `despesas`, `disparos_whatsapp`.
- [ ] Criação do cliente de conexão Supabase e serviço de armazenamento (Bucket `comprovantes`).
- [ ] Camada de repositório com suporte a fallback de dados para desenvolvimento e testes ágeis locais.

### Etapa 3: Módulo de Atletas & Ferramenta de Carga Inicial
- [ ] Tela de listagem de atletas com filtros rápidos (Todos, Em Dia, Vence Hoje, Em Atraso, Inativos) e busca por nome/CPF.
- [ ] Modal de cadastro e edição individual de atletas (com cálculo automático de plano e valor).
- [ ] **Módulo de Importação em Lote:** Permite ao André colar uma lista ou importar os 30 atletas iniciais com mapeamento automático de colunas.

### Etapa 4: Módulo Financeiro, Comprovantes & Fechamento Mensal
- [ ] Visão de Mensalidades por Mês/Ano:
  - Cards de resumo: Total a Receber, Recebido, Pendente, Atrasado.
  - Ação de "Dar Baixa": modal com upload/anexo do comprovante (PDF ou imagem) e data do pagamento.
  - Visualizador do comprovante anexado em lightbox/modal.
- [ ] Módulo de Despesas/Gastos:
  - Cadastro de despesas com categoria (Equipamentos, Uniformes, Eventos, Administrativo, Outros) e data.
- [ ] **Painel DRE de Fechamento Mensal:**
  - Balanço líquido consolidado: Receitas Recebidas - Despesas = Saldo Líquido.
  - Exportação do relatório mensal.

### Etapa 5: Módulo de Conexão WhatsApp & Automação de Cobrança
- [ ] Tela de Gestão de Conexão WhatsApp:
  - Exibição de QR Code para parear o número `11 95304-7051`.
  - Indicador de status de conexão em tempo real (Conectado / Desconectado).
- [ ] Motor da Régua de Cobrança:
  - Rota de execução da verificação diária (3 dias antes, dia do vencimento, 2 dias após).
  - Prevenção de cobrança caso o atleta já tenha pago.
  - Botão de disparo manual individual ("Enviar cobrança agora via WhatsApp").
  - Histórico de mensagens enviadas na ficha do atleta.

### Etapa 6: Verificação, Testes Integrados e Entrega
- [ ] Teste end-to-end do fluxo completo:
  - Inserção de atleta -> geração de cobrança -> simulação de disparo -> baixa com upload de comprovante -> impacto no fechamento mensal.
- [ ] Documentação de deploy e orientações de uso para o gestor André Gianotti.
