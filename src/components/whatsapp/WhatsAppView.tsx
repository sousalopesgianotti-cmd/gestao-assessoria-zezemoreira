'use client';

import React, { useState } from 'react';
import { DisparoWhatsApp, Mensalidade, Atleta } from '@/types';
import { 
  MessageSquare, 
  Smartphone, 
  CheckCircle2, 
  AlertCircle, 
  Play, 
  QrCode, 
  History, 
  Key, 
  Send, 
  RefreshCw,
  Clock,
  Sparkles,
  Settings
} from 'lucide-react';
import { formatPhone, formatDate, buildWhatsAppMessage } from '@/lib/utils';
import { PixConfig } from '@/types';

interface WhatsAppViewProps {
  conectado: boolean;
  numero: string;
  disparos: DisparoWhatsApp[];
  mensalidades: Mensalidade[];
  atletas: Atleta[];
  pixConfig?: PixConfig;
  onOpenPixConfigModal?: () => void;
  onToggleConexao: () => void;
  onExecutarReguaAgora: () => void;
}

export function WhatsAppView({
  conectado,
  numero,
  disparos,
  mensalidades,
  atletas,
  pixConfig,
  onOpenPixConfigModal,
  onToggleConexao,
  onExecutarReguaAgora,
}: WhatsAppViewProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<'prevencao_3d' | 'dia_vencimento' | 'atraso_2d' | 'recibo'>('prevencao_3d');
  const [isExecuting, setIsExecuting] = useState(false);
  const [showQrCodeModal, setShowQrCodeModal] = useState(false);

  const previewDate = (() => {
    const d = new Date();
    if (selectedTemplate === 'prevencao_3d') d.setDate(d.getDate() + 3);
    else if (selectedTemplate === 'atraso_2d') d.setDate(d.getDate() - 2);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  })();

  const previewMessage = buildWhatsAppMessage(selectedTemplate, {
    nomeAtleta: 'Carlos Eduardo Silveira',
    valor: 140.00,
    dataVencimento: previewDate,
    pixConfig: pixConfig,
  });

  const handleRunRegua = () => {
    setIsExecuting(true);
    setTimeout(() => {
      onExecutarReguaAgora();
      setIsExecuting(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Automação de WhatsApp & Cobrança</h1>
            <p className="text-xs text-slate-500">
              Disparador automático via Evolution API / QR Code pelo número {numero}
            </p>
          </div>
        </div>

        {/* Action Button: Disparar Régua */}
        <button
          onClick={handleRunRegua}
          disabled={!conectado || isExecuting}
          className="px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-sm transition-all flex items-center gap-2"
        >
          {isExecuting ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4 fill-white" />
          )}
          <span>{isExecuting ? 'Processando Envios...' : 'Executar Varredura da Régua Agora'}</span>
        </button>
      </div>

      {/* Connection Status & Pix Config Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Status Conexão */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-600" />
              <h2 className="font-bold text-sm text-slate-900">Sessão do WhatsApp</h2>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
              conectado ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}>
              <span className={`w-2 h-2 rounded-full ${conectado ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
              {conectado ? 'Conectado e Operacional' : 'Desconectado'}
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Número Remetente:</span>
              <strong className="font-mono text-slate-800">{numero}</strong>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Provedor de Gateway:</span>
              <span className="font-semibold text-emerald-700">Evolution API (Instância 24/7)</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Agendamento Automático:</span>
              <span className="text-slate-700">Diário às 09:00</span>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={() => setShowQrCodeModal(true)}
              className="flex-1 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <QrCode className="w-4 h-4 text-emerald-600" />
              Ver QR Code de Conexão
            </button>
            <button
              onClick={onToggleConexao}
              className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors ${
                conectado ? 'text-rose-700 hover:bg-rose-50' : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
              }`}
            >
              {conectado ? 'Simular Desconexão' : 'Reconectar Sessão'}
            </button>
          </div>
        </div>

        {/* Configuração da Chave Pix */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5 text-emerald-600" />
                <h2 className="font-bold text-sm text-slate-900">Chave Pix da Cobrança</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                {pixConfig?.tipo || 'Celular'}
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Esta chave Pix é inserida automaticamente em todos os lembretes de cobrança enviados aos atletas:
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Chave Ativa</span>
              <span className="text-xs font-mono font-bold text-emerald-700">{pixConfig?.chave || '11 95304-7051'}</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200/60 pt-1.5">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Titular</span>
              <span className="text-xs text-slate-700 font-medium truncate max-w-[200px]" title={pixConfig?.titular}>
                {pixConfig?.titular || 'Assessoria Zezé Moreira'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPixConfigModal}
            className="w-full py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Settings className="w-4 h-4 text-emerald-600" />
            <span>Alterar Chave Pix (Celular / CNPJ / E-mail)</span>
          </button>
        </div>
      </div>

      {/* Visualizador de Templates da Régua */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-sm text-slate-900">Régua de Cobrança e Templates</h2>
            <p className="text-xs text-slate-500">
              Veja a mensagem exata que o atleta recebe em cada momento
            </p>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs">
            <button
              onClick={() => setSelectedTemplate('prevencao_3d')}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                selectedTemplate === 'prevencao_3d' ? 'bg-white font-bold text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              3 Dias Antes
            </button>
            <button
              onClick={() => setSelectedTemplate('dia_vencimento')}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                selectedTemplate === 'dia_vencimento' ? 'bg-white font-bold text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              No Vencimento
            </button>
            <button
              onClick={() => setSelectedTemplate('atraso_2d')}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                selectedTemplate === 'atraso_2d' ? 'bg-white font-bold text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              2 Dias Após (Atraso)
            </button>
            <button
              onClick={() => setSelectedTemplate('recibo')}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                selectedTemplate === 'recibo' ? 'bg-white font-bold text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Recibo / Pagamento
            </button>
          </div>
        </div>

        {/* WhatsApp Chat Simulation Bubble */}
        <div className="bg-[#efeae2] p-5 rounded-2xl border border-[#d1d7db] max-w-xl mx-auto shadow-inner">
          <div className="bg-white p-3.5 rounded-2xl rounded-tl-sm shadow-sm max-w-md space-y-2 text-xs leading-relaxed text-slate-800 whitespace-pre-line border border-slate-100">
            {previewMessage}
            <div className="text-[10px] text-slate-400 text-right flex items-center justify-end gap-1 pt-1">
              <span>09:00</span>
              <CheckCircle2 className="w-3 h-3 text-sky-500 inline" />
            </div>
          </div>
        </div>
      </div>

      {/* Histórico Recente de Disparos */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-600" />
            <h2 className="font-bold text-xs uppercase tracking-wider text-slate-600">
              Histórico de Disparos Recentes ({disparos.length})
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase">
                <th className="py-2.5 px-4">Atleta</th>
                <th className="py-2.5 px-4">Número Destino</th>
                <th className="py-2.5 px-4">Tipo do Disparo</th>
                <th className="py-2.5 px-4">Data e Hora</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {disparos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-slate-400">
                    Nenhum disparo registrado ainda.
                  </td>
                </tr>
              ) : (
                disparos.slice(0, 8).map((disp) => (
                  <tr key={disp.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-semibold text-slate-900">{disp.atleta_nome}</td>
                    <td className="py-3 px-4 font-mono">{formatPhone(disp.numero_destino)}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 capitalize">
                        {disp.tipo_lembrete.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{new Date(disp.enviado_em).toLocaleString('pt-BR')}</td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Entregue
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal QR Code */}
      {showQrCodeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4">
            <h2 className="font-bold text-base text-slate-900">Pareamento WhatsApp</h2>
            <p className="text-xs text-slate-500">
              Abra o WhatsApp no celular com o número <strong>11 95304-7051</strong>, vá em Aparelhos Conectados e aponte a câmera:
            </p>

            <div className="w-48 h-48 mx-auto bg-slate-100 rounded-xl p-3 border-2 border-dashed border-emerald-500 flex items-center justify-center">
              <QrCode className="w-36 h-36 text-slate-800" />
            </div>

            <div className="p-2.5 bg-emerald-50 rounded-xl text-[11px] text-emerald-800 font-semibold">
              ✓ Conexão criptografada ponta-a-ponta
            </div>

            <button
              onClick={() => setShowQrCodeModal(false)}
              className="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
