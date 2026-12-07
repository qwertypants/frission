import { chroma, isBlack, pianoKeys, pretty, whiteIndex, type Chord } from '../lib/music-theory';
import { playNote } from '../lib/audio/engine';
const keys = pianoKeys(48,72);
const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export function Piano({ chord, scaleNotes, volume }: { chord?: Chord; scaleNotes: string[]; volume: number }) {
  const tones = chord?.notes ?? scaleNotes;
  const active = (midi: number) => tones.some(n => chroma(n) === midi % 12);
  const root = (midi: number) => chord ? chroma(chord.root) === midi % 12 : chroma(scaleNotes[0]) === midi % 12;
  const renderKey = (midi: number) => {
    const black = isBlack(midi);
    const index = whiteIndex(midi);
    const name = `${names[midi % 12]}${Math.floor(midi / 12) - 1}`;
    return <button key={midi} type="button" className={`piano-key ${black ? 'black' : 'white'} ${active(midi) ? 'active' : ''} ${root(midi) && active(midi) ? 'root' : ''}`} style={{ left: black ? `calc(${index} * (100% / 15) - 2.05%)` : `calc(${index} * (100% / 15))` }} aria-label={`Play ${name}`} onClick={() => void playNote(names[midi % 12], volume, Math.floor(midi / 12) - 1)}><span>{midi % 12 === 0 ? pretty(name) : ''}</span></button>;
  };
  return <div className="piano-shell"><div className="piano-legend"><span><i className="legend-dot root-dot"/>Root</span><span><i className="legend-dot tone-dot"/>Chord tone</span></div><div className="piano" role="group" aria-label="Two octave interactive piano keyboard">{keys.filter(m => !isBlack(m)).map(renderKey)}{keys.filter(isBlack).map(renderKey)}</div><p className="piano-hint">Tap a key to hear it. Tab and Enter work too.</p></div>;
}
