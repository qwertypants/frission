import { chroma, isBlack, pretty, whiteIndex } from '../lib/music-theory';

const pitches = Array.from({ length: 12 }, (_, index) => index);

export function MiniPiano({ notes, root }: { notes: string[]; root: string }) {
  const tones = new Map(notes.map(note => [chroma(note), note]));
  const rootChroma = chroma(root);
  return (
    <span className="mini-piano" aria-hidden="true">
      {pitches.map(pitchClass => {
        const midi = 60 + pitchClass;
        const note = tones.get(pitchClass);
        return (
          <span
            key={pitchClass}
            data-pc={pitchClass}
            className={`mini-key ${isBlack(midi) ? 'mini-black' : 'mini-white'}${note ? ' tone' : ''}${pitchClass === rootChroma ? ' root' : ''}`}
            style={{ left: `${whiteIndex(midi, 60) / 7 * 100}%` }}
          >
            {note && <span className="mini-note">{pretty(note)}</span>}
          </span>
        );
      })}
    </span>
  );
}
