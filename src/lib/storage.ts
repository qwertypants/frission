import { ROOTS, type Root, type ScaleId, type ChordType } from './music-theory';
import type { Instrument, StrumMode } from './audio/engine';
export type Preferences = { key: Root; scale: ScaleId; chordType: ChordType; tempo: number; theme: 'dark' | 'light'; strum: StrumMode; instrument: Instrument };
export const defaults: Preferences = { key:'C', scale:'major', chordType:'triad', tempo:84, theme:'dark', strum:'together', instrument:'piano' };
const preferencesKey = 'its-fission-preferences';
const legacyPreferencesKey = 'its-frisson-preferences';

export function readPreferences(): Preferences {
  try {
    const current = localStorage.getItem(preferencesKey);
    const legacy = current === null ? localStorage.getItem(legacyPreferencesKey) : null;
    const saved = JSON.parse(current ?? legacy ?? '{}') as Partial<Preferences> & { arpeggiate?: boolean };
    const { scale = defaults.scale, chordType = defaults.chordType, tempo = defaults.tempo, theme = defaults.theme } = saved;
    const key = saved.key && ROOTS.includes(saved.key) ? saved.key : defaults.key;
    const strum = saved.strum === 'slow' || saved.strum === 'current' || saved.strum === 'together'
      ? saved.strum : saved.arpeggiate === true ? 'current' : defaults.strum;
    const instrument = saved.instrument === 'guitar' ? 'guitar' : defaults.instrument;
    const preferences = { key, scale, chordType, tempo, theme, strum, instrument };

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
