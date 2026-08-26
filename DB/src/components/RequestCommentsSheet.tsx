import React, { useState, useEffect, useMemo } from 'react';
import { X, Send, Trash2, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserAvatar } from './UserAvatar';
import { formatRelativeTime } from '../utils/dateUtils';
import type { MovieRequest } from '../types/auth';

interface RequestCommentsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  request: MovieRequest | null;
}

/**
 * İstek yorumları alt sheet (mobilde) / modal (PC'de).
 * Sadece kendi yorumunu silebilirsin, admin herkesinkini silebilir.
 */
export const RequestCommentsSheet: React.FC<RequestCommentsSheetProps> = ({
  isOpen,
  onClose,
  request
}) => {
  const { currentUser, isAdmin, requestComments, addRequestComment, deleteRequestComment, openAuthModal } = useAuth();
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      setInput('');
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [isOpen]);

  const comments = useMemo(() => {
    if (!request) return [];
    return requestComments
      .filter((c) => c.requestId === request.id)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [requestComments, request]);

  if (!isOpen || !request) return null;

  const handleSend = async () => {
    if (!currentUser) {
      openAuthModal('login');
      return;
    }
    if (!input.trim()) return;
    setIsSending(true);
    try {
      const res = await addRequestComment(request.id, input.trim());
      if (res.success) setInput('');
    } finally {
      setIsSending(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    await deleteRequestComment(commentId);
  };

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-md bg-[#0d0f17] border border-white/15 shadow-2xl flex flex-col
          h-[85dvh] sm:h-auto sm:max-h-[80vh]
          rounded-t-3xl sm:rounded-3xl
          overflow-hidden
          animate-in slide-in-from-bottom-4 sm:zoom-in-95 sm:slide-in-from-bottom-0 duration-200
          pb-[env(safe-area-inset-bottom)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0">
              <MessageSquare className="w-4 h-4 text-red-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-white truncate">Yorumlar</h3>
              <p className="text-[10px] text-gray-400 truncate">{request.title} • {comments.length} yorum</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer flex-shrink-0"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Yorum listesi */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar">
          {comments.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-gray-500">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white">Henüz yorum yok</h4>
              <p className="text-[11px] text-gray-400">İlk yorumu sen yap! ✨</p>
            </div>
          ) : (
            <div className="p-3 sm:p-4 space-y-2">
              {comments.map((c) => {
                const isAuthor = currentUser?.uid === c.user.uid;
                const canDelete = isAuthor || isAdmin;
                const isExpanded = expanded[c.id];
                const isLong = c.content.length > 150;
                return (
                  <div
                    key={c.id}
                    className="p-2.5 sm:p-3 rounded-2xl bg-black/40 border border-white/5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <UserAvatar avatar={c.user.avatar} size="xs" />
                        <span className="text-[11px] font-bold text-white truncate">{c.user.name}</span>
                        <span className="text-[10px] text-gray-500 flex-shrink-0">{formatRelativeTime(c.timestamp)}</span>
                      </div>
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="p-1 rounded-full text-gray-500 hover:text-red-400 hover:bg-white/5 transition-colors flex-shrink-0"
                          title="Yorumu Sil"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-200 leading-relaxed break-words whitespace-pre-wrap">
                      {isLong && !isExpanded ? `${c.content.slice(0, 150)}…` : c.content}
                    </p>
                    {isLong && (
                      <button
                        onClick={() => setExpanded((p) => ({ ...p, [c.id]: !p[c.id] }))}
                        className="text-[10px] text-red-400 hover:text-red-300 font-bold flex items-center gap-0.5"
                      >
                        {isExpanded ? (
                          <>Daha az <ChevronUp className="w-3 h-3" /></>
                        ) : (
                          <>Devamını gör <ChevronDown className="w-3 h-3" /></>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-3 sm:p-3.5 border-t border-white/10 bg-[#0d0f17] flex-shrink-0">
          {!currentUser ? (
            <button
              onClick={() => openAuthModal('login')}
              className="w-full py-2.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              Yorum yapmak için giriş yap
            </button>
          ) : (
            <div className="flex gap-2 items-center">
              <input
                type="text"
                placeholder="Yorum yaz..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                maxLength={500}
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-full bg-black/60 border border-white/15 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500/50"
              />
              <button
                onClick={handleSend}
                disabled={isSending || !input.trim()}
                className="p-2.5 rounded-full bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-all cursor-pointer flex-shrink-0"
                title="Gönder"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
