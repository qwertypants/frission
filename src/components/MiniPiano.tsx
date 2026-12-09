import { chroma, isBlack, pianoKeys, pretty, whiteIndex } from '../lib/music-theory';

export function MiniPiano({ notes, root, startMidi, onPlayNote }: { notes: string[]; root: string; startMidi?: number; onPlayNote?: (note: string, octave: number) => void }) {
  const tones = new Map(notes.map(note => [chroma(note), note]));
  const rootChroma = chroma(root);
  const start = startMidi ?? 60 + rootChroma;
  const end = start + (onPlayNote ? 12 : 11);
  const blackKeyWidth = 0.66;
  const leftEdge = isBlack(start) ? blackKeyWidth / 2 : 0;
  const rightEdge = isBlack(end) ? blackKeyWidth / 2 : 0;
  const width = whiteIndex(end + 1, start) + leftEdge + rightEdge;
  return (
    <span className="mini-piano" role={onPlayNote ? 'group' : undefined} aria-label={onPlayNote ? 'Scale keyboard' : undefined} aria-hidden={!onPlayNote || undefined}>
      {pianoKeys(start, end).map(midi => {
        const pitchClass = midi % 12;
        const note = tones.get(pitchClass);
        const black = isBlack(midi);
        const octave = Math.floor(midi / 12) - 1;
        const keyProps = {
          'data-pc': pitchClass,
          className: `mini-key ${black ? 'mini-black' : 'mini-white'}${note ? ' tone' : ''}${pitchClass === rootChroma ? ' root' : ''}`,
          style: {
            left: `${(leftEdge + whiteIndex(midi, start)) / width * 100}%`,
            width: `${(black ? blackKeyWidth : 1) / width * 100}%`,
          },
        };
        const label = note && <span className="mini-note">{pretty(note)}</span>;
        if (note && onPlayNote) {
          return (
            <button key={midi} {...keyProps} type="button" aria-label={`Play ${pretty(note)}${midi === end ? ' (upper octave)' : ''}`} onClick={() => onPlayNote(note, octave)}>
              {label}
            </button>
          );
        }
        return <span key={midi} {...keyProps}>{label}</span>;
      })}
    </span>
  );
}
