import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { QRCodeSVG } from 'qrcode.react';
import {
  LayoutGrid, Monitor, Megaphone, Film, DollarSign, BarChart2,
  HelpCircle, Settings, LogOut, Plus, Trash2, Edit2, Play,
  Bell, UploadCloud, Check
} from 'lucide-react';

// Paletas de cores idênticas à seção 4 da imagem
const COLOR_THEMES = {
  classic: {
    name: 'Clássico',
    swatches: ['#1E3A5F', '#0F172A', '#E2E8F0'],
    bg: '#132238',
    headerBg: '#F8FAFC',
    headerText: '#0F172A',
    accent: '#F59E0B',
    tickerBg: '#FBBF24',
    tickerText: '#0F172A',
  },
  vibrant: {
    name: 'Vibrante',
    swatches: ['#EC4899', '#8B5CF6', '#F97316'],
    bg: '#2E1065',
    headerBg: '#EC4899',
    headerText: '#FFFFFF',
    accent: '#FDE047',
    tickerBg: '#F97316',
    tickerText: '#FFFFFF',
  },
  elegant: {
    name: 'Elegante',
    swatches: ['#18181B', '#D4AF37', '#F4F4F5'],
    bg: '#09090B',
    headerBg: '#18181B',
    headerText: '#D4AF37',
    accent: '#D4AF37',
    tickerBg: '#D4AF37',
    tickerText: '#09090B',
  },
  pastel: {
    name: 'Pastel',
    swatches: ['#93C5FD', '#FDE68A', '#FBCFE8'],
    bg: '#1E293B',
    headerBg: '#E0F2FE',
    headerText: '#0369A1',
    accent: '#FDE68A',
    tickerBg: '#FBCFE8',
    tickerText: '#831843',
  },
};

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [billboardId, setBillboardId] = useState(null);
  const [videos, setVideos] = useState([]);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);

  // Estado principal da configuração (sincronizado com o Preview e Supabase)
  const [config, setConfig] = useState({
    ticker_text: 'OFERTA IMPERDÍVEL: ATÉ 50% DE DESCONTO EM TODA A LOJA!',
    ticker_speed: 50,
    ticker_direction: 'ltr',
    qr_link: 'https://site.com/promo',
    show_social_icons: true,
    social_icons: ['whatsapp', 'instagram'],
    color_scheme: 'classic',
    header_text: 'CONNECTMEDIA DIGITAL BILLBOARD',
    promo_text: 'GRANDES OFERTAS DE VERÃO',
    footer_text: 'Siga-nos: @connectmedia_dooh | Acesse nosso site!',
  });

  // Carrega dados iniciais do Supabase
  useEffect(() => {
    fetchBillboardData();
  }, []);

  async function fetchBillboardData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    // Busca a primeira tela do usuário (ou a primeira disponível para testes)
    let query = supabase.from('billboard_configs').select('*').limit(1);
    if (user) query = query.eq('user_id', user.id);

    const { data: configs } = await query;
    if (configs && configs.length > 0) {
      const current = configs[0];
      setBillboardId(current.id);
      setConfig({
        ticker_text: current.ticker_text,
        ticker_speed: current.ticker_speed,
        ticker_direction: current.ticker_direction,
        qr_link: current.qr_link,
        show_social_icons: current.show_social_icons,
        social_icons: current.social_icons || ['whatsapp', 'instagram'],
        color_scheme: current.color_scheme,
        header_text: current.header_text,
        promo_text: current.promo_text,
        footer_text: current.footer_text,
      });

      // Busca playlist de vídeos
      const { data: videoList } = await supabase
        .from('billboard_videos')
        .select('*')
        .eq('billboard_id', current.id)
        .order('order_index', { ascending: true });

      if (videoList) setVideos(videoList);
    }
    setLoading(false);
  }

  // Salva alterações e dispara o comando Realtime para o Player
  async function handleSave() {
    if (!billboardId) return alert('Nenhuma tela vinculada.');
    setSaving(true);

    const { error } = await supabase
      .from('billboard_configs')
      .update({
        ...config,
        updated_at: new Date().toISOString(),
      })
      .eq('id', billboardId);

    setSaving(false);
    if (error) {
      alert('Erro ao salvar: ' + error.message);
    } else {
      alert('Alterações enviadas para o outdoor em tempo real!');
    }
  }

  // Upload de vídeo MP4 para o Supabase Storage
  async function handleVideoUpload(e) {
    const file = e.target.files?.[0];
    if (!file || !billboardId) return;

    setUploading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const filePath = `${billboardId}/${Date.now()}_${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from('videos')
      .upload(filePath, file);

    if (uploadError) {
      alert('Erro no upload: ' + uploadError.message);
      setUploading(false);
      return;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('videos')
      .getPublicUrl(filePath);

    const fileSizeMb = (file.size / (1024 * 1024)).toFixed(1);

    const { data: newVideo, error: dbError } = await supabase
      .from('billboard_videos')
      .insert({
        billboard_id: billboardId,
        user_id: user?.id,
        file_name: file.name,
        file_url: publicUrl,
        file_size_mb: fileSizeMb,
        duration_seconds: 15,
        order_index: videos.length,
      })
      .select()
      .single();

    if (!dbError && newVideo) {
      setVideos([...videos, newVideo]);
    }
    setUploading(false);
  }

  // Excluir vídeo
  async function handleDeleteVideo(videoId) {
    await supabase.from('billboard_videos').delete().eq('id', videoId);
    setVideos(videos.filter((v) => v.id !== videoId));
  }

  const currentTheme = COLOR_THEMES[config.color_scheme] || COLOR_THEMES.classic;

  return (
    <div className="flex min-h-screen bg-[#111317] text-gray-200 font-sans">
      {/* =====================================================================
          MENU LATERAL ESQUERDO (SIDEBAR)
      ===================================================================== */}
      <aside className="w-60 bg-[#16191F] border-r border-gray-800 flex flex-col justify-between p-4">
        <div>
          {/* Logo */}
          <div className="flex items-center gap-3 px-2 py-3 mb-6">
            <div className="w-8 h-8 rounded-full border-4 border-sky-400 border-r-transparent flex items-center justify-center" />
            <span className="text-lg font-bold text-white tracking-tight">ConnectMedia</span>
          </div>

          {/* Navegação Principal */}
          <nav className="space-y-1 text-sm">
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#93C5FD] text-slate-950 font-semibold">
              <LayoutGrid size={18} /> Visão Geral
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-400 hover:bg-gray-800/60 hover:text-white">
              <Monitor size={18} /> Outdoors
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-400 hover:bg-gray-800/60 hover:text-white">
              <Megaphone size={18} /> Campanhas
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-400 hover:bg-gray-800/60 hover:text-white">
              <Film size={18} /> Mídias
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-400 hover:bg-gray-800/60 hover:text-white">
              <DollarSign size={18} /> Financeiro
            </a>
            <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-400 hover:bg-gray-800/60 hover:text-white">
              <BarChart2 size={18} /> Relatórios
            </a>
          </nav>
        </div>

        {/* Rodapé da Sidebar */}
        <div className="space-y-1 text-sm border-t border-gray-800 pt-4">
          <a href="#" className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 hover:text-white">
            <HelpCircle size={18} /> Suporte
          </a>
          <a href="#" className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 hover:text-white">
            <Settings size={18} /> Configurações
          </a>
          <button
            onClick={() => supabase.auth.signOut()}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 hover:text-red-400"
          >
            <LogOut size={18} /> Sair
          </button>
        </div>
      </aside>

      {/* =====================================================================
          CONTEÚDO PRINCIPAL
      ===================================================================== */}
      <main className="flex-1 flex flex-col">
        {/* Topbar */}
        <header className="h-16 border-b border-gray-800 px-8 flex items-center justify-between bg-[#14171C]">
          <h1 className="text-xl font-semibold text-white">Personalização e Conteúdo de Tela</h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <img
                src="https://ui-avatars.com"
                alt="Carlos Mendes"
                className="w-8 h-8 rounded-full"
              />
              <span className="text-sm font-medium text-gray-200">Carlos Mendes</span>
            </div>
            <button className="p-2 text-gray-400 hover:text-white relative">
              <Bell size={18} />
              <span className="w-2 h-2 bg-sky-400 rounded-full absolute top-2 right-2" />
            </button>
          </div>
        </header>

        {/* Grid Principal: Controles (Esquerda) + Preview em Tempo Real (Direita) */}
        <div className="p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 flex-1">
          
          {/* COLUNA DE CONTROLES (5 colunas no desktop) */}
          <div className="xl:col-span-5 bg-[#181B22] border border-gray-800 rounded-xl p-5 space-y-6">
            
