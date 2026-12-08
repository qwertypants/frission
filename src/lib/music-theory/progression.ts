import { chordFromSpec, diatonicChords, getScale, type ChordSpec, type ScaleInfo } from './index';

export type ProgressionDegrees = readonly [number, number, number, 1];

// Start on the tonic or a tonic substitute, move away, then return via V or VII.
const openings = [1, 3, 6];
const departures = [2, 4, 6];
const approaches = [5, 7];
const sequences = openings.flatMap(opening =>
  departures.filter(departure => departure !== opening).flatMap(departure =>
    approaches.map((approach): ProgressionDegrees => [opening, departure, approach, 1]),
  ),
);

export function progressionId(degrees: ProgressionDegrees): string {
  return `gen-${degrees.join('')}`;
}

export function parseProgressionId(id: string | undefined): ProgressionDegrees | undefined {
  if (!id || id.length !== 8 || !/^gen-[1-7]{2}[2-7]1$/.test(id)) return undefined;
  const [first, second, third] = Array.from(id.slice(4), Number);
  if (first === second || second === third) return undefined;
  return [first, second, third, 1];
}

export function generateProgression(sample: number, previous?: ProgressionDegrees): ProgressionDegrees {
  const previousId = previous && progressionId(previous);
  const choices = sequences.filter(degrees => progressionId(degrees) !== previousId);
  return choices[Math.floor(sample * choices.length)];
}

export function generatedChords(scale: ScaleInfo, degrees: ProgressionDegrees) {
  const major = scale.id === 'major' ? scale : getScale(scale.root, 'major');
  const triads = diatonicChords(scale, 'triad');
  return degrees.map(degree => {
    const alter = scale.formula[degree - 1].startsWith('♭') ? -1 : 0;
    const spec: ChordSpec = { degree, alter, quality: triads[degree - 1].quality };
    return { ...chordFromSpec(major, spec), diatonic: true };
  });
}
