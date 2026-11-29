'use client';

import React from 'react';
import Image from 'next/image';
import { 
  X, 
  Printer, 
  Share2, 
  ShieldCheck, 
  Calendar, 
  Phone, 
  Mail, 
  MapPin, 
  CreditCard, 
  AlertCircle, 
  HeartPulse, 
  FileText,
  CheckCircle2,
  Waves
} from 'lucide-react';
import { Atleta, PixConfig } from '@/types';
import { 
  formatCurrency, 
  formatDate, 
  formatCPF, 
  formatPhone, 
  formatDataExtensoPadrao,
  formatDateTime 
} from '@/lib/utils';

interface AthleteFichaModalProps {
  isOpen: boolean;
  onClose: () => void;
  atleta: Atleta | null;
  pixConfig?: PixConfig;
  onRegistrarEmissao?: (atletaId: string) => void;
}

export function AthleteFichaModal({
  isOpen,
  onClose,
  atleta,
  pixConfig,
  onRegistrarEmissao,
}: AthleteFichaModalProps) {
  const [localDataAssinatura, setLocalDataAssinatura] = React.useState<string>(() => formatDataExtensoPadrao());

  React.useEffect(() => {
    if (isOpen) {
      setLocalDataAssinatura(formatDataExtensoPadrao());
    }
  }, [isOpen, atleta?.id]);

  if (!isOpen || !atleta) return null;

  const matriculaStr = `#ZM-${String(atleta.matricula || 1).padStart(3, '0')}`;

  // Calcula idade se data de nascimento informada
  const calcularIdade = (dataNasc?: string): string => {
    if (!dataNasc) return 'A preencher';
    try {
      const [ano, mes, dia] = dataNasc.split('T')[0].split('-').map(Number);
      if (!ano) return 'A preencher';
      const hoje = new Date();
      let idade = hoje.getFullYear() - ano;
      const m = hoje.getMonth() + 1 - mes;
      if (m < 0 || (m === 0 && hoje.getDate() < dia)) {
        idade--;
      }
      return `${idade} anos`;
    } catch {
      return 'A preencher';
    }
  };

  const handleImprimir = () => {
    if (atleta) {
      onRegistrarEmissao?.(atleta.id);
    }
    window.print();
  };

  const handleEnviarWhatsApp = () => {
    if (atleta) {
      onRegistrarEmissao?.(atleta.id);
    }
    const cleanPhone = atleta.whatsapp.replace(/\D/g, '');
    const phoneWithDDI = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;

    const texto = `🌊 *FICHA CADASTRAL OFICIAL — ASSESSORIA ESPORTIVA ZEZÉ MOREIRA* 🌊

Olá, *${atleta.nome}*! Segue a confirmação oficial da sua matrícula e dados cadastrais na assessoria:

📋 *DADOS DA MATRÍCULA:*
• *Matrícula Oficial:* ${matriculaStr}
• *Status Cadastral:* ${atleta.status === 'ativo' ? 'Ativo ✅' : 'Inativo ⚠️'}
• *Data de Ingresso:* ${formatDate(atleta.data_ingresso)}
• *CPF:* ${formatCPF(atleta.cpf)}

🏊‍♂️ *PLANO & TREINAMENTOS:*
• *Modalidade:* Treinamento em Águas Abertas & Natação
• *Plano:* ${atleta.plano_nome || 'Assessoria Esportiva'}
• *Mensalidade:* ${formatCurrency(atleta.valor_mensalidade)} / mês
• *Dia do Vencimento:* Todo dia ${String(atleta.dia_vencimento).padStart(2, '0')}
• *Forma de Pagamento:* ${atleta.forma_pagamento_preferencial || 'Pix'}

🔑 *DADOS PARA PAGAMENTO PIX:*
• *Chave Pix (${pixConfig?.tipo || 'Celular'}):* ${pixConfig?.chave || '11 95304-7051'}
• *Beneficiário:* ${pixConfig?.titular || 'Assessoria Esportiva Zezé Moreira'}

Estamos à disposição para qualquer dúvida ou orientação técnica nos treinos!
_Assessoria Esportiva Zezé Moreira • Desde 1990_`;

    const encoded = encodeURIComponent(texto);
    window.open(`https://api.whatsapp.com/send?phone=${phoneWithDDI}&text=${encoded}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white print:static print:inset-auto print:overflow-visible">
      {/* Container Principal */}
      <div 
        className="bg-slate-100 rounded-3xl max-w-4xl w-full my-auto shadow-2xl border border-slate-300 overflow-hidden flex flex-col print:shadow-none print:border-none print:bg-white print:max-w-none print:w-full print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra Superior de Ações (Oculta na Impressão) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4 print:hidden shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="truncate">
              <h3 className="text-sm font-bold text-white leading-tight truncate">
                Ficha Cadastral Oficial • {atleta.nome}
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                {matriculaStr} • Pronto para Leitura, PDF e Impressão A4
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleImprimir}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Baixar / Imprimir PDF</span>
            </button>

            <button
              type="button"
              onClick={handleEnviarWhatsApp}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 text-xs font-bold rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-emerald-400" />
              <span>Enviar via WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Área de Leitura em Tela e Folha Timbrada A4 para Impressão */}
        <div className="p-4 sm:p-8 overflow-y-auto max-h-[85vh] print:max-h-none print:overflow-visible print:p-0">
          
          {/* Folha A4 Timbrada */}
          <div 
            id="ficha-atleta-a4"
            className="bg-white text-slate-900 border border-slate-200 shadow-md p-8 sm:p-10 rounded-2xl mx-auto max-w-[794px] print:shadow-none print:border-none print:p-8 print:w-full print:max-w-none print:rounded-none"
          >
            {/* 1. Cabeçalho Oficial */}
            <div className="flex items-center justify-between pb-6 border-b-2 border-slate-900 gap-4">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 rounded-full overflow-hidden bg-slate-950 border-2 border-slate-900 shadow-md shrink-0">
                  <Image
                    src="/images/touca_zeze_moreira.jpg"
                    alt="Team Zezé Moreira"
                    fill
                    className="object-cover object-center scale-110"
                  />
                </div>
                <div>
                  <h1 className="text-lg font-black tracking-wider text-slate-950 uppercase leading-none">
                    Assessoria Esportiva Zezé Moreira
                  </h1>
                  <p className="text-[11px] font-bold text-emerald-700 tracking-wider uppercase mt-1 flex items-center gap-1">
                    <Waves className="w-3.5 h-3.5" />
                    Treinamento em Águas Abertas & Natação • Desde 1990
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-0.5">
                    Dossiê Cadastral do Atleta • Termo de Adesão & Ficha Oficial
                  </p>
                </div>
              </div>

              {/* Selo de Matrícula */}
              <div className="text-right shrink-0 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl">
                <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">
                  Matrícula Oficial
                </span>
                <span className="text-base font-black text-slate-950 font-mono tracking-tight block">
                  {matriculaStr}
                </span>
                <span className={`inline-block mt-0.5 px-2 py-0.2 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                  atleta.status === 'ativo' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                }`}>
                  {atleta.status === 'ativo' ? 'Cadastro Ativo' : 'Inativo / Trancado'}
                </span>
              </div>
            </div>

            {/* 2. Bloco: Dados Pessoais & Identificação */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  1. Dados Pessoais & Identificação
                </h2>
              </div>

              <div className="grid grid-cols-12 gap-3 text-xs">
                <div className="col-span-12 sm:col-span-6 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Nome Completo do Atleta</span>
                  <span className="text-sm font-bold text-slate-950 block mt-0.5">{atleta.nome}</span>
                </div>

                <div className="col-span-6 sm:col-span-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">CPF</span>
                  <span className="font-mono font-semibold text-slate-900 block mt-0.5">{formatCPF(atleta.cpf)}</span>
                </div>

                <div className="col-span-6 sm:col-span-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">RG / Documento</span>
                  <span className="font-mono text-slate-900 block mt-0.5">{atleta.rg || '— — — — — —'}</span>
                </div>

                <div className="col-span-6 sm:col-span-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Data de Nascimento</span>
                  <span className="font-medium text-slate-900 block mt-0.5">
                    {atleta.data_nascimento ? formatDate(atleta.data_nascimento) : '— — / — — / — —'}
                  </span>
                </div>

                <div className="col-span-6 sm:col-span-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Idade Calculada</span>
                  <span className="font-semibold text-slate-900 block mt-0.5">{calcularIdade(atleta.data_nascimento)}</span>
                </div>

                <div className="col-span-6 sm:col-span-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">WhatsApp / Celular</span>
                  <span className="font-mono font-semibold text-slate-900 block mt-0.5">{formatPhone(atleta.whatsapp)}</span>
                </div>

                <div className="col-span-6 sm:col-span-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Data de Ingresso</span>
                  <span className="font-medium text-slate-900 block mt-0.5">{formatDate(atleta.data_ingresso)}</span>
                </div>

                <div className="col-span-12 sm:col-span-6 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">E-mail Cadastrado</span>
                  <span className="font-medium text-slate-900 block mt-0.5 truncate">{atleta.email || 'Não informado'}</span>
                </div>

                <div className="col-span-12 sm:col-span-6 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Endereço Residencial / Cidade</span>
                  <span className="font-medium text-slate-900 block mt-0.5 truncate">
                    {atleta.endereco && atleta.cidade 
                      ? `${atleta.endereco} • ${atleta.cidade}` 
                      : (atleta.endereco || atleta.cidade || '— — — — — — — — — — — — — — — —')}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Bloco: Plano, Condições Financeiras & Recebimento */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  2. Plano Contratado & Condições de Pagamento
                </h2>
              </div>

              <div className="grid grid-cols-12 gap-3 text-xs">
                <div className="col-span-12 sm:col-span-4 bg-emerald-50/60 p-3 rounded-xl border border-emerald-200">
                  <span className="text-[10px] uppercase font-bold text-emerald-800 block">Plano Selecionado</span>
                  <span className="text-sm font-black text-emerald-950 block mt-0.5">
                    {atleta.plano_nome || 'Assessoria Esportiva'}
                  </span>
                  <span className="text-[10px] text-emerald-700 block mt-0.5">Águas Abertas & Natação</span>
                </div>

                <div className="col-span-6 sm:col-span-4 bg-emerald-50/60 p-3 rounded-xl border border-emerald-200">
                  <span className="text-[10px] uppercase font-bold text-emerald-800 block">Valor da Mensalidade</span>
                  <span className="text-base font-black text-emerald-950 block mt-0.5">
                    {formatCurrency(atleta.valor_mensalidade)} <span className="text-xs font-medium text-emerald-800">/ mês</span>
                  </span>
                  <span className="text-[10px] text-emerald-700 block mt-0.5">Forma: {atleta.forma_pagamento_preferencial || 'Pix'}</span>
                </div>

                <div className="col-span-6 sm:col-span-4 bg-emerald-50/60 p-3 rounded-xl border border-emerald-200">
                  <span className="text-[10px] uppercase font-bold text-emerald-800 block">Dia do Vencimento</span>
                  <span className="text-base font-black text-emerald-950 block mt-0.5">
                    Todo dia {String(atleta.dia_vencimento).padStart(2, '0')}
                  </span>
                  <span className="text-[10px] text-emerald-700 block mt-0.5">Ciclo mensal regular</span>
                </div>

                <div className="col-span-12 bg-slate-50 p-3 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Chave Oficial para Pagamento Pix</span>
                    <span className="font-mono font-bold text-emerald-800 block mt-0.5">
                      {pixConfig?.chave || '11 95304-7051'} ({pixConfig?.tipo || 'Celular'})
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Titular / Favorecido</span>
                    <span className="font-medium text-slate-800 block mt-0.5">
                      {pixConfig?.titular || 'Assessoria Esportiva Zezé Moreira'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Bloco: Saúde Esportiva & Contatos de Emergência */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  3. Saúde Esportiva & Contato de Emergência
                </h2>
              </div>

              <div className="grid grid-cols-12 gap-3 text-xs">
                <div className="col-span-12 sm:col-span-6 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Contato de Emergência (Nome / Parentesco)</span>
                  <span className="font-medium text-slate-900 block mt-0.5">
                    {atleta.contato_emergencia_nome || '— — — — — — — — — — — — — — — —'}
                  </span>
                </div>

                <div className="col-span-6 sm:col-span-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Telefone de Emergência</span>
                  <span className="font-mono text-slate-900 block mt-0.5">
                    {atleta.contato_emergencia_telefone ? formatPhone(atleta.contato_emergencia_telefone) : '— — — — — — — —'}
                  </span>
                </div>

                <div className="col-span-6 sm:col-span-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Tipo Sanguíneo & Fator Rh</span>
                  <span className="font-bold text-slate-900 block mt-0.5">
                    {atleta.tipo_sanguineo || '— — —'}
                  </span>
                </div>

                <div className="col-span-12 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Observações Médicas, Alergias ou Restrições Físicas</span>
                  <p className="font-medium text-slate-800 mt-1 leading-relaxed text-[11px]">
                    {atleta.observacoes_medicas || atleta.observacoes || 'Nenhuma restrição médica ou alergia reportada pelo atleta. Declarado apto para atividades aquáticas.'}
                  </p>
                </div>
              </div>
            </div>

            {/* 5. Bloco: Termo de Responsabilidade & Assinaturas */}
            <div className="mt-6 pt-5 border-t border-slate-300">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-[10px] text-slate-600 leading-relaxed text-justify">
                <strong>TERMO DE CIÊNCIA & RESPONSABILIDADE:</strong> Declaro para os devidos fins de adesão à <strong>Assessoria Esportiva Zezé Moreira</strong> que gozo de perfeitas condições físicas e de saúde para a prática regular de treinamentos esportivos de natação e maratona aquática (mar aberto). Comprometo-me a seguir as diretrizes técnicas e de segurança orientadas pela coordenação e staff técnico, bem como a manter pontuais as mensalidades devidas.
              </div>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-1.5 text-xs text-slate-700">
                <span className="font-bold text-slate-800 shrink-0">Local e Data:</span>
                <input
                  type="text"
                  value={localDataAssinatura}
                  onChange={(e) => setLocalDataAssinatura(e.target.value)}
                  title="Clique para editar o local ou a data da emissão se necessário"
                  className="font-semibold text-slate-950 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border-b-2 border-emerald-500/50 focus:border-emerald-600 px-3 py-1 rounded-t-md outline-none transition-all w-full max-w-sm text-center print:border-none print:p-0 print:bg-transparent print:w-auto print:text-left print:font-semibold"
                />
              </div>

              {/* Linhas de Assinatura */}
              <div className="mt-10 grid grid-cols-2 gap-8 text-center">
                <div>
                  <div className="border-t border-slate-900 mx-4 pt-1.5">
                    <p className="text-xs font-bold text-slate-950 uppercase">{atleta.nome}</p>
                    <p className="text-[10px] text-slate-500">Atleta / Responsável Legal • CPF: {formatCPF(atleta.cpf)}</p>
                  </div>
                </div>

                <div>
                  <div className="border-t border-slate-900 mx-4 pt-1.5">
                    <p className="text-xs font-bold text-slate-950 uppercase">André Gianotti / Zezé Moreira</p>
                    <p className="text-[10px] text-slate-500">Coordenação Técnica • Assessoria Esportiva</p>
                  </div>
                </div>
              </div>
            </div>

            {/* 6. Rodapé do Documento */}
            <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-400">
              <span>Assessoria Esportiva Zezé Moreira • CNPJ: 59.775.356/0001-40</span>
              <span className="font-mono">Documento Oficial de Registro • Matrícula {matriculaStr}</span>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
