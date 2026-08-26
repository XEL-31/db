import { initializeApp, getApps, deleteApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut as fbSignOut,
  onAuthStateChanged,
  type Auth,
  type User as FirebaseUser
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  deleteDoc,
  updateDoc,
  type Firestore,
  type Unsubscribe
} from 'firebase/firestore';

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

const FIREBASE_CONFIG_KEY = 'dublajbox_firebase_config_v1';

// Live project configuration
export const DEFAULT_FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: "AIzaSyBHrdE4KnyKW78Am7Sznqg20Zjw7s7onq8",
  authDomain: "lexper-9391c.firebaseapp.com",
  projectId: "lexper-9391c",
  storageBucket: "lexper-9391c.firebasestorage.app",
  messagingSenderId: "720099049353",
  appId: "1:720099049353:web:4454c2c632898b84c42b58",
  measurementId: "G-0EM4ZKWFVF"
};

export function getSavedFirebaseConfig(): FirebaseConfig {
  try {
    const saved = localStorage.getItem(FIREBASE_CONFIG_KEY);
    return saved ? JSON.parse(saved) : DEFAULT_FIREBASE_CONFIG;
  } catch {
    return DEFAULT_FIREBASE_CONFIG;
  }
}

export function saveFirebaseConfig(config: FirebaseConfig): void {
  try {
    localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save Firebase config:', e);
  }
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let isConnected = false;
let initializedFor: string | null = null; // şu anki config.apiKey — aynı apiKey ile tekrar init etme

export function initializeFirebase(): {
  app: FirebaseApp | null;
  auth: Auth | null;
  db: Firestore | null;
  isConnected: boolean;
} {
  try {
    const config = getSavedFirebaseConfig();

    // Demo / boş config → bağlantı yok
    if (!config.apiKey || config.apiKey.includes('Demo')) {
      isConnected = false;
      return { app, auth, db, isConnected };
    }

    // Aynı config ile zaten init edildiyse tekrar etme — bu "Firebase App named
    // '[DEFAULT]' already deleted" hatasını ve gereksiz listener'ları engeller.
    if (app && initializedFor === config.apiKey) {
      isConnected = true;
      return { app, auth, db, isConnected };
    }

    // Farklı bir config geldi (örn. admin panelden güncellendi):
    // eski app'leri silip yeniden başlat. Bu sadece gerçek config değişikliğinde olur.
    if (app) {
      const existingApps = getApps();
      existingApps.forEach((a) => {
        try {
          deleteApp(a);
        } catch {
          /* ignore: app already deleted */
        }
      });
      app = null;
      auth = null;
      db = null;
    }

    app = initializeApp(config);
    auth = getAuth(app);
    db = getFirestore(app);
    initializedFor = config.apiKey;
    isConnected = true;
  } catch (err) {
    console.warn('Firebase init warning:', err);
    isConnected = false;
  }

  return { app, auth, db, isConnected };
}

// İlk yüklemede bir kez çalıştır. AuthContext useEffect'i de çağırıyor ama
// guard'ımız sayesinde tekrar tekrar init etmeyecek.
initializeFirebase();

export {
  app,
  auth,
  db,
  isConnected,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  fbSignOut,
  onAuthStateChanged,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  deleteDoc,
  updateDoc,
  type Unsubscribe,
  type FirebaseUser
};
