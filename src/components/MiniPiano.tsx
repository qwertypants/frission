import { chroma, isBlack, pretty, whiteIndex, type Chord } from '../lib/music-theory';

const pitches = Array.from({ length: 12 }, (_, index) => index);

/** A fixed C-to-B keyboard map lets players compare chord tones across degrees. */
export function MiniPiano({ chord }: { chord: Chord }) {
  const tones = new Map(chord.notes.map(note => [chroma(note), note]));
  const root = chroma(chord.root);
  return (
    <span className="mini-piano" aria-hidden="true">
      {pitches.map(pitchClass => {
        const midi = 60 + pitchClass;
        const note = tones.get(pitchClass);
        return (
          <span
            key={pitchClass}
            data-pc={pitchClass}
            className={`mini-key ${isBlack(midi) ? 'mini-black' : 'mini-white'}${note ? ' tone' : ''}${pitchClass === root ? ' root' : ''}`}
            style={{ left: `${whiteIndex(midi, 60) / 7 * 100}%` }}
          >
            {note && <span className="mini-note">{pretty(note)}</span>}
          </span>
        );
      })}
    </span>
  );
}
