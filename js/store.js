import { APP_CONFIG } from './config.js';

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Lightweight localStorage persistence layer.
 */
export const store = {
  loadSettings() {
    const saved = safeParse(localStorage.getItem(APP_CONFIG.storageKeys.settings), {});
    return { ...APP_CONFIG.defaultSettings, ...saved };
  },

  saveSettings(settings) {
    try {
      localStorage.setItem(APP_CONFIG.storageKeys.settings, JSON.stringify(settings));
    } catch {
      // Ignore quota errors gracefully
    }
  },

  loadMessages() {
    const list = safeParse(localStorage.getItem(APP_CONFIG.storageKeys.messages), []);
    return Array.isArray(list) ? list : [];
  },

  saveMessages(messages) {
    try {
      // Keep the most recent 120 turns so storage remains snappy on Android
      const trimmed = messages.slice(-120);
      localStorage.setItem(APP_CONFIG.storageKeys.messages, JSON.stringify(trimmed));
    } catch {
      // Ignore quota errors
    }
  },

  loadNotes() {
    const list = safeParse(localStorage.getItem(APP_CONFIG.storageKeys.notes), []);
    return Array.isArray(list) ? list : [];
  },

  saveNotes(notes) {
    try {
      localStorage.setItem(APP_CONFIG.storageKeys.notes, JSON.stringify(notes));
    } catch {
      // Ignore quota errors
    }
  },

  loadTimers() {
    const list = safeParse(localStorage.getItem(APP_CONFIG.storageKeys.timers), []);
    return Array.isArray(list) ? list.filter((t) => t && t.endsAt > Date.now()) : [];
  },

  saveTimers(timers) {
    try {
      localStorage.setItem(APP_CONFIG.storageKeys.timers, JSON.stringify(timers));
    } catch {
      // Ignore quota errors
    }
  },
};
