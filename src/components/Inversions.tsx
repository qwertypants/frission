import { Play } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { playVoicing, type Instrument, type StrumMode } from '../lib/audio/engine';
import { chordInversions, pretty, qualityLabel, type Chord, type ChordType } from '../lib/music-theory';
import { InstrumentDiagram } from './InstrumentDiagram';

const positions = ['Root position', 'First inversion', 'Second inversion', 'Third inversion'];

type InversionsProps = {
  triads: Chord[];
  sevenths: Chord[];
  chord: Chord;
  chordType: ChordType;
  strum: StrumMode;
  instrument: Instrument;
  onSelect: (chord: Chord, type: ChordType) => void;
};

export function Inversions({ triads, sevenths, chord, chordType, strum, instrument, onSelect }: InversionsProps) {
  const picker = useRef<HTMLDivElement>(null);
  const selectedButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const strip = picker.current;
    const button = selectedButton.current;
    if (!strip || !button) return;
    const viewport = strip.getBoundingClientRect();
    const tile = button.getBoundingClientRect();
    if (tile.left < viewport.left + 4) strip.scrollLeft += tile.left - viewport.left - 4;
    if (tile.right > viewport.right - 4) strip.scrollLeft += tile.right - viewport.right + 4;
  }, [chord.degree, chordType]);

  const groups = [
    { type: 'triad', label: 'Triads', chords: triads },
    { type: 'seventh', label: 'Sevenths', chords: sevenths },
  ] as const;
  return (
    <div className="inversions">
      <div ref={picker} className="inversion-picker" role="group" aria-label="Choose chord">
        {groups.map(group => (
          <div key={group.type} className="inversion-choices" role="group" aria-label={group.label}>
            {group.chords.map(choice => {
              const selected = chordType === group.type && chord.degree === choice.degree;
              return (
                <button key={choice.degree} ref={selected ? selectedButton : undefined} type="button" className={`focus-chord${selected ? ' selected' : ''}`}
                  aria-pressed={selected} aria-label={`${pretty(choice.symbol)}, ${choice.roman}, ${qualityLabel(choice.quality)}`}
                  onClick={() => onSelect(choice, group.type)}>
                  <span className="focus-chord-top"><strong>{pretty(choice.symbol)}</strong><span>{choice.roman}</span></span>
                  <InstrumentDiagram instrument={instrument} notes={choice.notes} root={choice.root} />
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="focus-chord-grid" role="group" aria-label="Play inversions">
        {chordInversions(chord).map(({ notes, midi }, index) => (
          <button type="button" className="focus-chord inversion-card" key={positions[index]}
            onClick={() => void playVoicing(midi, strum)}>
            <span className="inversion-position"><Play size={13} aria-hidden="true" /><span className="sr-only">Play </span>{positions[index]}</span>
            <strong>{pretty(index ? `${chord.symbol}/${notes[0]}` : chord.symbol)}</strong>
            <InstrumentDiagram instrument={instrument} notes={notes} root={chord.root} bass={notes[0]} startMidi={midi[0]} />
            <span className="sr-only">{notes.map(pretty).join(' · ')}</span>
            <span>Bass {pretty(notes[0])}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
