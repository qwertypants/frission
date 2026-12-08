import { Note, Scale } from '@tonaljs/tonal';

export const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
export type Root = typeof ROOTS[number];
export type ScaleId = 'major' | 'minor';
export type ChordType = 'triad' | 'seventh';
export type ChordQuality = 'major' | 'minor' | 'diminished' | 'augmented' | 'major7' | 'minor7' | 'dominant7' | 'half-diminished7' | 'diminished7' | 'minor-major7' | 'major9' | 'minor6';
export type DegreeNote = { degree: number; alter?: number; label?: string };
export type ChordSpec = DegreeNote & { quality: ChordQuality; bass?: DegreeNote };
export type ScaleInfo = { root: Root; id: ScaleId; notes: string[]; steps: string[]; formula: string[] };
export type Chord = { root: string; notes: string[]; bass?: string; quality: ChordQuality; symbol: string; roman: string; degree: number; offsets: number[]; formula: string[]; diatonic: boolean };

const letters = 'CDEFGAB';
const naturals: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const chroma = (note: string) => Note.chroma(note) ?? -1;
export const mod = (value: number, base = 12) => ((value % base) + base) % base;
export const pretty = (text: string) => text.replaceAll('bb', '𝄫').replaceAll('##', '𝄪').replaceAll('b', '♭').replaceAll('#', '♯');

export function spell(letter: string, pitchClass: number): string {
  const delta = mod(pitchClass - naturals[letter]);
  const accidental = delta <= 6 ? delta : delta - 12;
  return letter + (accidental > 0 ? '#'.repeat(accidental) : 'b'.repeat(-accidental));
}
export function noteAtInterval(root: string, semitones: number, diatonicSteps: number): string {
  const letter = letters[mod(letters.indexOf(root[0]) + diatonicSteps, 7)];
  return spell(letter, mod(chroma(root) + semitones));
}
export function getScale(root: Root, id: ScaleId): ScaleInfo {
  const notes = Scale.get(`${root} ${id}`).notes;
  if (notes.length !== 7) throw new Error(`Unsupported scale: ${root} ${id}`);
  const offsets = [...notes, root].map(chroma);
  const distances = offsets.slice(1).map((n, i) => mod(n - offsets[i]));
  return { root, id, notes, steps: distances.map(n => n === 2 ? 'W' : 'H'), formula: id === 'major' ? ['1','2','3','4','5','6','7'] : ['1','2','♭3','4','5','♭6','♭7'] };
}
const degreeNumerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const qualityData: Record<ChordQuality, { offsets: number[]; steps: number[]; formula: string[]; suffix: string; label: string }> = {
  major: { offsets: [0,4,7], steps: [0,2,4], formula: ['1','3','5'], suffix: '', label: 'Major' },
  minor: { offsets: [0,3,7], steps: [0,2,4], formula: ['1','♭3','5'], suffix: 'm', label: 'Minor' },
  diminished: { offsets: [0,3,6], steps: [0,2,4], formula: ['1','♭3','♭5'], suffix: 'dim', label: 'Diminished' },
  augmented: { offsets: [0,4,8], steps: [0,2,4], formula: ['1','3','♯5'], suffix: 'aug', label: 'Augmented' },
  major7: { offsets: [0,4,7,11], steps: [0,2,4,6], formula: ['1','3','5','7'], suffix: 'maj7', label: 'Major seventh' },
  minor7: { offsets: [0,3,7,10], steps: [0,2,4,6], formula: ['1','♭3','5','♭7'], suffix: 'm7', label: 'Minor seventh' },
  dominant7: { offsets: [0,4,7,10], steps: [0,2,4,6], formula: ['1','3','5','♭7'], suffix: '7', label: 'Dominant seventh' },
  'half-diminished7': { offsets: [0,3,6,10], steps: [0,2,4,6], formula: ['1','♭3','♭5','♭7'], suffix: 'm7♭5', label: 'Half diminished seventh' },
  diminished7: { offsets: [0,3,6,9], steps: [0,2,4,6], formula: ['1','♭3','♭5','𝄫7'], suffix: 'dim7', label: 'Diminished seventh' },
  'minor-major7': { offsets: [0,3,7,11], steps: [0,2,4,6], formula: ['1','♭3','5','7'], suffix: 'mMaj7', label: 'Minor major seventh' },
  major9: { offsets: [0,4,7,11,14], steps: [0,2,4,6,1], formula: ['1','3','5','7','9'], suffix: 'maj9', label: 'Major ninth' },
  minor6: { offsets: [0,3,7,9], steps: [0,2,4,5], formula: ['1','♭3','5','6'], suffix: 'm6', label: 'Minor sixth' },
};
export const qualityLabel = (quality: ChordQuality) => qualityData[quality].label;
export function qualityFromOffsets(offsets: number[]): ChordQuality {
  const match = (Object.keys(qualityData) as ChordQuality[]).find(q => q !== 'major9' && q !== 'minor6' && qualityData[q].offsets.join() === offsets.join());
  if (!match) throw new Error(`Unknown chord intervals: ${offsets.join(',')}`);
  return match;
}
export function roman(degree: number, quality: ChordQuality, alter = 0, bass?: DegreeNote): string {
  const lower = ['minor','diminished','minor7','half-diminished7','diminished7','minor-major7','minor6'].includes(quality);
  let base = lower ? degreeNumerals[degree - 1].toLowerCase() : degreeNumerals[degree - 1];
  base = `${alter < 0 ? '♭'.repeat(-alter) : '♯'.repeat(alter)}${base}`;
  const ending: Partial<Record<ChordQuality,string>> = { diminished: '°', augmented: '+', major7: 'maj7', minor7: '7', dominant7: '7', 'half-diminished7': 'ø7', diminished7: '°7', 'minor-major7': 'maj7', major9: 'maj9', minor6: '6' };
  const bassText = bass ? `/${bass.label ?? `${bass.alter === -1 ? '♭' : bass.alter === 1 ? '♯' : ''}${bass.degree}`}` : '';
  return `${base}${ending[quality] ?? ''}${bassText}`;
}
export function degreePitch(scale: ScaleInfo, spec: DegreeNote): string {
  const base = scale.notes[spec.degree - 1];
  if (!base) throw new Error('Invalid scale degree');
  return spell(base[0], chroma(base) + (spec.alter ?? 0));
}
export function chordFromSpec(scale: ScaleInfo, spec: ChordSpec): Chord {
  const root = degreePitch(scale, spec);
  const data = qualityData[spec.quality];
  const notes = data.offsets.map((offset, i) => noteAtInterval(root, offset, data.steps[i]));
  const bass = spec.bass ? degreePitch(scale, spec.bass) : undefined;
  const symbol = `${root}${data.suffix}${bass ? `/${bass}` : ''}`;
  const diatonic = notes.every(note => scale.notes.some(n => chroma(n) === chroma(note))) && (!bass || scale.notes.some(n => chroma(n) === chroma(bass)));
  return { root, notes, bass, quality: spec.quality, symbol, roman: roman(spec.degree, spec.quality, spec.alter, spec.bass), degree: spec.degree, offsets: data.offsets, formula: data.formula, diatonic };
}
export function diatonicChords(scale: ScaleInfo, type: ChordType): Chord[] {
  return scale.notes.map((root, index) => {
    const notes = Array.from({ length: type === 'triad' ? 3 : 4 }, (_, i) => scale.notes[(index + i * 2) % 7]);
    const offsets = notes.map(n => mod(chroma(n) - chroma(root)));
    const quality = qualityFromOffsets(offsets);
    const data = qualityData[quality];
    return { root, notes, quality, symbol: `${root}${data.suffix}`, roman: roman(index + 1, quality), degree: index + 1, offsets, formula: data.formula, diatonic: true };
  });
}
export function explainQuality(chord: Chord): string {
  const third = chord.offsets[1];
  const fifth = chord.offsets[2];
  if (chord.quality === 'diminished' || chord.quality === 'half-diminished7' || chord.quality === 'diminished7') return 'Two stacked minor thirds create the diminished fifth. Its compact shape sounds tense.';
  if (chord.quality === 'augmented') return 'Two stacked major thirds create an augmented fifth, which pulls away from the root.';
  const core = third === 4 && fifth === 7 ? 'A major third and perfect fifth give this chord its bright core.' : 'A minor third and perfect fifth give this chord its softer core.';
  if (chord.offsets.length > 3) return `${core} The added ${chord.formula.slice(3).join(' and ')} colors the harmony.`;
  return core;
}
export function midiFor(note: string, octave = 4): number { return 12 * (octave + 1) + chroma(note); }
export function chordInversions(chord: Chord) {
  const rootMidi = midiFor(chord.root);
  return chord.offsets.map(bassOffset => {
    const bassMidi = rootMidi + bassOffset;
    const tones = chord.notes.map((note, index) => ({
      note,
      midi: bassMidi + mod(chord.offsets[index] - bassOffset),
    })).sort((first, second) => first.midi - second.midi);
    return { notes: tones.map(tone => tone.note), midi: tones.map(tone => tone.midi) };
  });
}
export function pianoKeys(start = 48, end = 72) { return Array.from({ length: end - start + 1 }, (_, i) => start + i); }
export function isBlack(midi: number) { return [1,3,6,8,10].includes(mod(midi)); }
export function whiteIndex(midi: number, start = 48) { return pianoKeys(start, midi - 1).filter(n => !isBlack(n)).length; }
