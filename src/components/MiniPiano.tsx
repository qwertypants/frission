import { chroma, isBlack, pretty, whiteIndex } from '../lib/music-theory';

const pitches = Array.from({ length: 12 }, (_, index) => index);

export function MiniPiano({ notes, root, onPlayNote }: { notes: string[]; root: string; onPlayNote?: (note: string) => void }) {
  const tones = new Map(notes.map(note => [chroma(note), note]));
  const rootChroma = chroma(root);
  return (
    <span className="mini-piano" role={onPlayNote ? 'group' : undefined} aria-label={onPlayNote ? 'Scale keyboard' : undefined} aria-hidden={!onPlayNote || undefined}>
      {pitches.map(pitchClass => {
        const midi = 60 + pitchClass;
        const note = tones.get(pitchClass);
        const keyProps = {
          'data-pc': pitchClass,
          className: `mini-key ${isBlack(midi) ? 'mini-black' : 'mini-white'}${note ? ' tone' : ''}${pitchClass === rootChroma ? ' root' : ''}`,
          style: { left: `${whiteIndex(midi, 60) / 7 * 100}%` },
        };
        const label = note && <span className="mini-note">{pretty(note)}</span>;
        if (note && onPlayNote) {
          return (
            <button key={pitchClass} {...keyProps} type="button" aria-label={`Play ${pretty(note)}`} onClick={() => onPlayNote(note)}>
              {label}
            </button>
          );
        }
        return <span key={pitchClass} {...keyProps}>{label}</span>;
      })}
    </span>
  );
}
