import { ROOTS, type Root, type ScaleId, type ChordType } from './music-theory';
export type Preferences = { key: Root; scale: ScaleId; chordType: ChordType; volume: number; tempo: number; theme: 'dark' | 'light'; arpeggiate: boolean };
export const defaults: Preferences = { key:'C', scale:'major', chordType:'triad', volume:-12, tempo:84, theme:'dark', arpeggiate:false };
const preferencesKey = 'its-fission-preferences';
const legacyPreferencesKey = 'its-frisson-preferences';

export function readPreferences(): Preferences {
  try {
    const current = localStorage.getItem(preferencesKey);
    const legacy = current === null ? localStorage.getItem(legacyPreferencesKey) : null;
    const saved = JSON.parse(current ?? legacy ?? '{}') as Partial<Preferences>;
    const preferences = { ...defaults, ...saved, key: ROOTS.includes(saved.key as Root) ? saved.key as Root : defaults.key };

    if (legacy !== null) {
      try {
        localStorage.setItem(preferencesKey, legacy);
        if (localStorage.getItem(preferencesKey) === legacy && localStorage.getItem(legacyPreferencesKey) === legacy) {
          localStorage.removeItem(legacyPreferencesKey);
        }
      } catch {
        // Keep the old copy and use its preferences if migration fails.
      }
    }

    return preferences;
  } catch {
    return defaults;
  }
}
export function savePreferences(value: Preferences) {
  try {
    localStorage.setItem(preferencesKey, JSON.stringify(value));
  } catch {
    // Preferences still apply for this session when browser storage is unavailable.
  }
}
export function readUrl(search: string) { const p = new URLSearchParams(search); const key = p.get('key'); const scale = p.get('scale'); const progression = p.get('progression'); return { key: ROOTS.includes(key as Root) ? key as Root : undefined, scale: scale === 'major' || scale === 'minor' ? scale as ScaleId : undefined, progression: progression ?? undefined }; }
export function writeUrl(key: Root, scale: ScaleId, progression?: string) { const p = new URLSearchParams({ key, scale }); if (progression) p.set('progression', progression); history.replaceState(null, '', `${location.pathname}?${p}${location.hash}`); }
