import { describe, expect, it } from 'vitest';
import { chordFromSpec, chordInversions, chroma, diatonicChords, getScale, isBlack, midiFor, pianoKeys, pretty, roman, ROOTS, whiteIndex } from '../lib/music-theory';
import { progressions } from '../data/progressions';
import { readUrl } from '../lib/storage';
import { generatedChords, generateProgression, parseProgressionId, progressionId } from '../lib/music-theory/progression';

it('voices triad inversions from bass to treble without doubling notes', () => {
  const [chord] = diatonicChords(getScale('C', 'major'), 'triad');
  expect(chordInversions(chord)).toEqual([
    { notes: ['C', 'E', 'G'], midi: [60, 64, 67] },
    { notes: ['E', 'G', 'C'], midi: [64, 67, 72] },
    { notes: ['G', 'C', 'E'], midi: [67, 72, 76] },
  ]);
});

it('preserves seventh chord spelling and places the seventh in the bass in third inversion', () => {
  const [chord] = diatonicChords(getScale('F#', 'major'), 'seventh');
  expect(chordInversions(chord)[3]).toEqual({
    notes: ['E#', 'F#', 'A#', 'C#'],
    midi: [77, 78, 82, 85],
  });
});
describe('scale and diatonic harmony', () => {
  for (const root of ROOTS) for (const id of ['major','minor'] as const) {
    it(`${root} ${id} has seven spelled notes and seven stacked-third chords`, () => {
      const scale = getScale(root,id);
      expect(scale.notes).toHaveLength(7);
      expect(new Set(scale.notes.map(n => n[0])).size).toBe(7);
      expect(scale.steps).toEqual(id === 'major' ? ['W','W','H','W','W','W','H'] : ['W','H','W','W','H','W','W']);
      for (const type of ['triad','seventh'] as const) {
        const chords = diatonicChords(scale,type);
        expect(chords).toHaveLength(7);
        chords.forEach((chord,i) => {
          expect(chord.root).toBe(scale.notes[i]);
          expect(chord.notes).toHaveLength(type === 'triad' ? 3 : 4);
          expect(chord.notes.every(note => scale.notes.includes(note))).toBe(true);
          expect(chord.offsets[0]).toBe(0);
        });
      }
    });
  }
  it('maps major triads and sevenths to the correct qualities and Roman numerals', () => {
    const scale = getScale('C','major');
    expect(diatonicChords(scale,'triad').map(c => c.roman)).toEqual(['I','ii','iii','IV','V','vi','vii°']);
    expect(diatonicChords(scale,'seventh').map(c => c.roman)).toEqual(['Imaj7','ii7','iii7','IVmaj7','V7','vi7','viiø7']);
  });
  it('spells D flat major and its diminished seventh-degree triad', () => {
    const scale = getScale('Db','major');
    expect(scale.notes).toEqual(['Db','Eb','F','Gb','Ab','Bb','C']);
    expect(diatonicChords(scale,'triad').map(c => c.symbol)).toEqual(['Db','Ebm','Fm','Gb','Ab','Bbm','Cdim']);
    expect(diatonicChords(scale,'triad')[6].notes).toEqual(['C','Eb','Gb']);
  });
  it('spells F sharp major with E sharp', () => { expect(getScale('F#','major').notes).toEqual(['F#','G#','A#','B','C#','D#','E#']); });
  it('distinguishes minor thirds, diminished fifths, and seventh intervals', () => {
    const c = diatonicChords(getScale('Db','major'),'triad')[6];
    expect(c.offsets).toEqual([0,3,6]);
    expect(c.formula).toEqual(['1','♭3','♭5']);
    expect(diatonicChords(getScale('C','major'),'seventh')[4].offsets).toEqual([0,4,7,10]);
  });
});
describe('generated progressions', () => {
  it('generates distinct, in-scale sequences that resolve to the tonic in every key', () => {
    for (const root of ROOTS) for (const id of ['major', 'minor'] as const) {
      const scale = getScale(root, id);
      let previous = generateProgression(0);
      for (let index = 0; index < 16; index++) {
        const degrees = generateProgression(index / 16, previous);
        expect(degrees).not.toEqual(previous);
        expect(parseProgressionId(progressionId(degrees))).toEqual(degrees);
        const chords = generatedChords(scale, degrees);
        expect(chords).toHaveLength(4);
        expect(chords[3].root).toBe(root);
        for (const [position, chord] of chords.entries()) {
          expect(chord.root).not.toBe(chords[position - 1]?.root);
          expect(chord.notes.every(note => scale.notes.includes(note))).toBe(true);
        }
        previous = degrees;
      }
    }
  });

  it('reharmonizes a shared sequence in the selected scale with its diatonic spelling', () => {
    const degrees = [1, 4, 7, 1] as const;
    const major = generatedChords(getScale('F#', 'major'), degrees);
    expect(major.map(chord => chord.symbol)).toEqual(['F#', 'B', 'E#dim', 'F#']);
    const minor = generatedChords(getScale('Db', 'minor'), degrees);
    expect(minor.map(chord => chord.symbol)).toEqual(['Dbm', 'Gbm', 'Cb', 'Dbm']);
    expect(minor.map(chord => chord.roman)).toEqual(['i', 'iv', '♭VII', 'i']);
  });

  it('rejects invalid generated links', () => {
    for (const id of ['gen-147', 'gen-14711', 'gen-0471', 'gen-1441', 'gen-1411', 'gen-1472', 'gen-1471\n']) {
      expect(parseProgressionId(id)).toBeUndefined();
    }
  });
});

describe('curated progressions', () => {
  it('transposes every template to all twelve supported roots', () => {
    for (const root of ROOTS) for (const template of progressions) {
      const chords = template.chords.map(spec => chordFromSpec(getScale(root,'major'),spec));
      expect(chords).toHaveLength(template.chords.length);
      expect(chords.every(c => c.notes.length >= 3 && c.symbol.length > 0)).toBe(true);
    }
  });
  it('shows borrowed and chromatic chords', () => {
    const scale = getScale('C','major');
    const bittersweet = progressions.find(p => p.id === 'bittersweet')!;
    expect(bittersweet.chords.map(c => chordFromSpec(scale,c).diatonic)).toEqual([true,true,false,true]);
    const cinematic = progressions.find(p => p.id === 'cinematic')!;
    expect(cinematic.chords.map(c => chordFromSpec(scale,c).symbol)).toEqual(['C','Ab','Eb','Bb']);
  });
  it('keeps Falling slash bass explicit through transposition', () => {
    const falling = progressions.find(p => p.id === 'falling')!;
    expect(falling.chords.map(c => chordFromSpec(getScale('C','major'),c).symbol)).toEqual(['C','G/B','Am','Am/G','F','Fm','C']);
    expect(falling.chords.map(c => chordFromSpec(getScale('D','major'),c).symbol)).toEqual(['D','A/C#','Bm','Bm/A','G','Gm','D']);
  });
  it('handles extended quality and Roman symbols', () => {
    expect(roman(7,'half-diminished7')).toBe('viiø7');
    expect(chordFromSpec(getScale('C','major'),{degree:1,quality:'major9'}).notes).toEqual(['C','E','G','B','D']);
    expect(pretty('F#maj7/Bb')).toBe('F♯maj7/B♭');
  });
});
describe('keyboard and URL state', () => {
  it('positions twenty-five semitone keys across fifteen whites', () => {
    expect(pianoKeys()).toHaveLength(25);
    expect(pianoKeys().filter(n => !isBlack(n))).toHaveLength(15);
    expect(whiteIndex(48)).toBe(0);
    expect(whiteIndex(49)).toBe(1);
    expect(whiteIndex(72)).toBe(14);
    expect(midiFor('E#',4)).toBe(65);
    expect(chroma('E#')).toBe(chroma('F'));
  });
  it('accepts valid share state and ignores invalid values', () => {
    expect(readUrl('?key=Db&scale=minor&progression=falling')).toEqual({key:'Db',scale:'minor',progression:'falling'});
    expect(readUrl('?key=H&scale=other')).toEqual({key:undefined,scale:undefined,progression:undefined});
  });
});
