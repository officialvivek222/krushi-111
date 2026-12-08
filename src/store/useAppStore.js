import { create } from 'zustand';

const AUTH_STORAGE_KEY = 'nisarg_agro_auth';
const PREF_STORAGE_KEY = 'nisarg_agro_prefs';

function loadAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { isAuthenticated: false, user: null, rememberMe: true };
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREF_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { language: 'en', selectedDate: '2025-12-04' };
}

export const DEMO_USERS = [
  { id: 'owner', label: 'Owner (Ritesh Rajput)', name: 'Ritesh Rajput', role: 'Owner', initials: 'RR', pin: '1234' },
  { id: 'staff1', label: 'Staff (Suresh Patil)', name: 'Suresh Patil', role: 'Billing Staff', initials: 'SP', pin: '1234' },
  { id: 'cashier1', label: 'Cashier (Pravin Koli)', name: 'Pravin Koli', role: 'Cashier', initials: 'PK', pin: '1234' },
];

export const useAppStore = create((set, get) => {
  const initialAuth = loadAuth();
  const initialPrefs = loadPrefs();

  return {
    isAuthenticated: initialAuth.isAuthenticated,
    user: initialAuth.user,
    rememberMe: initialAuth.rememberMe ?? true,
    language: initialPrefs.language || 'en',
    toasts: [],

    login: (userObj, rememberMe = true) => {
      const next = { isAuthenticated: true, user: userObj, rememberMe };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      set(next);
    },

    logout: () => {
      const next = { isAuthenticated: false, user: null, rememberMe: get().rememberMe };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      set(next);
    },

    setLanguage: (lang) => {
      const prefs = { ...loadPrefs(), language: lang };
      localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(prefs));
      set({ language: lang });
    },

    toggleLanguage: () => {
      const nextLang = get().language === 'en' ? 'mr' : 'en';
      get().setLanguage(nextLang);
    },

    addToast: (message, type = 'success') => {
      const id = Date.now() + Math.random();
      set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
      setTimeout(() => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      }, 3200);
    },

    removeToast: (id) => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    },
  };
});
