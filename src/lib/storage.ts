import { ROOTS, type Root, type ScaleId, type ChordType } from './music-theory';
export type Preferences = { key: Root; scale: ScaleId; chordType: ChordType; volume: number; tempo: number; theme: 'dark' | 'light'; arpeggiate: boolean };
export const defaults: Preferences = { key:'C', scale:'major', chordType:'triad', volume:-12, tempo:84, theme:'dark', arpeggiate:false };
export function readPreferences(): Preferences {
  try { const saved = JSON.parse(localStorage.getItem('its-frisson-preferences') || '{}') as Partial<Preferences>; return { ...defaults, ...saved, key: ROOTS.includes(saved.key as Root) ? saved.key as Root : defaults.key }; }
  catch { return defaults; }
}
export function savePreferences(value: Preferences) { localStorage.setItem('its-frisson-preferences', JSON.stringify(value)); }
export function readUrl(search: string) { const p = new URLSearchParams(search); const key = p.get('key'); const scale = p.get('scale'); const progression = p.get('progression'); return { key: ROOTS.includes(key as Root) ? key as Root : undefined, scale: scale === 'major' || scale === 'minor' ? scale as ScaleId : undefined, progression: progression ?? undefined }; }
export function writeUrl(key: Root, scale: ScaleId, progression?: string) { const p = new URLSearchParams({ key, scale }); if (progression) p.set('progression', progression); history.replaceState(null, '', `${location.pathname}?${p}${location.hash}`); }
