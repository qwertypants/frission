import { midiFor, type Chord } from '../music-theory';
import type * as ToneType from 'tone';
let tone: typeof ToneType | null = null;
let synth: ToneType.PolySynth | null = null;
let output: ToneType.Volume | null = null;
let timers: number[] = [];
let generation = 0;
const callbacks = new Set<(value: boolean) => void>();
function setPlaying(value: boolean) { callbacks.forEach(cb => cb(value)); }
export function onPlaybackChange(callback: (value: boolean) => void) { callbacks.add(callback); return () => { callbacks.delete(callback); }; }
async function ready(volume: number) {
  tone ??= await import('tone');
  await tone.start();
  if (!output) { output = new tone.Volume(volume).toDestination(); synth = new tone.PolySynth(tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.018, decay: 0.28, sustain: 0.22, release: 1.2 } }).connect(output); }
  output.volume.value = volume;
  return tone;
}
export function setVolume(value: number) { if (output) output.volume.value = value; }
export function stop() { generation++; timers.forEach(clearTimeout); timers = []; synth?.releaseAll(); setPlaying(false); }
function hz(midi: number) { return tone!.Frequency(midi, 'midi').toFrequency(); }
export async function playNote(note: string, volume: number, octave = 4) { await ready(volume); synth?.triggerAttackRelease(hz(midiFor(note, octave)), '8n'); }
function voiced(chord: Chord, previous?: number[]): number[] {
  const notes = chord.notes.map(n => midiFor(n, 4));
  if (!previous) return withBass(chord, notes);
  const choices = [-12,0,12].map(shift => notes.map(n => n + shift));
  return withBass(chord, choices.reduce((best, next) => score(next, previous) < score(best, previous) ? next : best));
}
function withBass(chord: Chord, notes: number[]) { if (!chord.bass) return notes; let bass = midiFor(chord.bass, 3); while (bass >= Math.min(...notes)) bass -= 12; return [bass, ...notes]; }
function score(next: number[], previous: number[]) { return next.reduce((sum, n) => sum + Math.min(...previous.map(p => Math.abs(n-p))), 0); }
export async function playChord(chord: Chord, volume: number, arpeggiate = false) {
  stop(); const run = generation; await ready(volume); if (run !== generation) return; const notes = voiced(chord);
  if (arpeggiate) notes.forEach((n,i) => { timers.push(window.setTimeout(() => synth?.triggerAttackRelease(hz(n), '4n'), i * 110)); });
  else synth?.triggerAttackRelease(notes.map(hz), '2n');
}
export async function playProgression(chords: Chord[], tempo: number, volume: number, arpeggiate: boolean, onStep: (step: number) => void) {
  stop(); const run = generation; await ready(volume); if (run !== generation) return; setPlaying(true);
  const beat = 60000 / tempo;
  let previous: number[] | undefined;
  chords.forEach((chord, i) => {
    const notes = voiced(chord, previous); previous = notes;
    timers.push(window.setTimeout(() => { onStep(i); if (arpeggiate) notes.forEach((note,j) => timers.push(window.setTimeout(() => synth?.triggerAttackRelease(hz(note),'8n'), j * beat / 4))); else synth?.triggerAttackRelease(notes.map(hz), beat / 1000 * 1.65); }, i * beat * 2));
  });
  timers.push(window.setTimeout(() => { onStep(-1); setPlaying(false); }, chords.length * beat * 2));
}
export function dispose() { stop(); synth?.dispose(); output?.dispose(); synth = null; output = null; }
