'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Atleta } from '@/types';
import { 
  X, 
  Download, 
  Copy, 
  Check, 
  MessageSquare, 
  Sparkles, 
  Waves, 
  Award,
  Camera,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Quote
} from 'lucide-react';
import { formatPhone, sortearFraseAguasAbertas } from '@/lib/utils';
import { DataService } from '@/lib/storage';

interface AthleteCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  atleta: Atleta | null;
  athleteIndex?: number;
}

export function AthleteCardModal({
  isOpen,
  onClose,
  atleta,
}: AthleteCardModalProps) {
  const [frase, setFrase] = useState('');
  const [fotoAtleta, setFotoAtleta] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [clipboardStatus, setClipboardStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sorteia uma frase de águas abertas a cada abertura de card
  useEffect(() => {
    if (isOpen) {
      setFrase(sortearFraseAguasAbertas());
      setFotoAtleta(null); // Reseta a foto temporária a cada novo card
      setClipboardStatus(null);
    }
  }, [isOpen, atleta?.id]);

  if (!isOpen || !atleta) return null;

  // Matrícula fixa e permanente do atleta
  const matricula = `#ZM-${String(atleta.matricula || 1).padStart(3, '0')}`;

  // Iniciais do Atleta (fallback caso não haja foto)
  const initials = atleta.nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase();

  const cleanPhone = atleta.whatsapp.replace(/\D/g, '');

  const whatsappCaption = `🌊 *CREDENCIAL OFICIAL — ASSESSORIA ZEZÉ MOREIRA* 🏊‍♂️\n\n*${atleta.nome}*\n✨ *Sou Atleta da Assessoria Zezé Moreira*\n🪪 *Credencial Oficial:* ${matricula}\n\n💬 _"${frase}"_\n\nCoordenação Técnica • André Gianotti\n#ZezéMoreira #ÁguasAbertas #Natação #TeamZezéMoreira`;

  // Manipulador de upload de foto do atleta (HTML5 FileReader local)
  const handleFotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione um arquivo de imagem válido (JPG, PNG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setFotoAtleta(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoverFoto = () => {
    setFotoAtleta(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSortearNovaFrase = () => {
    setFrase(sortearFraseAguasAbertas(frase));
  };

  // Helper para carregar imagens de forma assíncrona para o Canvas
  const carregarImagem = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  };

  // Helper para desenhar retângulos com cantos arredondados no Canvas
  const roundRect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // Renderizador em Canvas em Alta Resolução (1080 x 1350 px — Proporção Feed Instagram 4:5 Perfeitamente Balanceada)
  const renderCardToCanvas = async (): Promise<HTMLCanvasElement> => {
    const width = 1080;
    const height = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    // 1. Fundo Oceânico Profundo com Gradiente Nobre
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#020617'); // slate-950
    gradient.addColorStop(0.2, '#082f49'); // sky-950
    gradient.addColorStop(0.55, '#075985'); // sky-800
    gradient.addColorStop(0.85, '#0369a1'); // sky-700
    gradient.addColorStop(1, '#0e7490'); // cyan-700
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Efeitos de iluminação radial central
    const radialGlow = ctx.createRadialGradient(width / 2, 540, 60, width / 2, 540, 560);
    radialGlow.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
    radialGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radialGlow;
    ctx.fillRect(0, 0, width, height);

    // Moldura decorativa dupla com acabamento náutico
    ctx.strokeStyle = '#38bdf8'; // sky-400
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, width - 72, height - 72);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 48, width - 96, height - 96);

    // Cantos decorativos nos 4 cantos
    const cornerSize = 25;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(36, 36 + cornerSize);
    ctx.lineTo(36, 36);
    ctx.lineTo(36 + cornerSize, 36);
    ctx.stroke();
    // Top-right
    ctx.beginPath();
    ctx.moveTo(width - 36 - cornerSize, 36);
    ctx.lineTo(width - 36, 36);
    ctx.lineTo(width - 36, 36 + cornerSize);
    ctx.stroke();
    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(36, height - 36 - cornerSize);
    ctx.lineTo(36, height - 36);
    ctx.lineTo(36 + cornerSize, height - 36);
    ctx.stroke();
    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(width - 36 - cornerSize, height - 36);
    ctx.lineTo(width - 36, height - 36);
    ctx.lineTo(width - 36, height - 36 - cornerSize);
    ctx.stroke();

    // 2. Logo Oficial "Team Zezé Moreira" com Maior Ênfase e Proporção Equilibrada
    const logoRadius = 90;
    const logoCenterY = 150;
    try {
      const logoImg = await carregarImagem('/images/logo_zeze_moreira.jpg');

      ctx.save();
      // Sombra e fundo escuro
      ctx.beginPath();
      ctx.arc(width / 2, logoCenterY, logoRadius + 8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.fill();

      // Anel dourado duplo com as cores das estrelas da assessoria
      ctx.strokeStyle = '#fbbf24'; // Dourado
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(width / 2, logoCenterY, logoRadius + 3, 0, Math.PI * 2);
      ctx.strokeStyle = '#38bdf8'; // Ciano
      ctx.lineWidth = 2;
      ctx.stroke();

      // Recorte circular do logo oficial
      ctx.beginPath();
      ctx.arc(width / 2, logoCenterY, logoRadius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        logoImg,
        width / 2 - logoRadius,
        logoCenterY - logoRadius,
        logoRadius * 2,
        logoRadius * 2
      );
      ctx.restore();
    } catch {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ZEZÉ MOREIRA', width / 2, logoCenterY);
    }

    // 3. Cabeçalho Institucional (com espaçamento arejado e nobre abaixo do logo)
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ASSESSORIA ESPORTIVA ZEZÉ MOREIRA', width / 2, 315);

    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('TREINOS EM ÁGUAS ABERTAS • NATAÇÃO • PERFORMANCE', width / 2, 352);

    // 4. Selo de Credencial Oficial
    const credW = 420;
    const credH = 42;
    const credX = width / 2 - credW / 2;
    const credY = 384;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(credX, credY, credW, credH);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(credX, credY, credW, credH);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`CREDENCIAL OFICIAL ${matricula}`, width / 2, credY + 21);

    // 5. Foto do Atleta ou Iniciais no Círculo Central
    const avatarY = 550;
    const avatarRadius = 112; // 224px de diâmetro

    if (fotoAtleta) {
      try {
        const userImg = await carregarImagem(fotoAtleta);
        ctx.save();
        ctx.beginPath();
        ctx.arc(width / 2, avatarY, avatarRadius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        // Desenha imagem mantendo proporção centralizada
        const minDim = Math.min(userImg.width, userImg.height);
        const sx = (userImg.width - minDim) / 2;
        const sy = (userImg.height - minDim) / 2;
        ctx.drawImage(
          userImg,
          sx,
          sy,
          minDim,
          minDim,
          width / 2 - avatarRadius,
          avatarY - avatarRadius,
          avatarRadius * 2,
          avatarRadius * 2
        );
        ctx.restore();

        // Borda dupla em volta da foto
        ctx.beginPath();
        ctx.arc(width / 2, avatarY, avatarRadius + 4, 0, Math.PI * 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(width / 2, avatarY, avatarRadius + 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } catch {
        desenharAvatarIniciais(ctx, width, avatarY, avatarRadius, initials);
      }
    } else {
      desenharAvatarIniciais(ctx, width, avatarY, avatarRadius, initials);
    }

    // 6. Nome do Atleta em Grande Destaque
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(atleta.nome, width / 2, 705);

    // 7. Selo de Pertencimento: "SOU ATLETA DA ASSESSORIA ZEZÉ MOREIRA"
    const badgeW = 620;
    const badgeH = 50;
    const badgeX = width / 2 - badgeW / 2;
    const badgeY = 745;

    roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 14);
    const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY + badgeH);
    badgeGrad.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
    badgeGrad.addColorStop(1, 'rgba(6, 182, 212, 0.3)');
    ctx.fillStyle = badgeGrad;
    ctx.fill();

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('⭐ SOU ATLETA DA ASSESSORIA ZEZÉ MOREIRA ⭐', width / 2, badgeY + 25);

    // 8. Box Nobre da Frase Motivacional (Preenche harmoniosamente a metade inferior)
    const quoteBoxW = 880;
    const quoteBoxH = 240;
    const quoteBoxX = width / 2 - quoteBoxW / 2;
    const quoteBoxY = 830;

    roundRect(ctx, quoteBoxX, quoteBoxY, quoteBoxW, quoteBoxH, 24);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Aspas decorativas translúcidas no topo do box
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.font = 'bold 70px Georgia, serif';
    ctx.fillText('“', quoteBoxX + 60, quoteBoxY + 55);

    // Texto da Frase Motivacional quebrado em linhas elegantes
    ctx.fillStyle = '#f0f9ff';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const words = `"${frase}"`.split(' ');
    let line = '';
    const lines: string[] = [];
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > 760 && n > 0) {
        lines.push(line.trim());
        line = words[n] + ' ';
      } else {
        line = testLine;
      }
    }
    lines.push(line.trim());

    // Centraliza verticalmente as linhas dentro do quote box
    const lineHeight = 42;
    const totalTextHeight = lines.length * lineHeight;
    const startY = quoteBoxY + (quoteBoxH - totalTextHeight) / 2 + lineHeight / 2;

    lines.forEach((l, idx) => {
      ctx.fillText(l, width / 2, startY + idx * lineHeight);
    });

    // 9. Linha Divisória de Estilo Náutico
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 280, 1105);
    ctx.lineTo(width / 2 + 280, 1105);
    ctx.stroke();

    // 10. Rodapé Oficial de Autoria & Coordenação
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('COORDENAÇÃO TÉCNICA • ANDRÉ GIANOTTI', width / 2, 1150);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px sans-serif';
    ctx.fillText('Assessoria Esportiva Zezé Moreira • Treinamento em Águas Abertas', width / 2, 1190);

    // Selo discreto de autenticidade no rodapé
    ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.font = '12px monospace';
    ctx.fillText(`AUTENTICAÇÃO OFICIAL • ${matricula} • 2026/2027`, width / 2, 1228);

    return canvas;
  };

  // Helper para desenhar as iniciais
  const desenharAvatarIniciais = (
    ctx: CanvasRenderingContext2D,
    width: number,
    avatarY: number,
    avatarRadius: number,
    initials: string
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(width / 2, avatarY, avatarRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#020617';
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(width / 2, avatarY, avatarRadius + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, width / 2, avatarY + 4);
    ctx.restore();
  };

  // 1. Download do Arquivo PNG em Alta Resolução (1080 x 1350)
  const handleDownloadImage = async () => {
    setIsProcessing(true);
    try {
      const canvas = await renderCardToCanvas();
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `card_instagram_${atleta.nome.toLowerCase().replace(/\s+/g, '_')}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Erro ao baixar imagem:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // 2. Copiar Card como Imagem para Clipboard e Abrir WhatsApp
  const handleCopyAndOpenWhatsApp = async () => {
    setIsProcessing(true);
    setClipboardStatus('Processando imagem em alta resolução...');
    try {
      const canvas = await renderCardToCanvas();

      canvas.toBlob(async (blob) => {
        if (!blob) {
          abrirWhatsAppLink();
          setIsProcessing(false);
          return;
        }

        let shared = false;

        // Tenta compartilhamento nativo em smartphones/tablets
        if (navigator.canShare && navigator.canShare({ files: [new File([blob], 'card.png', { type: 'image/png' })] })) {
          try {
            await navigator.share({
              files: [new File([blob], 'card_zeze_moreira.png', { type: 'image/png' })],
              title: `Credencial ${atleta.nome}`,
              text: whatsappCaption,
            });
            shared = true;
            setClipboardStatus('Compartilhado com sucesso!');
          } catch {
            // Se usuário cancelou o share nativo, segue para clipboard
          }
        }

        if (!shared) {
          try {
            await navigator.clipboard.write([
              new ClipboardItem({ 'image/png': blob })
            ]);
            setClipboardStatus('📸 Card copiado como imagem! Pressione Ctrl+V no WhatsApp.');
          } catch (e) {
            console.warn('Clipboard write image falhou, copiando texto:', e);
            navigator.clipboard.writeText(whatsappCaption);
            setClipboardStatus('Texto copiado! Pressione Ctrl+V no WhatsApp.');
          }

          abrirWhatsAppLink();
        }

        setIsProcessing(false);
        setTimeout(() => setClipboardStatus(null), 5000);
      }, 'image/png');
    } catch (err) {
      console.error(err);
      abrirWhatsAppLink();
      setIsProcessing(false);
    }
  };

  const abrirWhatsAppLink = () => {
    const encoded = encodeURIComponent(whatsappCaption);
    window.open(`https://wa.me/55${cleanPhone}?text=${encoded}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-4">
        {/* Top Modal Bar */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Waves className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="font-bold text-sm tracking-wide">Ficha & Credencial do Atleta — Feed Instagram (4:5)</h2>
              <p className="text-[11px] text-cyan-300">Layout balanceado com destaque oficial para publicação e WhatsApp</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Split Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* LADO ESQUERDO: Card Visual Estilizado (Live Preview Proporção 4:5 Feed Instagram Perfeitamente Distribuído) */}
          <div className="md:col-span-6 flex flex-col items-center">
            <div
              className="w-full max-w-[360px] aspect-[4/5] rounded-3xl p-5 bg-gradient-to-br from-slate-950 via-sky-950 to-cyan-900 text-white shadow-2xl border-2 border-cyan-500/40 relative overflow-hidden flex flex-col justify-between"
            >
              {/* Efeitos circulares de iluminação */}
              <div className="absolute -right-10 -bottom-10 w-52 h-52 bg-cyan-500/15 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute -left-10 -top-10 w-52 h-52 bg-emerald-500/15 rounded-full blur-2xl pointer-events-none" />

              {/* Topo do Card com Logo Oficial em Destaque Equilibrado */}
              <div className="text-center space-y-1.5 shrink-0">
                {/* Logo Oficial com Anel Dourado e Ciano */}
                <div className="relative inline-block mx-auto mb-2">
                  <div className="w-[66px] h-[66px] rounded-full bg-slate-950 p-0.5 border-2 border-amber-400 shadow-xl shadow-cyan-950/60 mx-auto overflow-hidden">
                    <img
                      src="/images/logo_zeze_moreira.jpg"
                      alt="Logo Oficial Team Zezé Moreira"
                      className="w-full h-full rounded-full object-cover block"
                    />
                  </div>
                </div>

                <div className="pt-1.5">
                  <h3 className="font-black text-[11px] tracking-wider text-white uppercase leading-tight">
                    Assessoria Esportiva Zezé Moreira
                  </h3>
                  <p className="text-[9px] text-cyan-300 uppercase tracking-widest font-semibold mt-0.5">
                    Treinos em Águas Abertas • Natação
                  </p>
                </div>

                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-950/80 text-cyan-300 border border-cyan-400/40 font-mono shadow-sm">
                    CREDENCIAL OFICIAL {matricula}
                  </span>
                </div>
              </div>

              {/* Bloco Central: Foto do Atleta + Nome + Selo */}
              <div className="text-center space-y-1.5 my-auto shrink-0">
                {/* Avatar (Foto ou Iniciais) */}
                <div className="w-[84px] h-[84px] rounded-full mx-auto bg-gradient-to-tr from-cyan-500 via-sky-400 to-emerald-400 p-0.5 shadow-xl shadow-cyan-950/70 relative overflow-hidden">
                  {fotoAtleta ? (
                    <img
                      src={fotoAtleta}
                      alt={atleta.nome}
                      className="w-full h-full rounded-full object-cover block"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center font-black text-2xl text-cyan-300 tracking-wider">
                      {initials}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="font-extrabold text-sm md:text-base text-white tracking-wide leading-tight">
                    {atleta.nome}
                  </h4>
                  {/* Badge Oficial: Sou Atleta da Assessoria Zezé Moreira */}
                  <div className="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-gradient-to-r from-emerald-500/25 to-cyan-500/25 text-emerald-300 border border-emerald-400/40 mt-1 shadow-sm">
                    ⭐ Sou Atleta da Assessoria Zezé Moreira
                  </div>
                </div>
              </div>

              {/* Bloco Inferior: Box Translúcido da Frase Motivacional + Rodapé Oficial */}
              <div className="space-y-1.5 shrink-0">
                {/* Box da Frase com Aspas Estilizadas */}
                <div className="p-2.5 bg-slate-950/60 border border-cyan-500/30 rounded-xl relative text-center">
                  <p className="text-[10px] text-cyan-100 italic leading-snug px-1 line-clamp-3">
                    &ldquo;{frase}&rdquo;
                  </p>
                </div>

                {/* Rodapé Oficial da Assessoria */}
                <div className="text-center space-y-0.5 pt-1 border-t border-cyan-800/40">
                  <p className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">
                    Coordenação Técnica • André Gianotti
                  </p>
                  <p className="text-[8px] text-slate-400 font-medium">
                    Assessoria Esportiva Zezé Moreira • Treinamento em Águas Abertas
                  </p>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mt-2 text-center font-medium">
              Layout nobre 4:5 (1080 x 1350px) para o Feed do Instagram
            </p>
          </div>

          {/* LADO DIREITO: Controles de Customização e Envio */}
          <div className="md:col-span-6 space-y-4">
            {/* Feedback de Clipboard / Cópia */}
            {clipboardStatus && (
              <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-xl text-xs text-cyan-900 font-semibold flex items-center gap-2 animate-in fade-in duration-200">
                <CheckCircle2 className="w-4 h-4 text-cyan-600 shrink-0" />
                <span>{clipboardStatus}</span>
              </div>
            )}

            {/* Painel de Foto do Atleta (Upload Opcional) */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
              <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-600" />
                Foto do Atleta (Opcional para o Card):
              </label>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFotoUpload}
                accept="image/*"
                className="hidden"
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-cyan-600" />
                  {fotoAtleta ? 'Trocar Foto do Atleta' : 'Carregar Foto do Atleta'}
                </button>

                {fotoAtleta && (
                  <button
                    type="button"
                    onClick={handleRemoverFoto}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    title="Remover foto e voltar para as iniciais"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remover</span>
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-500">
                A foto é ajustada automaticamente no círculo central com alta nitidez.
              </p>
            </div>

            {/* Edição e Sorteio da Frase Motivacional */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                  Frase Motivacional (Águas Abertas):
                </label>
                <button
                  type="button"
                  onClick={handleSortearNovaFrase}
                  className="text-[11px] font-bold text-cyan-700 hover:text-cyan-900 flex items-center gap-1 hover:underline cursor-pointer"
                  title="Sortear outra frase de águas abertas"
                >
                  <RefreshCw className="w-3 h-3" />
                  Sortear Outra Frase
                </button>
              </div>

              <textarea
                rows={3}
                value={frase}
                onChange={(e) => setFrase(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-cyan-500 outline-none leading-relaxed"
                placeholder="Digite ou edite a frase de superação..."
              />
            </div>

            {/* Atleta Destinatário */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Atleta Destinatário</span>
                <strong className="text-slate-900">{atleta.nome}</strong>
              </div>
              <span className="font-mono font-bold text-emerald-700">{formatPhone(atleta.whatsapp)}</span>
            </div>

            {/* Bloco de Ações de Envio e Download */}
            <div className="space-y-2.5 pt-1">
              {/* Botão Principal: Copiar Card como Imagem e Abrir WhatsApp */}
              <button
                onClick={handleCopyAndOpenWhatsApp}
                disabled={isProcessing}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-2xl text-xs font-bold shadow-lg shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{isProcessing ? 'Gerando Card...' : 'Copiar Card (Imagem 4:5) & Abrir WhatsApp'}</span>
              </button>

              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 flex items-center gap-2">
                <span className="text-base">👉</span>
                <span>
                  O Card já vai para o seu <strong>Ctrl + V</strong>. Na tela do WhatsApp, basta pressionar <strong>Ctrl + V</strong> para enviar o post pronto!
                </span>
              </div>

              {/* Botões Auxiliares */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={handleDownloadImage}
                  disabled={isProcessing}
                  className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  {isProcessing ? 'Gerando...' : 'Baixar Imagem (PNG 1080x1350)'}
                </button>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(whatsappCaption);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Legenda Copiada!' : 'Copiar Legenda'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
