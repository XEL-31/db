import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  Share2,
  Send,
  MessageCircle,
  Globe
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getImageUrl } from '../services/api';

export const ShareModal: React.FC = () => {
  const { shareModalData, closeShareModal, showToast } = useApp();
  const [copied, setCopied] = useState(false);

  // Lock body scroll when share modal is open
  useEffect(() => {
    if (shareModalData) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [shareModalData]);

  if (!shareModalData) return null;

  const { title, url, poster_path, overview } = shareModalData;

  const copyToClipboard = () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(() => {
          setCopied(true);
          showToast('Bağlantı kopyalandı! 📋', 'success');
          setTimeout(() => setCopied(false), 2500);
        }).catch(() => fallbackCopy());
      } else {
        fallbackCopy();
      }
    } catch {
      fallbackCopy();
    }
  };

  const fallbackCopy = () => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = url;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      textArea.remove();
      setCopied(true);
      showToast('Bağlantı kopyalandı! 📋', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('Bağlantı kopyalanamadı, lütfen manuel kopyalayın.', 'warning');
    }
  };

  const shareText = `DUBLAJBOX'ta "${title}" filmini 1080p Türkçe Dublaj izle!`;

  const shareLinks = [
    {
      name: 'WhatsApp',
      icon: MessageCircle,
      color: 'bg-emerald-600 hover:bg-emerald-500 text-white',
      url: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${url}`)}`
    },
    {
      name: 'Telegram',
      icon: Send,
      color: 'bg-sky-600 hover:bg-sky-500 text-white',
      url: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`
    },
    {
      name: 'X / Twitter',
      icon: Globe,
      color: 'bg-neutral-800 hover:bg-neutral-700 text-white border border-white/10',
      url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`
    },
    {
      name: 'Facebook',
      icon: Globe,
      color: 'bg-blue-600 hover:bg-blue-500 text-white',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
    }
  ];

  const handleNativeShare = () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      navigator.share({
        title: `${title} - DUBLAJBOX`,
        text: shareText,
        url: url
      }).catch(() => {});
    } else {
      copyToClipboard();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md glass-panel bg-[#0e1017] rounded-3xl border border-white/10 shadow-2xl p-5 sm:p-6 space-y-5 my-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30">
              <Share2 className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-white">
              Arkadaşlarınla Paylaş
            </h3>
          </div>
          <button
            onClick={closeShareModal}
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media Preview Card */}
        <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/5 border border-white/10">
          {poster_path && (
            <img
              src={getImageUrl(poster_path, 'w300')}
              alt={title}
              className="w-12 h-16 object-cover rounded-xl shadow flex-shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-white truncate">
              {title}
            </h4>
            <p className="text-[11px] text-red-400 font-semibold mt-0.5">
              1080p Full HD • Türkçe Dublaj
            </p>
            {overview && (
              <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5">
                {overview}
              </p>
            )}
          </div>
        </div>

        {/* 1-Click Copy Link Box */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-300">
            Doğrudan İzleme Bağlantısı
          </label>
          <div className="flex items-center gap-2 p-1.5 rounded-xl bg-black/60 border border-white/10">
            <input
              type="text"
              readOnly
              value={url}
              className="w-full bg-transparent text-xs text-gray-300 px-2 focus:outline-none truncate font-mono select-all"
            />
            <button
              onClick={copyToClipboard}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex-shrink-0 shadow-md ${
                copied
                  ? 'bg-emerald-600 text-white shadow-emerald-900/50'
                  : 'bg-red-600 hover:bg-red-500 text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Kopyala</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Social Share Buttons */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-gray-300">
            Sosyal Medya & Mesajlaşma
          </label>
          <div className="grid grid-cols-2 gap-2">
            {shareLinks.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.name}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer shadow ${link.color}`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{link.name}</span>
                </a>
              );
            })}
          </div>
        </div>

        {/* Native Mobile Share if available */}
        {typeof navigator !== 'undefined' && 'share' in navigator && (
          <button
            onClick={handleNativeShare}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-2 border border-white/10 transition-all cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-red-400" />
            <span>Telefon Menüsüyle Paylaş</span>
          </button>
        )}

      </div>
    </div>
  );
};
