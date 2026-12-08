import { Play } from 'lucide-react';
import { playVoicing } from '../lib/audio/engine';
import { chordInversions, pretty, type Chord, type ChordType } from '../lib/music-theory';

const positions = ['Root position', 'First inversion', 'Second inversion', 'Third inversion'];

type InversionsProps = {
  triads: Chord[];
  sevenths: Chord[];
  chord: Chord;
  chordType: ChordType;
  arpeggiate: boolean;
  onSelect: (chord: Chord, type: ChordType) => void;
};

export function Inversions({ triads, sevenths, chord, chordType, arpeggiate, onSelect }: InversionsProps) {
  const groups = [
    { type: 'triad', label: 'Triads', chords: triads },
    { type: 'seventh', label: 'Sevenths', chords: sevenths },
  ] as const;
  const options = groups.flatMap(group => group.chords.map(choice => ({
    choice,
    type: group.type,
    value: `${group.type}:${choice.degree}`,
  })));

  return (
    <div className="inversions">
      <label className="inversion-picker">
        Chord
        <select value={`${chordType}:${chord.degree}`} onChange={event => {
          const option = options.find(item => item.value === event.target.value);
          if (option) onSelect(option.choice, option.type);
        }}>
          {groups.map(group => (
            <optgroup key={group.type} label={group.label}>
              {options.filter(option => option.type === group.type).map(({ choice, value }) => (
                <option key={value} value={value}>{pretty(choice.symbol)} · {choice.roman}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <p>Notes are ordered from bass to treble.</p>
      <div className="focus-chord-grid">
        {chordInversions(chord).map(({ notes, midi }, index) => (
          <button type="button" className="focus-chord inversion-card" key={positions[index]}
            onClick={() => void playVoicing(midi, arpeggiate)}>
            <span className="inversion-position"><Play size={13} aria-hidden="true" /><span className="sr-only">Play </span>{positions[index]}</span>
            <strong>{pretty(index ? `${chord.symbol}/${notes[0]}` : chord.symbol)}</strong>
            <span>{notes.map(pretty).join(' · ')}</span>
            <span>Bass {pretty(notes[0])}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
