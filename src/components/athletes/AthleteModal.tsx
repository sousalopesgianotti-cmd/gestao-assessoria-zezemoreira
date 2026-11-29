'use client';

import React, { useState, useEffect } from 'react';
import { Atleta, Plano } from '@/types';
import { X, Save, User, Calendar, DollarSign, CreditCard, Phone, Mail, FileText } from 'lucide-react';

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
  const [observacoes, setObservacoes] = useState('');
  
  // Campos complementares da Ficha Cadastral
  const [rg, setRg] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [cidade, setCidade] = useState('');
  const [endereco, setEndereco] = useState('');
  const [contatoEmergenciaNome, setContatoEmergenciaNome] = useState('');
  const [contatoEmergenciaTelefone, setContatoEmergenciaTelefone] = useState('');
  const [tipoSanguineo, setTipoSanguineo] = useState('');
  const [observacoesMedicas, setObservacoesMedicas] = useState('');

  const [erroDuplicidade, setErroDuplicidade] = useState<string | null>(null);

  useEffect(() => {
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
      setObservacoes(athleteToEdit.observacoes || '');
      setRg(athleteToEdit.rg || '');
      setDataNascimento(athleteToEdit.data_nascimento || '');
      setCidade(athleteToEdit.cidade || '');
      setEndereco(athleteToEdit.endereco || '');
      setContatoEmergenciaNome(athleteToEdit.contato_emergencia_nome || '');
      setContatoEmergenciaTelefone(athleteToEdit.contato_emergencia_telefone || '');
      setTipoSanguineo(athleteToEdit.tipo_sanguineo || '');
      setObservacoesMedicas(athleteToEdit.observacoes_medicas || '');
    } else {
      // Defaults para novo atleta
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
      setObservacoes('');
      setRg('');
      setDataNascimento('');
      setCidade('');
      setEndereco('');
      setContatoEmergenciaNome('');
      setContatoEmergenciaTelefone('');
      setTipoSanguineo('');
      setObservacoesMedicas('');
    }
  }, [athleteToEdit, planos, isOpen]);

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
      observacoes: observacoes.trim(),
      rg: rg.trim() || undefined,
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
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-emerald-400" />
            <h2 className="font-bold text-base">
              {athleteToEdit ? 'Editar Dados do Atleta' : 'Novo Atleta — Assessoria Zezé Moreira'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Banner de Erro de Duplicidade */}
          {erroDuplicidade && (
            <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-xl text-xs font-semibold text-rose-800 flex items-start gap-2 animate-in fade-in duration-200">
              <span className="text-base shrink-0">⚠️</span>
              <p>{erroDuplicidade}</p>
            </div>
          )}

          {/* Nome & Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome Completo *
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
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
              >
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
                <option value="trancado">Trancado</option>
              </select>
            </div>
          </div>

          {/* WhatsApp & CPF */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                WhatsApp (Cobrança) *
              </label>
              <input
                type="text"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Ex: 11987654321"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
              />
              <span className="text-[10px] text-slate-400">Número que receberá os lembretes automáticos</span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                CPF
              </label>
              <input
                type="text"
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                placeholder="000.000.000-00"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
              />
            </div>
          </div>

          {/* E-mail & Data de Ingresso */}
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>

          {/* Plano & Valor & Vencimento */}
          <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Plano / Modalidade
                </label>
                <select
                  value={planoId}
                  onChange={(e) => handlePlanoChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-emerald-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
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
                  className="w-full px-3 py-2 text-sm font-semibold border border-emerald-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Dia do Vencimento
                </label>
                <select
                  value={diaVencimento}
                  onChange={(e) => setDiaVencimento(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-emerald-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-semibold text-emerald-800"
                >
                  {[5, 10, 15, 20, 25, 28, 30].map((dia) => (
                    <option key={dia} value={dia}>
                      Dia {dia} de cada mês
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-slate-600" />
                Forma de Pagamento:
              </span>
              {(['Pix', 'Transferência', 'Cartão', 'Dinheiro'] as const).map((fp) => (
                <label key={fp} className="flex items-center gap-1 text-xs text-slate-700 cursor-pointer">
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
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Observações / Metas do Atleta (Opcional)
            </label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Ex: Foco na Maratona de SP, treina 3x na semana..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
            />
          </div>

          {/* Dados Complementares para a Ficha Cadastral (Opcional) */}
          <details className="group border border-slate-200 rounded-xl p-3 bg-slate-50/70">
            <summary className="text-xs font-bold text-slate-700 cursor-pointer flex items-center justify-between select-none">
              <span>📋 Dados Complementares para a Ficha (RG, Emergência, Saúde)</span>
              <span className="text-[11px] text-emerald-600 font-semibold group-open:hidden">+ Expandir</span>
              <span className="text-[11px] text-slate-400 font-semibold hidden group-open:inline">- Ocultar</span>
            </summary>

            <div className="mt-3 pt-3 border-t border-slate-200 space-y-3">
              {/* RG & Data de Nascimento */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    RG / Documento de Identidade
                  </label>
                  <input
                    type="text"
                    value={rg}
                    onChange={(e) => setRg(e.target.value)}
                    placeholder="Ex: 12.345.678-9"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Data de Nascimento
                  </label>
                  <input
                    type="date"
                    value={dataNascimento}
                    onChange={(e) => setDataNascimento(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              {/* Endereço / Cidade */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Endereço Residencial / Cidade
                </label>
                <input
                  type="text"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Ex: Av. Bartolomeu de Gusmão, Santos - SP"
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              {/* Contato de Emergência */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contato de Emergência (Nome & Parentesco)
                  </label>
                  <input
                    type="text"
                    value={contatoEmergenciaNome}
                    onChange={(e) => setContatoEmergenciaNome(e.target.value)}
                    placeholder="Ex: Maria (Esposa)"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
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
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
              </div>

              {/* Tipo Sanguíneo & Restrições Médicas */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tipo Sanguíneo
                  </label>
                  <select
                    value={tipoSanguineo}
                    onChange={(e) => setTipoSanguineo(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-800"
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
                    Observações Médicas / Alergias
                  </label>
                  <input
                    type="text"
                    value={observacoesMedicas}
                    onChange={(e) => setObservacoesMedicas(e.target.value)}
                    placeholder="Ex: Alergia a iodo, asma leve sob controle..."
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>
            </div>
          </details>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              {athleteToEdit ? 'Atualizar Atleta' : 'Cadastrar Atleta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
