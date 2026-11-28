'use client';

import React, { useState } from 'react';
import { Despesa, CategoriaDespesa } from '@/types';
import { TrendingDown, Plus, Trash2, Calendar, Tag, DollarSign, X } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

interface DespesasViewProps {
  despesas: Despesa[];
  mesSelecionado: number;
  anoSelecionado: number;
  onSaveDespesa: (despesa: Omit<Despesa, 'id'> & { id?: string }) => void;
  onDeleteDespesa: (id: string) => void;
}

const CATEGORIAS: CategoriaDespesa[] = [
  'Equipamentos',
  'Uniformes',
  'Eventos / Competições',
  'Staff / Treinadores',
  'Taxas / Federação',
  'Marketing',
  'Operacional',
  'Outros',
];

export function DespesasView({
  despesas,
  mesSelecionado,
  anoSelecionado,
  onSaveDespesa,
  onDeleteDespesa,
}: DespesasViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState<CategoriaDespesa>('Equipamentos');
  const [valor, setValor] = useState<number>(0);
  const [dataDespesa, setDataDespesa] = useState(new Date().toISOString().split('T')[0]);

  const mesesNomes = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const totalDespesas = despesas.reduce((acc, d) => acc + d.valor, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim() || valor <= 0) {
      alert('Descrição e valor válido são obrigatórios.');
      return;
    }

    onSaveDespesa({
      descricao: descricao.trim(),
      categoria,
      valor: Number(valor),
      data_despesa: dataDespesa,
    });

    setDescricao('');
    setValor(0);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-rose-100 text-rose-800 rounded-xl">
            <TrendingDown className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Despesas & Gastos da Assessoria</h1>
            <p className="text-xs text-slate-500">
              Gastos operacionais, materiais e eventos em {mesesNomes[mesSelecionado - 1]} / {anoSelecionado}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-rose-50 border border-rose-200 rounded-xl">
            <span className="text-[11px] font-semibold text-rose-700 block">Total de Despesas</span>
            <span className="text-lg font-bold text-rose-700">{formatCurrency(totalDespesas)}</span>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-sm flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nova Despesa
          </button>
        </div>
      </div>

      {/* Table of Expenses */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Descrição do Gasto</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Valor</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {despesas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-slate-400">
                    Nenhuma despesa registrada para este mês.
                  </td>
                </tr>
              ) : (
                despesas.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{d.descricao}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700">
                        <Tag className="w-3 h-3 text-slate-400" />
                        {d.categoria}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{formatDate(d.data_despesa)}</td>
                    <td className="py-3.5 px-4 font-bold text-rose-700 text-sm">
                      {formatCurrency(d.valor)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          if (confirm(`Excluir o gasto "${d.descricao}"?`)) {
                            onDeleteDespesa(d.id);
                          }
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nova Despesa */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h2 className="font-bold text-sm">Registrar Nova Despesa</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Descrição do Gasto *
                </label>
                <input
                  type="text"
                  required
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: Aquisição de cones e boias de treino"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Categoria
                  </label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white outline-none"
                  >
                    {CATEGORIAS.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Valor (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={valor || ''}
                    onChange={(e) => setValor(Number(e.target.value))}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Data do Gasto
                </label>
                <input
                  type="date"
                  value={dataDespesa}
                  onChange={(e) => setDataDespesa(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg shadow-sm"
                >
                  Salvar Despesa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
