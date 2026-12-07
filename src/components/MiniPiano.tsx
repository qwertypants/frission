import { chroma, isBlack, whiteIndex, type Chord } from '../lib/music-theory';

const pitches = Array.from({ length: 12 }, (_, index) => index);

/** A fixed C-to-B keyboard map lets players compare chord tones across degrees. */
export function MiniPiano({ chord }: { chord: Chord }) {
  const tones = new Set(chord.notes.map(chroma));
  const root = chroma(chord.root);
  const key = (pitchClass: number) => {
    const black = isBlack(60 + pitchClass);
    const index = whiteIndex(60 + pitchClass, 60);
    return <span key={pitchClass} data-pc={pitchClass} className={`mini-key ${black ? 'mini-black' : 'mini-white'} ${tones.has(pitchClass) ? 'tone' : ''} ${pitchClass === root ? 'root' : ''}`} style={{ left: black ? `calc(${index} * (100% / 7) - 4.5%)` : `calc(${index} * (100% / 7))` }} />;
  };
  return <span className="mini-piano" aria-hidden="true">{pitches.filter(pc => !isBlack(60 + pc)).map(key)}{pitches.filter(pc => isBlack(60 + pc)).map(key)}</span>;
}
