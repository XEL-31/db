export interface User {
  uid: string;
  email?: string;
  username?: string;
  name: string; // display name e.g. "Ahmet Yılmaz"
  avatar: string; // avatar icon or Base64 custom image
  role: 'admin' | 'user';
  createdAt: string;
}

export interface AnnouncementBarData {
  enabled: boolean;
  text: string;
  link?: string; // optional URL, opens in a new tab
  color?: string; // "brand" | "purple" | "amber" | "blue" | "emerald"
  anim?: string; // "marquee" | "static"
  updatedAt?: number;
}

export interface BroadcastNotification {
  id: string;
  title: string;
  message: string;
  tag?: string; // e.g. "Yeni Film", "Yeni Dizi", "Duyuru", "Güncelleme"
  type?: 'info' | 'success' | 'warning' | 'alert';
  // YENİ: Kişiye özel bildirim. null/boş/undefined = genel (herkes görür).
  // Dolu ise SADECE o uid'ye eşit kullanıcı görür.
  target_uid?: string | null;
  createdAt: string;
  timestamp: number;
}

// İstek Havuzu — Firestore `requests` koleksiyonu
export type RequestStatus = 'submitted' | 'reviewing' | 'preparing' | 'published';

export interface RequestUser {
  uid: string;
  name: string;
  avatar: string;
}

export interface MovieRequest {
  id: string;
  tmdb_id: number | null;
  title: string;
  poster_path: string | null;
  year: string;
  media_type: 'movie' | 'tv';
  note?: string;
  requestedBy: RequestUser;
  upvotes: string[]; // istek sahibinin uid'si otomatik ilk eleman
  status: RequestStatus;
  commentCount: number;
  timestamp: number;
}

// İstek Havuzu — Firestore `request_comments` koleksiyonu
export interface RequestComment {
  id: string;
  requestId: string;
  user: RequestUser;
  content: string;
  timestamp: number;
}
