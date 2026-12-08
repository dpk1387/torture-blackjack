// Saved Torture Blackjack Play Bots sessions live in localStorage so an
// in-progress game can be resumed from Home and completed games keep their standings and rounds.
const STORAGE_KEY = 'torture_blackjack_bot_sessions_v1';
const MAX_SESSIONS = 40;
const listeners = new Set();

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writeAll(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_SESSIONS)));
  } catch (_) {
    const trimmed = list
      .slice(0, MAX_SESSIONS)
      .map((s, i) => (i < 5 || s.status !== 'complete' ? s : { ...s, roundHistory: [] }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (__) {
      /* ignore storage quota failure */
    }
  }
  listeners.forEach((fn) => fn());
}

export function getBotsSessions() {
  return readAll().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function getBotsSession(id) {
  return readAll().find((s) => s.id === id) || null;
}

export function upsertBotsSession(session) {
  if (!session?.id) return;
  const list = readAll();
  const idx = list.findIndex((s) => s.id === session.id);
  if (idx >= 0) list[idx] = session;
  else list.unshift(session);
  writeAll(list);
}

export function deleteBotsSession(id) {
  writeAll(readAll().filter((s) => s.id !== id));
}

export function clearBotsSessions(predicate) {
  if (typeof predicate === 'function') {
    writeAll(readAll().filter((s) => !predicate(s)));
  } else {
    writeAll([]);
  }
}

export function subscribeBotsSessions(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
