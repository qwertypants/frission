import { chroma, pretty } from '../lib/music-theory';
import type { Instrument } from '../lib/audio/engine';
import { MiniPiano } from './MiniPiano';

type Props = {
  instrument: Instrument;
  notes: string[];
  root: string;
  bass?: string;
  startMidi?: number;
  onPlayNote?: (note: string, octave: number) => void;
};

const strings = [64, 59, 55, 50, 45, 40]; // High E to low E, standard tuning.
const stringNames = ['high E', 'B', 'G', 'D', 'A', 'low E'];

export function InstrumentDiagram({ instrument, notes, root, bass, startMidi, onPlayNote }: Props) {
  if (instrument === 'piano') return <MiniPiano notes={notes} root={root} startMidi={startMidi} onPlayNote={onPlayNote}/>;

  const tones = new Map(notes.map(note => [chroma(note), note]));
  const rootChroma = chroma(root);
  const bassChroma = bass === undefined ? -1 : chroma(bass);
  return (
    <span className={`mini-fretboard${onPlayNote ? ' playable' : ''}`}
      role={onPlayNote ? 'group' : undefined} aria-label={onPlayNote ? 'Scale fretboard' : undefined}
      aria-hidden={onPlayNote ? undefined : true}>
      {strings.map((open, stringIndex) =>
        Array.from({ length: 6 }, (_, fret) => {
          const midi = open + fret;
          const pitchClass = midi % 12;
          const note = tones.get(pitchClass);
          const octave = Math.floor(midi / 12) - 1;
          const className = `fret-position${note ? ' tone' : ''}${pitchClass === rootChroma && note ? ' root' : ''}${pitchClass === bassChroma && note ? ' bass' : ''}`;
          const content = note && <span className="fret-note">{pretty(note)}</span>;
          if (note && onPlayNote) return <button key={`${stringIndex}-${fret}`} type="button" className={className}
            data-pc={pitchClass} aria-label={`Play ${pretty(note)}, ${stringNames[stringIndex]} string, fret ${fret}`}
            onClick={() => onPlayNote(note, octave)}>{content}</button>;
          return <span key={`${stringIndex}-${fret}`} className={className} data-pc={note ? pitchClass : undefined}>{content}</span>;
        })
      )}
    </span>
  );
}
