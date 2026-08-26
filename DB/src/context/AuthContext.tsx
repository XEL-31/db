import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import confetti from 'canvas-confetti';
import type {
  User,
  BroadcastNotification,
  AnnouncementBarData,
  MovieRequest,
  RequestComment,
  RequestStatus
} from '../types/auth';
import {
  auth,
  db,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  collection,
  onSnapshot,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  fbSignOut,
  onAuthStateChanged,
  initializeFirebase,
  getSavedFirebaseConfig,
  saveFirebaseConfig,
  type FirebaseConfig,
  type FirebaseUser
} from '../services/firebase';
import { formatRelativeTime } from '../utils/dateUtils';

export const ADMIN_UID = '1bBkzWiHqkaGaATnrp4mSU6JPQI2';

interface AuthContextType {
  currentUser: User | null;
  isAdmin: boolean;
  isAuthLoading: boolean;

  // Real Auth Actions
  login: (email: string, password?: string) => Promise<{ success: boolean; message?: string; unverified?: boolean }>;
  register: (email: string, name: string, password: string, avatar: string) => Promise<{ success: boolean; message?: string; emailSent?: boolean }>;
  resendVerificationEmail: () => Promise<{ success: boolean; message?: string }>;
  checkVerificationStatus: () => Promise<{ verified: boolean; message?: string }>;
  logout: () => Promise<void>;
  updateProfile: (name: string, avatar: string) => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; message?: string }>;

  // Pending verification state for UI
  pendingEmail: string | null;

  // Live Announcement Bar (settings/announcement_bar — managed by the external admin panel, READ-ONLY here)
  announcementBar: AnnouncementBarData | null;

  // Real-time Broadcast Notifications (kişiye özel target_uid dahil)
  notifications: BroadcastNotification[];
  visibleNotifications: BroadcastNotification[];
  unreadNotifsCount: number;
  hasNewPersonalNotification: boolean;
  personalNotificationToast: { id: string; title: string; message: string; tag?: string } | null;
  dismissPersonalNotificationToast: () => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  markNotificationsAsRead: () => void;
  clearVisibleNotifications: () => void;
  isNotificationRead: (id: string) => boolean;
  sendBroadcastNotification: (title: string, message: string, tag?: string, type?: 'info' | 'success' | 'warning' | 'alert', targetUid?: string | null) => Promise<{ success: boolean; message?: string }>;
  deleteBroadcastNotification: (id: string) => Promise<{ success: boolean; message?: string }>;

  // İstek Havuzu
  requests: MovieRequest[];
  requestComments: RequestComment[];
  createRequest: (data: {
    tmdb_id: number | null;
    title: string;
    poster_path: string | null;
    year: string;
    media_type: 'movie' | 'tv';
    note?: string;
  }) => Promise<{ success: boolean; message?: string; requestId?: string; existingRequestId?: string }>;
  toggleUpvoteRequest: (requestId: string) => Promise<{ success: boolean; message?: string; voted?: boolean }>;
  addRequestComment: (requestId: string, content: string) => Promise<{ success: boolean; message?: string }>;
  deleteRequestComment: (commentId: string) => Promise<{ success: boolean; message?: string }>;
  getRequestComments: (requestId: string) => RequestComment[];

  // Modals
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'register' | 'verify_email' | 'reset_password';
  openAuthModal: (mode?: 'login' | 'register' | 'verify_email' | 'reset_password') => void;
  closeAuthModal: () => void;

  isProfileModalOpen: boolean;
  openProfileModal: () => void;
  closeProfileModal: () => void;

  // Firebase Config
  firebaseConfig: FirebaseConfig;
  updateFirebaseConfig: (config: FirebaseConfig) => void;
  isFirebaseLive: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  CURRENT_USER_CACHE: 'dublajbox_auth_cache_v8',
  NOTIFICATIONS_CACHE: 'dublajbox_notifs_cache_v3',
  READ_NOTIFS: 'dublajbox_read_notifs_v3',
  TOAST_SHOWN_IDS: 'dublajbox_toast_shown_v1',
  REQUESTS_CACHE: 'dublajbox_requests_cache_v3',
  REQUEST_COMMENTS_CACHE: 'dublajbox_req_comments_v3'
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_CACHE);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseConfig>(getSavedFirebaseConfig);
  const [isFirebaseLive, setIsFirebaseLive] = useState(false);

  // Modals state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'verify_email' | 'reset_password'>('login');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  // Announcement bar state
  const [announcementBar, setAnnouncementBar] = useState<AnnouncementBarData | null>(null);

  // Broadcast notifications state
  const [notifications, setNotifications] = useState<BroadcastNotification[]>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_CACHE);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.READ_NOTIFS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // İstek Havuzu state
  const [requests, setRequests] = useState<MovieRequest[]>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.REQUESTS_CACHE);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [requestComments, setRequestComments] = useState<RequestComment[]>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.REQUEST_COMMENTS_CACHE);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  // Initialize Firebase
  useEffect(() => {
    const fb = initializeFirebase();
    setIsFirebaseLive(fb.isConnected);
  }, [firebaseConfig]);

  // Real-time Firestore Listeners
  useEffect(() => {
    if (!db) return;

    // 1. Notifications Listener
    let unsubNotifs: (() => void) | undefined;
    try {
      unsubNotifs = onSnapshot(collection(db, 'notifications'), (snapshot) => {
        if (!snapshot.empty) {
          const map = new Map<string, BroadcastNotification>();
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const ts = data.timestamp || Date.now();
            map.set(docSnap.id, {
              id: docSnap.id,
              title: data.title || '',
              message: data.message || '',
              tag: data.tag || 'Duyuru',
              type: data.type || 'info',
              target_uid: typeof data.target_uid === 'string' && data.target_uid.trim().length > 0
                ? data.target_uid
                : null,
              createdAt: formatRelativeTime(ts),
              timestamp: ts
            });
          });
          const liveList = Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);
          setNotifications(liveList);
          try {
            localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS_CACHE, JSON.stringify(liveList));
          } catch {}
        } else {
          setNotifications([]);
        }
      });
    } catch {}

    // 2. Announcement Bar Listener
    let unsubAnn: (() => void) | undefined;
    try {
      unsubAnn = onSnapshot(doc(db, 'settings', 'announcement_bar'), (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          let updatedAt: number | undefined;
          try {
            const raw = d.updatedAt;
            if (raw && typeof raw.toMillis === 'function') updatedAt = raw.toMillis();
            else if (raw) updatedAt = new Date(raw).getTime();
          } catch {
            updatedAt = Date.now();
          }
          setAnnouncementBar({
            enabled: Boolean(d.enabled),
            text: String(d.text || ''),
            link: String(d.link || ''),
            color: String(d.color || 'brand'),
            anim: String(d.anim || 'marquee'),
            updatedAt
          });
        } else {
          setAnnouncementBar(null);
        }
      }, () => {
        // Listener transport error: keep the bar hidden rather than breaking the page
      });
    } catch {}

    // 3. İstekler Listener
    let unsubRequests: (() => void) | undefined;
    try {
      unsubRequests = onSnapshot(collection(db, 'requests'), (snapshot) => {
        if (!snapshot.empty) {
          const map = new Map<string, MovieRequest>();
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            map.set(docSnap.id, {
              id: docSnap.id,
              tmdb_id: typeof data.tmdb_id === 'number' ? data.tmdb_id : null,
              title: String(data.title || ''),
              poster_path: data.poster_path || null,
              year: String(data.year || ''),
              media_type: data.media_type === 'tv' ? 'tv' : 'movie',
              note: data.note || '',
              requestedBy: data.requestedBy || { uid: '', name: '', avatar: '' },
              upvotes: Array.isArray(data.upvotes) ? data.upvotes : [],
              status: (data.status as RequestStatus) || 'submitted',
              commentCount: typeof data.commentCount === 'number' ? data.commentCount : 0,
              timestamp: typeof data.timestamp === 'number' ? data.timestamp : Date.now()
            });
          });
          const list = Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);
          setRequests(list);
          try { localStorage.setItem(STORAGE_KEYS.REQUESTS_CACHE, JSON.stringify(list)); } catch {}
        } else {
          setRequests([]);
        }
      });
    } catch {}

    // 4. İstek Yorumları Listener
    let unsubComments: (() => void) | undefined;
    try {
      unsubComments = onSnapshot(collection(db, 'request_comments'), (snapshot) => {
        if (!snapshot.empty) {
          const map = new Map<string, RequestComment>();
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            map.set(docSnap.id, {
              id: docSnap.id,
              requestId: data.requestId,
              user: data.user,
              content: String(data.content || ''),
              timestamp: typeof data.timestamp === 'number' ? data.timestamp : Date.now()
            });
          });
          const list = Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp);
          setRequestComments(list);
          try { localStorage.setItem(STORAGE_KEYS.REQUEST_COMMENTS_CACHE, JSON.stringify(list)); } catch {}
        } else {
          setRequestComments([]);
        }
      });
    } catch {}

    return () => {
      if (unsubNotifs) unsubNotifs();
      if (unsubAnn) unsubAnn();
      if (unsubRequests) unsubRequests();
      if (unsubComments) unsubComments();
    };
  }, [isFirebaseLive]);

  // Real Firebase Authentication Listener
  useEffect(() => {
    if (!auth) {
      setIsAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser: FirebaseUser | null) => {
      setIsAuthLoading(true);
      if (fbUser) {
        const uid = fbUser.uid;
        const isOwnerAdmin = uid === ADMIN_UID;

        if (!fbUser.emailVerified && !isOwnerAdmin) {
          setPendingEmail(fbUser.email || '');
          setCurrentUser(null);
          setIsAuthLoading(false);
          return;
        }

        let profileData: Partial<User> = {};

        if (db) {
          try {
            const docSnap = await getDoc(doc(db, 'users', uid));
            if (docSnap.exists()) {
              profileData = docSnap.data() as Partial<User>;
            } else {
              const initialProfile: User = {
                uid,
                email: fbUser.email || '',
                name: fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Kullanıcı'),
                avatar: isOwnerAdmin ? 'av-crown' : 'av-director',
                role: isOwnerAdmin ? 'admin' : 'user',
                createdAt: new Date().toISOString().split('T')[0]
              };
              await setDoc(doc(db, 'users', uid), initialProfile);
              profileData = initialProfile;
            }
          } catch (err) {
            console.warn('Firestore profile fetch warning:', err);
          }
        }

        const userObj: User = {
          uid,
          email: fbUser.email || profileData.email || '',
          name: profileData.name || fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Kullanıcı'),
          avatar: profileData.avatar || (isOwnerAdmin ? 'av-crown' : 'av-director'),
          role: isOwnerAdmin ? 'admin' : (profileData.role || 'user'),
          createdAt: profileData.createdAt || new Date().toISOString().split('T')[0]
        };

        setCurrentUser(userObj);
        try {
          localStorage.setItem(STORAGE_KEYS.CURRENT_USER_CACHE, JSON.stringify(userObj));
        } catch {}
      } else {
        setCurrentUser(null);
        try {
          localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_CACHE);
        } catch {}
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, [isFirebaseLive]);

  // Admin Check
  const isAdmin = Boolean(currentUser && currentUser.uid === ADMIN_UID);

  // ==========================================
  // NOTIFICATION VISIBILITY & READ STATE
  // ==========================================
  const visibleNotifications = useMemo(() => {
    const uid = currentUser?.uid;
    return notifications.filter((n) => {
      if (readNotifIds.includes(n.id)) return false;
      if (!n.target_uid) return true;
      if (!uid) return false;
      return n.target_uid === uid;
    });
  }, [notifications, currentUser?.uid, readNotifIds]);

  const unreadNotifsCount = visibleNotifications.length;

  const markNotificationAsRead = useCallback((id: string) => {
    setReadNotifIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try { localStorage.setItem(STORAGE_KEYS.READ_NOTIFS, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setReadNotifIds((prev) => {
      const merged = new Set(prev);
      visibleNotifications.forEach((n) => merged.add(n.id));
      const next = Array.from(merged);
      try { localStorage.setItem(STORAGE_KEYS.READ_NOTIFS, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [visibleNotifications]);

  const clearVisibleNotifications = markAllNotificationsAsRead;
  const isNotificationRead = useCallback((id: string) => readNotifIds.includes(id), [readNotifIds]);
  const markNotificationsAsRead = markAllNotificationsAsRead;

  // ==========================================
  // KİŞİYE ÖZEL BİLDİRİM TOAST'I
  // ==========================================
  const [personalNotificationToast, setPersonalNotificationToast] = useState<
    { id: string; title: string; message: string; tag?: string } | null
  >(null);
  const toastShownRef = useRef<Set<string> | null>(null);
  if (toastShownRef.current === null) {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TOAST_SHOWN_IDS);
      toastShownRef.current = new Set<string>(saved ? JSON.parse(saved) : []);
    } catch {
      toastShownRef.current = new Set<string>();
    }
  }
  const persistToastShown = () => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.TOAST_SHOWN_IDS,
        JSON.stringify(Array.from(toastShownRef.current ?? []))
      );
    } catch {}
  };

  useEffect(() => {
    if (!currentUser) {
      setPersonalNotificationToast(null);
      return;
    }
    const uid = currentUser.uid;
    const shown = toastShownRef.current ?? new Set<string>();
    const fresh = notifications.find(
      (n) => n.target_uid === uid && !shown.has(n.id) && !readNotifIds.includes(n.id)
    );
    if (fresh) {
      toastShownRef.current?.add(fresh.id);
      persistToastShown();
      setPersonalNotificationToast({
        id: fresh.id,
        title: fresh.title,
        message: fresh.message,
        tag: fresh.tag
      });
      try {
        confetti({
          particleCount: 70,
          spread: 75,
          origin: { y: 0.65 },
          colors: ['#22c55e', '#10b981', '#34d399', '#fbbf24', '#f59e0b']
        });
      } catch {}
      setTimeout(() => {
        setPersonalNotificationToast((cur) => (cur && cur.id === fresh.id ? null : cur));
      }, 4000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifications, currentUser?.uid, readNotifIds]);

  const dismissPersonalNotificationToast = useCallback(() => {
    setPersonalNotificationToast(null);
  }, []);

  const hasNewPersonalNotification = useMemo(() => {
    if (!currentUser) return false;
    return notifications.some(
      (n) => n.target_uid === currentUser.uid && !readNotifIds.includes(n.id)
    );
  }, [notifications, currentUser, readNotifIds]);

  // Admin Broadcast Action
  const sendBroadcastNotification = async (
    title: string,
    message: string,
    tag = 'Duyuru',
    type: 'info' | 'success' | 'warning' | 'alert' = 'info',
    targetUid: string | null = null
  ): Promise<{ success: boolean; message?: string }> => {
    if (!isAdmin) {
      return { success: false, message: 'Bu işlem için yönetici yetkisi gereklidir.' };
    }
    const cleanTitle = title.trim();
    const cleanMsg = message.trim();
    if (!cleanTitle || !cleanMsg) {
      return { success: false, message: 'Lütfen bildirim başlığı ve mesajını doldurun.' };
    }
    const cleanTarget = typeof targetUid === 'string' && targetUid.trim().length > 0 ? targetUid.trim() : null;
    const now = Date.now();
    const newNotif: BroadcastNotification = {
      id: `notif-${now}-${Math.random().toString(36).substring(2, 8)}`,
      title: cleanTitle,
      message: cleanMsg,
      tag: tag.trim() || 'Duyuru',
      type,
      target_uid: cleanTarget,
      createdAt: formatRelativeTime(now),
      timestamp: now
    };
    if (db) {
      try {
        await setDoc(doc(db, 'notifications', newNotif.id), newNotif);
      } catch (err) {
        console.warn('Firestore send notification warning:', err);
      }
    }
    setNotifications((prev) => [newNotif, ...prev.filter((n) => n.id !== newNotif.id)]);
    confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 } });
    return {
      success: true,
      message: cleanTarget
        ? 'Bildirim seçilen kullanıcıya özel olarak gönderildi! 🎯'
        : 'Bildirim tüm kullanıcılara başarıyla yayınlandı! 📢'
    };
  };

  const deleteBroadcastNotification = async (id: string): Promise<{ success: boolean; message?: string }> => {
    if (!isAdmin) {
      return { success: false, message: 'Bu işlem için yönetici yetkisi gereklidir.' };
    }
    if (db) {
      try {
        await deleteDoc(doc(db, 'notifications', id));
      } catch (err) {
        console.warn('Firestore delete notification warning:', err);
      }
    }
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    return { success: true, message: 'Bildirim silindi.' };
  };

  // ==========================================
  // İSTEK HAVUZU — CRUD
  // ==========================================
  const getRequestComments = useCallback((requestId: string): RequestComment[] => {
    return requestComments.filter((c) => c.requestId === requestId);
  }, [requestComments]);

  const createRequest = async (data: {
    tmdb_id: number | null;
    title: string;
    poster_path: string | null;
    year: string;
    media_type: 'movie' | 'tv';
    note?: string;
  }): Promise<{ success: boolean; message?: string; requestId?: string; existingRequestId?: string }> => {
    if (!currentUser) {
      openAuthModal('login');
      return { success: false, message: 'İstek göndermek için lütfen giriş yapın.' };
    }

    const cleanTitle = (data.title || '').trim();
    if (!cleanTitle) {
      return { success: false, message: 'Başlık boş olamaz.' };
    }

    // Aynı tmdb_id ile zaten istek var mı?
    if (data.tmdb_id != null) {
      const existing = requests.find((r) => r.tmdb_id === data.tmdb_id);
      if (existing) {
        // Kullanıcı daha önce oy vermediyse otomatik oy ver
        if (!existing.upvotes.includes(currentUser.uid)) {
          try {
            if (db) {
              const newUpvotes = [...existing.upvotes, currentUser.uid];
              await updateDoc(doc(db, 'requests', existing.id), { upvotes: newUpvotes });
            }
          } catch (err) {
            console.warn('Firestore auto-upvote warning:', err);
          }
        }
        return {
          success: false,
          message: 'Bu yapım zaten isteniyordu — oy otomatik eklendi! 👍',
          existingRequestId: existing.id
        };
      }
    }

    const now = Date.now();
    const newReq: MovieRequest = {
      id: `req-${now}-${Math.random().toString(36).substring(2, 8)}`,
      tmdb_id: data.tmdb_id,
      title: cleanTitle,
      poster_path: data.poster_path,
      year: data.year || '',
      media_type: data.media_type,
      note: data.note?.trim() || '',
      requestedBy: {
        uid: currentUser.uid,
        name: currentUser.name,
        avatar: currentUser.avatar
      },
      upvotes: [currentUser.uid],
      status: 'submitted',
      commentCount: 0,
      timestamp: now
    };

    if (db) {
      try {
        await setDoc(doc(db, 'requests', newReq.id), newReq);
      } catch (err) {
        console.warn('Firestore create request warning:', err);
        return { success: false, message: 'İstek kaydedilemedi, lütfen tekrar deneyin.' };
      }
    }

    setRequests((prev) => [newReq, ...prev.filter((r) => r.id !== newReq.id)]);
    return { success: true, message: 'İsteğin alındı! 👍', requestId: newReq.id };
  };

  const toggleUpvoteRequest = async (requestId: string): Promise<{ success: boolean; message?: string; voted?: boolean }> => {
    if (!currentUser) {
      openAuthModal('login');
      return { success: false, message: 'Oy vermek için lütfen giriş yapın.' };
    }

    const target = requests.find((r) => r.id === requestId);
    if (!target) {
      return { success: false, message: 'İstek bulunamadı.' };
    }
    if (target.status === 'published') {
      return { success: false, message: 'Yayınlanan isteklere oy verilemez.' };
    }

    const hasVoted = target.upvotes.includes(currentUser.uid);
    const newUpvotes = hasVoted
      ? target.upvotes.filter((u) => u !== currentUser.uid)
      : [...target.upvotes, currentUser.uid];

    if (db) {
      try {
        await updateDoc(doc(db, 'requests', requestId), { upvotes: newUpvotes });
      } catch (err) {
        console.warn('Firestore update upvotes warning:', err);
        return { success: false, message: 'Oy güncellenemedi.' };
      }
    }

    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, upvotes: newUpvotes } : r))
    );
    return {
      success: true,
      message: hasVoted ? 'Oyun geri alındı.' : 'Oyun eklendi! 👍',
      voted: !hasVoted
    };
  };

  const addRequestComment = async (requestId: string, content: string): Promise<{ success: boolean; message?: string }> => {
    if (!currentUser) {
      openAuthModal('login');
      return { success: false, message: 'Yorum yapmak için lütfen giriş yapın.' };
    }
    const cleanContent = (content || '').trim();
    if (!cleanContent) {
      return { success: false, message: 'Yorum metni boş olamaz.' };
    }
    if (cleanContent.length > 500) {
      return { success: false, message: 'Yorum 500 karakteri aşamaz.' };
    }

    const now = Date.now();
    const newComment: RequestComment = {
      id: `rc-${now}-${Math.random().toString(36).substring(2, 8)}`,
      requestId,
      user: {
        uid: currentUser.uid,
        name: currentUser.name,
        avatar: currentUser.avatar
      },
      content: cleanContent,
      timestamp: now
    };

    if (db) {
      try {
        await setDoc(doc(db, 'request_comments', newComment.id), newComment);
        // commentCount'u artır
        const target = requests.find((r) => r.id === requestId);
        if (target) {
          await updateDoc(doc(db, 'requests', requestId), {
            commentCount: (target.commentCount || 0) + 1
          });
        }
      } catch (err) {
        console.warn('Firestore add comment warning:', err);
        return { success: false, message: 'Yorum kaydedilemedi.' };
      }
    }

    setRequestComments((prev) => [...prev, newComment]);
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, commentCount: (r.commentCount || 0) + 1 } : r))
    );
    return { success: true, message: 'Yorumun eklendi! 💬' };
  };

  const deleteRequestComment = async (commentId: string): Promise<{ success: boolean; message?: string }> => {
    if (!currentUser) {
      return { success: false, message: 'Lütfen giriş yapın.' };
    }
    const target = requestComments.find((c) => c.id === commentId);
    if (!target) {
      return { success: false, message: 'Yorum bulunamadı.' };
    }
    if (target.user.uid !== currentUser.uid && !isAdmin) {
      return { success: false, message: 'Sadece kendi yorumunu silebilirsin.' };
    }

    if (db) {
      try {
        await deleteDoc(doc(db, 'request_comments', commentId));
        // commentCount'u azalt
        const req = requests.find((r) => r.id === target.requestId);
        if (req) {
          await updateDoc(doc(db, 'requests', target.requestId), {
            commentCount: Math.max(0, (req.commentCount || 0) - 1)
          });
        }
      } catch (err) {
        console.warn('Firestore delete comment warning:', err);
        return { success: false, message: 'Yorum silinemedi.' };
      }
    }

    const requestId = target.requestId;
    setRequestComments((prev) => prev.filter((c) => c.id !== commentId));
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId ? { ...r, commentCount: Math.max(0, (r.commentCount || 0) - 1) } : r
      )
    );
    return { success: true, message: 'Yorum silindi.' };
  };

  const updateFirebaseConfig = (newConfig: FirebaseConfig) => {
    saveFirebaseConfig(newConfig);
    setFirebaseConfig(newConfig);
    const fb = initializeFirebase();
    setIsFirebaseLive(fb.isConnected);
  };

  // ==========================================
  // AUTH
  // ==========================================
  const login = async (email: string, password?: string): Promise<{ success: boolean; message?: string; unverified?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return { success: false, message: 'Lütfen e-posta adresinizi girin.' };
    if (!password) return { success: false, message: 'Lütfen şifrenizi girin.' };
    if (!auth) return { success: false, message: 'Firebase bağlantısı hazır değil.' };

    try {
      const userCred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const uid = userCred.user.uid;
      const isOwnerAdmin = uid === ADMIN_UID;
      if (!userCred.user.emailVerified && !isOwnerAdmin) {
        setPendingEmail(cleanEmail);
        setAuthModalMode('verify_email');
        return {
          success: false,
          unverified: true,
          message: 'E-posta adresiniz henüz doğrulanmamış. Lütfen gelen kutunuza gönderilen bağlantıya tıklayın.'
        };
      }
      let name = userCred.user.displayName || (userCred.user.email ? userCred.user.email.split('@')[0] : 'Kullanıcı');
      let avatar = isOwnerAdmin ? 'av-crown' : 'av-director';
      if (db) {
        try {
          const docSnap = await getDoc(doc(db, 'users', uid));
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.name) name = data.name;
            if (data.avatar) avatar = data.avatar;
          }
        } catch {}
      }
      const loggedInUser: User = {
        uid,
        email: userCred.user.email || cleanEmail,
        name, avatar,
        role: isOwnerAdmin ? 'admin' : 'user',
        createdAt: new Date().toISOString().split('T')[0]
      };
      setCurrentUser(loggedInUser);
      setIsAuthModalOpen(false);
      return { success: true };
    } catch (err: any) {
      console.warn('Firebase login error:', err);
      const code = err.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found' || code === 'auth/invalid-email') {
        return { success: false, message: 'Girdiğiniz e-posta veya şifre hatalı.' };
      }
      if (code === 'auth/too-many-requests') {
        return { success: false, message: 'Çok fazla deneme yapıldı. Lütfen biraz bekleyin.' };
      }
      return { success: false, message: err.message || 'Giriş yapılamadı, lütfen bilgilerinizi kontrol edin.' };
    }
  };

  const register = async (email: string, name: string, password: string, avatar: string): Promise<{ success: boolean; message?: string; emailSent?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      return { success: false, message: 'Lütfen geçerli bir e-posta adresi girin (örn: ornek@gmail.com).' };
    }
    if (!cleanName) return { success: false, message: 'Lütfen görünen adınızı girin.' };
    if (!password || password.length < 6) return { success: false, message: 'Şifreniz en az 6 karakter olmalıdır.' };
    if (!auth) return { success: false, message: 'Firebase bağlantısı hazır değil.' };

    try {
      const userCred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const uid = userCred.user.uid;
      const isOwnerAdmin = uid === ADMIN_UID;
      await sendEmailVerification(userCred.user);
      const newUser: User = {
        uid, email: cleanEmail, name: cleanName,
        avatar: avatar || (isOwnerAdmin ? 'av-crown' : 'av-director'),
        role: isOwnerAdmin ? 'admin' : 'user',
        createdAt: new Date().toISOString().split('T')[0]
      };
      if (db) {
        try {
          await setDoc(doc(db, 'users', uid), { ...newUser, updatedAt: new Date().toISOString() });
        } catch (dbErr) {
          console.warn('Firestore user doc create warning:', dbErr);
        }
      }
      setPendingEmail(cleanEmail);
      setAuthModalMode('verify_email');
      return { success: true, emailSent: true, message: 'Doğrulama bağlantısı e-postanıza gönderildi! Lütfen gelen kutunuzu kontrol edin.' };
    } catch (err: any) {
      console.warn('Firebase registration error:', err);
      const code = err.code || '';
      if (code === 'auth/email-already-in-use') return { success: false, message: 'Bu e-posta adresi zaten kullanımda. Giriş yapmayı deneyin.' };
      if (code === 'auth/weak-password') return { success: false, message: 'Şifre çok zayıf. Lütfen en az 6 karakterli bir şifre belirleyin.' };
      return { success: false, message: err.message || 'Kayıt oluşturulamadı, lütfen bilgileri kontrol edin.' };
    }
  };

  const resendVerificationEmail = async (): Promise<{ success: boolean; message?: string }> => {
    if (!auth?.currentUser) return { success: false, message: 'Oturum bulunamadı. Lütfen e-posta ve şifrenizle giriş yapmayı deneyin.' };
    try {
      await sendEmailVerification(auth.currentUser);
      return { success: true, message: 'Doğrulama bağlantısı e-postanıza tekrar gönderildi! 📩' };
    } catch (err: any) {
      console.warn('Resend verification error:', err);
      if (err.code === 'auth/too-many-requests') return { success: false, message: 'Çok sık istek gönderildi. Lütfen 1 dakika bekleyip tekrar deneyin.' };
      return { success: false, message: 'Doğrulama e-postası gönderilemedi.' };
    }
  };

  const checkVerificationStatus = async (): Promise<{ verified: boolean; message?: string }> => {
    if (!auth?.currentUser) return { verified: false, message: 'Lütfen önce e-posta ve şifrenizle giriş yapmayı deneyin.' };
    try {
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) {
        const uid = auth.currentUser.uid;
        const isOwnerAdmin = uid === ADMIN_UID;
        let profileData: Partial<User> = {};
        if (db) {
          try {
            const docSnap = await getDoc(doc(db, 'users', uid));
            if (docSnap.exists()) profileData = docSnap.data() as Partial<User>;
          } catch {}
        }
        const userObj: User = {
          uid, email: auth.currentUser.email || '',
          name: profileData.name || (auth.currentUser.email ? auth.currentUser.email.split('@')[0] : 'Kullanıcı'),
          avatar: profileData.avatar || (isOwnerAdmin ? 'av-crown' : 'av-director'),
          role: isOwnerAdmin ? 'admin' : (profileData.role || 'user'),
          createdAt: profileData.createdAt || new Date().toISOString().split('T')[0]
        };
        setCurrentUser(userObj);
        setIsAuthModalOpen(false);
        confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 } });
        return { verified: true, message: 'E-posta adresiniz doğrulandı! Hesabınız açıldı. 🎉' };
      }
      return { verified: false, message: 'E-posta henüz doğrulanmamış. Lütfen gelen kutunuzdaki bağlantıya tıklayın.' };
    } catch (err) {
      console.warn('Check verification error:', err);
      return { verified: false, message: 'Doğrulama durumu kontrol edilemedi.' };
    }
  };

  const resetPassword = async (email: string): Promise<{ success: boolean; message?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) return { success: false, message: 'Lütfen geçerli bir e-posta adresi girin.' };
    if (!auth) return { success: false, message: 'Firebase bağlantısı hazır değil.' };
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return { success: true, message: 'Şifre sıfırlama bağlantısı e-postanıza gönderildi! Lütfen gelen kutunuzu kontrol edin. 📩' };
    } catch (err: any) {
      console.warn('Password reset error:', err);
      const code = err.code || '';
      if (code === 'auth/user-not-found') return { success: false, message: 'Bu e-posta adresiyle kayıtlı bir hesap bulunamadı.' };
      if (code === 'auth/too-many-requests') return { success: false, message: 'Çok sık istek gönderildi. Lütfen 1 dakika bekleyip tekrar deneyin.' };
      return { success: false, message: err.message || 'Şifre sıfırlama gönderilemedi.' };
    }
  };

  const logout = async () => {
    if (auth) {
      try { await fbSignOut(auth); } catch (err) { console.warn('Sign out warning:', err); }
    }
    setCurrentUser(null);
    setPendingEmail(null);
    try { localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_CACHE); } catch {}
    setIsProfileModalOpen(false);
  };

  const updateProfile = async (name: string, avatar: string) => {
    if (!currentUser) return;
    const updatedUser: User = {
      ...currentUser,
      name: name.trim() || currentUser.name,
      avatar: avatar || currentUser.avatar
    };
    setCurrentUser(updatedUser);
    try { localStorage.setItem(STORAGE_KEYS.CURRENT_USER_CACHE, JSON.stringify(updatedUser)); } catch {}
    if (db) {
      try {
        await updateDoc(doc(db, 'users', currentUser.uid), {
          name: updatedUser.name,
          avatar: updatedUser.avatar,
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        console.warn('Firestore profile update warning:', err);
      }
    }
  };

  const openAuthModal = (mode: 'login' | 'register' | 'verify_email' | 'reset_password' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };
  const closeAuthModal = () => setIsAuthModalOpen(false);
  const openProfileModal = () => setIsProfileModalOpen(true);
  const closeProfileModal = () => setIsProfileModalOpen(false);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAdmin,
        isAuthLoading,
        login,
        register,
        resendVerificationEmail,
        checkVerificationStatus,
        logout,
        updateProfile,
        resetPassword,
        pendingEmail,
        announcementBar,
        notifications,
        visibleNotifications,
        unreadNotifsCount,
        hasNewPersonalNotification,
        personalNotificationToast,
        dismissPersonalNotificationToast,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        clearVisibleNotifications,
        isNotificationRead,
        markNotificationsAsRead,
        sendBroadcastNotification,
        deleteBroadcastNotification,
        requests,
        requestComments,
        createRequest,
        toggleUpvoteRequest,
        addRequestComment,
        deleteRequestComment,
        getRequestComments,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        isProfileModalOpen,
        openProfileModal,
        closeProfileModal,
        firebaseConfig,
        updateFirebaseConfig,
        isFirebaseLive
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
