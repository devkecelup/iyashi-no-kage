import { fanart } from './fanart.js';

const KEY = 'iyashi-fanart-submissions';

export function loadSubmissions() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addSubmission(item) {
  const list = loadSubmissions();
  list.unshift(item);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage penuh / private mode — abaikan */
  }
}

export function clearSubmissions() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
}

export function allFanart() {
  return [...loadSubmissions(), ...fanart];
}
