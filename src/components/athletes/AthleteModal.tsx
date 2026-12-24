'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Atleta, Plano, SexoAtleta } from '@/types';
import {
  calcularFaixaEtaria,
  classificarInicioCobrancaAtleta,
  formatarRotuloCompetencia,
  getOpcoesInicioCobrancaAtleta,
  inferirSexoPorNome,
} from '@/lib/utils';
import { 
  X, 
  Save, 
  User, 
  Calendar, 
  DollarSign, 
  CreditCard, 
  Phone, 
  Mail, 
  FileText, 
  MapPin, 
  HeartPulse 
} from 'lucide-react';

interface AthleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (atleta: Omit<Atleta, 'id'> & { id?: string }) => void;
  athleteToEdit?: Atleta | null;
  planos: Plano[];
  atletas?: Atleta[];
}

export function AthleteModal({
  isOpen,
  onClose,
  onSave,
  athleteToEdit,
  planos,
  atletas = [],
}: AthleteModalProps) {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [dataIngresso, setDataIngresso] = useState(new Date().toISOString().split('T')[0]);
  const [diaVencimento, setDiaVencimento] = useState<number>(10);
  const [planoId, setPlanoId] = useState('');
  const [valorMensalidade, setValorMensalidade] = useState<number>(140);
  const [formaPagamento, setFormaPagamento] = useState<'Pix' | 'Cartão' | 'Transferência' | 'Dinheiro'>('Pix');
  const [status, setStatus] = useState<'ativo' | 'inativo' | 'trancado'>('ativo');
  const [inicioCobrancaCompetencia, setInicioCobrancaCompetencia] = useState<string>('');
  const [observacoes, setObservacoes] = useState('');
  
  // Campos da Ficha Cadastral Oficial
  const [sexo, setSexo] = useState<SexoAtleta>('a_confirmar');
  const [dataNascimento, setDataNascimento] = useState('');
  const [cidade, setCidade] = useState('');
  const [endereco, setEndereco] = useState('');
  const [contatoEmergenciaNome, setContatoEmergenciaNome] = useState('');
  const [contatoEmergenciaTelefone, setContatoEmergenciaTelefone] = useState('');
  const [tipoSanguineo, setTipoSanguineo] = useState('');
  const [observacoesMedicas, setObservacoesMedicas] = useState('');

  const [erroDuplicidade, setErroDuplicidade] = useState<string | null>(null);

  // Cálculo automático da idade e faixa etária oficial pelo ano do aniversário
  const idadeCalculada = useMemo(() => {
    if (!dataNascimento) return null;
    try {
      const [ano, mes, dia] = dataNascimento.split('T')[0].split('-').map(Number);
      if (!ano || isNaN(ano)) return null;
      const hoje = new Date();
      let idade = hoje.getFullYear() - ano;
      const m = hoje.getMonth() + 1 - mes;
      if (m < 0 || (m === 0 && hoje.getDate() < dia)) {
        idade--;
      }
      return idade >= 0 ? `${idade} anos` : null;
    } catch {
      return null;
    }
  }, [dataNascimento]);

  const faixaCalculada = useMemo(() => calcularFaixaEtaria(dataNascimento), [dataNascimento]);
  const opcoesInicioCobranca = useMemo(() => getOpcoesInicioCobrancaAtleta(), [isOpen]);
  const opcoesInicioRenderizadas = useMemo(() => {
    if (
      inicioCobrancaCompetencia &&
      !opcoesInicioCobranca.some((op) => op.valor === inicioCobrancaCompetencia)
    ) {
      return [
        ...opcoesInicioCobranca,
        {
          valor: inicioCobrancaCompetencia,
          label: `${formatarRotuloCompetencia(inicioCobrancaCompetencia, 'extenso')} (programado anteriormente)`,
          badge: 'Anterior',
          mesesAFrente: 0,
        },
      ];
    }
    return opcoesInicioCobranca;
  }, [opcoesInicioCobranca, inicioCobrancaCompetencia]);

  const situacaoInicioPreview = useMemo(
    () =>
      classificarInicioCobrancaAtleta({
        inicio_cobranca_competencia: inicioCobrancaCompetencia || undefined,
      }),
    [inicioCobrancaCompetencia]
  );

  useEffect(() => {
    if (!isOpen) return;
    setErroDuplicidade(null);
    if (athleteToEdit) {
      setNome(athleteToEdit.nome);
      setCpf(athleteToEdit.cpf || '');
      setEmail(athleteToEdit.email || '');
      setWhatsapp(athleteToEdit.whatsapp);
      setDataIngresso(athleteToEdit.data_ingresso);
      setDiaVencimento(athleteToEdit.dia_vencimento);
      setPlanoId(athleteToEdit.plano_id);
      setValorMensalidade(athleteToEdit.valor_mensalidade);
      setFormaPagamento(athleteToEdit.forma_pagamento_preferencial);
      setStatus(athleteToEdit.status);
      setInicioCobrancaCompetencia(athleteToEdit.inicio_cobranca_competencia || '');
      setObservacoes(athleteToEdit.observacoes || '');
      setSexo(athleteToEdit.sexo || inferirSexoPorNome(athleteToEdit.nome));
      setDataNascimento(athleteToEdit.data_nascimento || '');
      setCidade(athleteToEdit.cidade || '');
      setEndereco(athleteToEdit.endereco || '');
      setContatoEmergenciaNome(athleteToEdit.contato_emergencia_nome || '');
      setContatoEmergenciaTelefone(athleteToEdit.contato_emergencia_telefone || '');
      setTipoSanguineo(athleteToEdit.tipo_sanguineo || '');
      setObservacoesMedicas(athleteToEdit.observacoes_medicas || '');
    } else {
      // Defaults para novo atleta (executado apenas na abertura do modal ou troca de atleta)
      setNome('');
      setCpf('');
      setEmail('');
      setWhatsapp('');
      setDataIngresso(new Date().toISOString().split('T')[0]);
      setDiaVencimento(10);
      const defaultPlano = planos[0];
      if (defaultPlano) {
        setPlanoId(defaultPlano.id);
        setValorMensalidade(defaultPlano.valor_base);
      }
      setFormaPagamento('Pix');
      setStatus('ativo');
      setInicioCobrancaCompetencia('');
      setObservacoes('');
      setSexo('a_confirmar');
      setDataNascimento('');
      setCidade('');
      setEndereco('');
      setContatoEmergenciaNome('');
      setContatoEmergenciaTelefone('');
      setTipoSanguineo('');
      setObservacoesMedicas('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, athleteToEdit?.id]);

  // Se planos carregarem depois sem nenhum plano ainda selecionado no modo Novo Atleta
  useEffect(() => {
    if (isOpen && !athleteToEdit && !planoId && planos.length > 0) {
      setPlanoId(planos[0].id);
      setValorMensalidade(planos[0].valor_base);
    }
  }, [isOpen, athleteToEdit, planoId, planos]);

  if (!isOpen) return null;

  const handlePlanoChange = (selectedId: string) => {
    setPlanoId(selectedId);
    const plano = planos.find(p => p.id === selectedId);
    if (plano && !athleteToEdit) {
      setValorMensalidade(plano.valor_base);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErroDuplicidade(null);

    if (!nome.trim() || !whatsapp.trim()) {
      alert('Nome e WhatsApp são obrigatórios.');
      return;
    }

    const cleanCpf = cpf.replace(/\D/g, '');
    const cleanEmail = email.trim().toLowerCase();

    // Verificação de Duplicidade por CPF e E-mail
    if (cleanCpf || cleanEmail) {
      const duplicado = atletas.find(a => {
        if (athleteToEdit && a.id === athleteToEdit.id) return false;
        const aCpf = (a.cpf || '').replace(/\D/g, '');
        const aEmail = (a.email || '').trim().toLowerCase();
        if (cleanCpf && aCpf && cleanCpf === aCpf) return true;
        if (cleanEmail && aEmail && cleanEmail === aEmail) return true;
        return false;
      });

      if (duplicado) {
        const motivo = (cleanCpf && duplicado.cpf && cleanCpf === duplicado.cpf.replace(/\D/g, ''))
          ? 'o mesmo CPF'
          : 'o mesmo E-mail';
        setErroDuplicidade(`Não foi possível salvar: já existe um cadastro com ${motivo} pertencente ao atleta ${duplicado.nome} (#ZM-${String(duplicado.matricula || 1).padStart(3, '0')}).`);
        return;
      }
    }

    const selectedPlano = planos.find(p => p.id === planoId);

    onSave({
      id: athleteToEdit?.id,
      matricula: athleteToEdit?.matricula,
      nome: nome.trim(),
      cpf: cpf.trim(),
      email: email.trim(),
      whatsapp: whatsapp.replace(/\D/g, ''),
      data_ingresso: dataIngresso,
      dia_vencimento: Number(diaVencimento),
      plano_id: planoId,
      plano_nome: selectedPlano?.nome || 'Plano Personalizado',
      valor_mensalidade: Number(valorMensalidade),
      forma_pagamento_preferencial: formaPagamento,
      status,
      inicio_cobranca_competencia: inicioCobrancaCompetencia || undefined,
      observacoes: observacoes.trim(),
      sexo,
      data_nascimento: dataNascimento || undefined,
      cidade: cidade.trim() || undefined,
      endereco: endereco.trim() || undefined,
      contato_emergencia_nome: contatoEmergenciaNome.trim() || undefined,
      contato_emergencia_telefone: contatoEmergenciaTelefone ? contatoEmergenciaTelefone.replace(/\D/g, '') : undefined,
      tipo_sanguineo: tipoSanguineo.trim() || undefined,
      observacoes_medicas: observacoesMedicas.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base leading-tight">
                {athleteToEdit ? `Editar Atleta • ${athleteToEdit.nome}` : 'Novo Atleta — Assessoria Zezé Moreira'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {athleteToEdit 
                  ? `Matrícula #ZM-${String(athleteToEdit.matricula || 1).padStart(3, '0')} • Atualização Cadastral e Ficha` 
                  : 'Preencha os dados completos para emissão automática da Ficha Cadastral e Card'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {/* Banner de Erro de Duplicidade */}
          {erroDuplicidade && (
            <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-xl text-xs font-semibold text-rose-800 flex items-start gap-2 animate-in fade-in duration-200">
              <span className="text-base shrink-0">⚠️</span>
              <p>{erroDuplicidade}</p>
            </div>
          )}

          {/* SEÇÃO 1: DADOS PESSOAIS & IDENTIFICAÇÃO */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                1. Dados Pessoais & Documentação
              </h3>
            </div>

            {/* Linha 1: Nome Completo (2 cols) | Status (1 col) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome Completo do Atleta *
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Carlos Eduardo Silveira"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Cadastral
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Inativo</option>
                  <option value="trancado">Trancado</option>
                </select>
              </div>
            </div>

            {/* Linha 2: CPF * | Sexo */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  CPF *
                </label>
                <input
                  type="text"
                  value={cpf}
                  onChange={(e) => setCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  Sexo *
                </label>
                <select
                  value={sexo}
                  onChange={(e) => setSexo(e.target.value as SexoAtleta)}
                  aria-label="Sexo do atleta"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                >
                  <option value="masculino">Masculino</option>
                  <option value="feminino">Feminino</option>
                  <option value="a_confirmar">A confirmar</option>
                </select>
              </div>
            </div>

            {/* Linha 3: Data de Nascimento + Faixa Etária Automática | WhatsApp */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    Data de Nascimento
                  </label>
                  {idadeCalculada ? (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full animate-in fade-in">
                      Idade: {idadeCalculada}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400">Calculado automaticamente</span>
                  )}
                </div>
                <input
                  type="date"
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                />
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px]">
                  <span className="font-semibold text-slate-600">Faixa Etária ({new Date().getFullYear()}):</span>
                  <span
                    className={`font-bold ${
                      faixaCalculada.categoriaId === 'sem_data'
                        ? 'text-slate-400'
                        : 'text-emerald-800'
                    }`}
                  >
                    {faixaCalculada.textoCompleto}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  WhatsApp (Cobrança & Avisos) *
                </label>
                <input
                  type="text"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Ex: 11987654321"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                />
                <span className="text-[10px] text-slate-400">Receberá os lembretes automáticos e a ficha em PDF</span>
              </div>
            </div>

            {/* Linha 4: E-mail | Data de Ingresso */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  E-mail
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="atleta@email.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  Data de Ingresso
                </label>
                <input
                  type="date"
                  value={dataIngresso}
                  onChange={(e) => setDataIngresso(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                />
              </div>
            </div>

            {/* Linha 5: Endereço Residencial (2 cols) | Cidade (1 col) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  Endereço Residencial (Rua, Número, Apto)
                </label>
                <input
                  type="text"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Ex: Av. Bartolomeu de Gusmão, 45, Ap. 62"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cidade / UF
                </label>
                <input
                  type="text"
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  placeholder="Ex: Santos - SP"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* SEÇÃO 2: PLANO CONTRATADO & VALORES */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                2. Plano Contratado & Condições de Pagamento
              </h3>
            </div>

            <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Plano / Modalidade
                  </label>
                  <select
                    value={planoId}
                    onChange={(e) => handlePlanoChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-emerald-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-medium text-slate-900"
                  >
                    {planos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-700" />
                    Valor Mensal (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={valorMensalidade}
                    onChange={(e) => setValorMensalidade(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-semibold border border-emerald-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Dia do Vencimento
                  </label>
                  <select
                    value={diaVencimento}
                    onChange={(e) => setDiaVencimento(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-emerald-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-emerald-800"
                  >
                    {[5, 10, 12, 15, 20, 25, 28, 30].map((dia) => (
                      <option key={dia} value={dia}>
                        Dia {dia} de cada mês
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-slate-600" />
                  Forma de Pagamento:
                </span>
                {(['Pix', 'Transferência', 'Cartão', 'Dinheiro'] as const).map((fp) => (
                  <label key={fp} className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="formaPagamento"
                      checked={formaPagamento === fp}
                      onChange={() => setFormaPagamento(fp)}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{fp}</span>
                  </label>
                ))}
              </div>

              {/* Programação de Atleta Futuro (Início de Cobrança até +2 meses) */}
              <div className="pt-2.5 border-t border-emerald-200/70 space-y-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                  <div>
                    <label
                      htmlFor="inicio-cobranca-competencia"
                      className="block text-xs font-semibold text-slate-800 mb-1 flex items-center gap-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      Início da Cobrança / Atleta Futuro (máx. 02 meses)
                    </label>
                    <select
                      id="inicio-cobranca-competencia"
                      value={inicioCobrancaCompetencia}
                      onChange={(e) => setInicioCobrancaCompetencia(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold border border-emerald-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 cursor-pointer"
                    >
                      {opcoesInicioRenderizadas.map((op) => (
                        <option key={op.valor || 'imediato'} value={op.valor}>
                          {op.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {situacaoInicioPreview.situacao === 'futuro' ? (
                    <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-900 leading-relaxed">
                      <strong>Atleta Futuro ({situacaoInicioPreview.rotuloCurto}):</strong> será cadastrado normalmente como ativo, porém <strong>não gerará cobrança nem inadimplência</strong> antes de <strong>{situacaoInicioPreview.rotuloExtenso}</strong> e ficará destacado no <strong>Painel Geral</strong>.
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-lg bg-white/80 border border-emerald-200/70 text-[11px] text-slate-600 leading-relaxed">
                      Cobrança ativa a partir do ciclo atual. Para atletas que iniciarão nos próximos meses, selecione <strong>+1 mês</strong> ou <strong>+2 meses</strong>.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SEÇÃO 3: SAÚDE ESPORTIVA & CONTATOS DE EMERGÊNCIA */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                3. Saúde Esportiva & Contatos de Emergência
              </h3>
            </div>

            <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-3">
              {/* Contato de Emergência (2 cols) | Telefone de Emergência (1 col) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contato de Emergência (Nome & Parentesco)
                  </label>
                  <input
                    type="text"
                    value={contatoEmergenciaNome}
                    onChange={(e) => setContatoEmergenciaNome(e.target.value)}
                    placeholder="Ex: Roberto Cury (Pai)"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Telefone de Emergência
                  </label>
                  <input
                    type="text"
                    value={contatoEmergenciaTelefone}
                    onChange={(e) => setContatoEmergenciaTelefone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
              </div>

              {/* Tipo Sanguíneo (1 col) | Observações Médicas (3 cols) */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tipo Sanguíneo & Rh
                  </label>
                  <select
                    value={tipoSanguineo}
                    onChange={(e) => setTipoSanguineo(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-800"
                  >
                    <option value="">Não informado</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Observações Médicas, Alergias ou Restrições Físicas
                  </label>
                  <input
                    type="text"
                    value={observacoesMedicas}
                    onChange={(e) => setObservacoesMedicas(e.target.value)}
                    placeholder="Ex: Apto para maratona aquática sem restrições. Alergia a frutos do mar..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SEÇÃO 4: OBSERVAÇÕES & METAS TÉCNICAS */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Observações / Metas do Atleta (Opcional)
            </label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Ex: Foco na Travessia 14 Bis, treina 3x na semana, respiração bilateral..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {athleteToEdit ? 'Atualizar Atleta & Ficha' : 'Cadastrar Atleta & Ficha'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
