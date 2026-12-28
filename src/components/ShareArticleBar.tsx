'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Share2, Check, Copy, MessageCircle, ExternalLink, X } from 'lucide-react';

interface ShareArticleBarProps {
  title: string;
  excerpt?: string;
  path: string;
  variant?: 'compact' | 'full';
}

export default function ShareArticleBar({
  title,
  excerpt,
  path,
  variant = 'full',
}: ShareArticleBarProps) {
  const [copied, setCopied] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [shareUrl, setShareUrl] = useState(path);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    if (typeof window !== 'undefined') {
      setShareUrl(`${window.location.origin}${path}`);
    } else {
      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || 'https://yasmin-sigma.vercel.app';
      setShareUrl(`${baseUrl}${path}`);
    }
  }, [path]);

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  const getCurrentShareUrl = () => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}${path}`;
    }
    return shareUrl;
  };

  const handleCopy = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const url = getCurrentShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Salin tautan berita berikut:', url);
    }
  };

  const handleNativeShare = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const url = getCurrentShareUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: excerpt || title,
          url,
        });
        setIsModalOpen(false);
      } catch {
        // Pengguna membatalkan dialog share native
      }
    } else {
      await handleCopy(e);
    }
  };

  const openShareTarget = (platform: 'whatsapp' | 'facebook' | 'x', e: React.MouseEvent) => {
    e.stopPropagation();
    const url = getCurrentShareUrl();
    const encodedUrl = encodeURIComponent(url);
    const encodedText = encodeURIComponent(`${title}\n\nBaca selengkapnya: `);

    let targetUrl = '';
    if (platform === 'whatsapp') {
      targetUrl = `https://wa.me/?text=${encodedText}${encodedUrl}`;
    } else if (platform === 'facebook') {
      targetUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
    } else {
      targetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodedUrl}`;
    }

    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    setIsModalOpen(false);
  };

  if (variant === 'compact') {
    return (
      <div className="inline-block" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 transition-colors bg-white"
          title="Bagikan Berita"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Bagikan</span>
        </button>

        {isModalOpen && typeof document !== 'undefined' && createPortal(
          <div
            onClick={(e) => {
              e.stopPropagation();
              setIsModalOpen(false);
            }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-5 text-left"
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                    Bagikan Rilis & Berita
                  </span>
                  <h4 className="text-sm font-extrabold text-slate-900 line-clamp-2 mt-0.5">
                    {title}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex-shrink-0"
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Kotak Salin Tautan */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-600 block">Tautan Berita</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    className="flex-1 px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`px-3.5 py-2 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition-colors flex-shrink-0 ${
                      copied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Tombol Kanal Sosial Media */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-600 block">
                  Bagikan Langsung ke
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={(e) => openShareTarget('whatsapp', e)}
                    className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => openShareTarget('facebook', e)}
                    className="py-2.5 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Facebook</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => openShareTarget('x', e)}
                    className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>X / Twitter</span>
                  </button>
                </div>

                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Bagikan via Aplikasi Perangkat</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={(e) => openShareTarget('whatsapp', e)}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-sm"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        <span>WhatsApp</span>
      </button>

      <button
        type="button"
        onClick={(e) => openShareTarget('facebook', e)}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs transition-colors shadow-sm"
      >
        <ExternalLink className="w-3.5 h-3.5" />
        <span>Facebook</span>
      </button>

      <button
        type="button"
        onClick={(e) => openShareTarget('x', e)}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors shadow-sm"
      >
        <ExternalLink className="w-3.5 h-3.5" />
        <span>X</span>
      </button>

      <button
        type="button"
        onClick={handleCopy}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold text-xs border transition-colors ${
          copied
            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
            : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
        }`}
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>Tautan Tersalin</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5 text-slate-500" />
            <span>Salin Link</span>
          </>
        )}
      </button>

      {canNativeShare && (
        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200 transition-colors"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Lainnya</span>
        </button>
      )}
    </div>
  );
}
