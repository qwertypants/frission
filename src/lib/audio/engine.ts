import { midiFor, type Chord } from '../music-theory';
import type * as ToneType from 'tone';
export type StrumMode = 'slow' | 'current' | 'together';
export type Instrument = 'guitar' | 'piano';
const outputLevelDb = -12;
let tone: typeof ToneType | null = null;
let synth: ToneType.Sampler | null = null;
let output: ToneType.Volume | null = null;
let instrument: Instrument = 'piano';
let loading: Promise<void> | null = null;
let timers: number[] = [];
let generation = 0;
const callbacks = new Set<(value: boolean) => void>();
function setPlaying(value: boolean) { callbacks.forEach(cb => cb(value)); }
export function onPlaybackChange(callback: (value: boolean) => void) { callbacks.add(callback); return () => { callbacks.delete(callback); }; }
async function ready() {
  tone ??= await import('tone');
  await tone.start();
  if (!output) output = new tone.Volume(outputLevelDb).toDestination();
  if (!synth && !loading) {
    const notes = ['C2','Eb2','Gb2','A2','C3','Eb3','Gb3','A3','C4','Eb4','Gb4','A4','C5','Eb5','Gb5','A5','C6','Eb6'];
    const urls = Object.fromEntries(notes.map(note => [note, `${note}.mp3`]));
    loading = new Promise<void>((resolve, reject) => {
      synth = new tone!.Sampler({ urls, baseUrl: `${import.meta.env.BASE_URL}samples/${instrument}/`, onload: resolve, onerror: reject }).connect(output!);
    });
  }
  await loading;
  return tone;
}
export function stop() { generation++; timers.forEach(clearTimeout); timers = []; synth?.releaseAll(); setPlaying(false); }
export function selectInstrument(value: Instrument) {
  if (instrument === value) return;
  stop();
  synth?.dispose();
  synth = null;
  loading = null;
  instrument = value;
}
function hz(midi: number) { return tone!.Frequency(midi, 'midi').toFrequency(); }
export async function playNote(note: string, octave = 4) { const run = generation; await ready(); if (run === generation) synth?.triggerAttackRelease(hz(midiFor(note, octave)), '8n'); }
function voiced(chord: Chord, previous?: number[]): number[] {
  const notes = chord.notes.map(n => midiFor(n, 4));
  if (!previous) return withBass(chord, notes);
  const choices = [-12,0,12].map(shift => notes.map(n => n + shift));
  return withBass(chord, choices.reduce((best, next) => score(next, previous) < score(best, previous) ? next : best));
}
function withBass(chord: Chord, notes: number[]) { if (!chord.bass) return notes; let bass = midiFor(chord.bass, 3); while (bass >= Math.min(...notes)) bass -= 12; return [bass, ...notes]; }
function score(next: number[], previous: number[]) { return next.reduce((sum, n) => sum + Math.min(...previous.map(p => Math.abs(n-p))), 0); }
export function playChord(chord: Chord, strum: StrumMode = 'together') {
  return playVoicing(voiced(chord), strum);
}
export async function playVoicing(notes: number[], strum: StrumMode = 'together') {
  stop(); const run = generation; await ready(); if (run !== generation) return;
  if (strum === 'together') synth?.triggerAttackRelease(notes.map(hz), '2n');
  else scheduleStrum(notes, strum === 'slow' ? 220 : 110, '4n');
}
function scheduleStrum(notes: number[], gap: number, duration: '4n' | '8n') {
  notes.forEach((note, index) => {
    timers.push(window.setTimeout(() => synth?.triggerAttackRelease(hz(note), duration), index * gap));
  });
}
export async function playProgression(chords: Chord[], tempo: number, strum: StrumMode, onStep: (step: number) => void) {
  stop(); const run = generation; await ready(); if (run !== generation) return; setPlaying(true);
  const beat = 60000 / tempo;
  let previous: number[] | undefined;
  chords.forEach((chord, i) => {
    const notes = voiced(chord, previous); previous = notes;
    timers.push(window.setTimeout(() => {
      onStep(i);
      if (strum === 'together') synth?.triggerAttackRelease(notes.map(hz), beat / 1000 * 1.65);
      else scheduleStrum(notes, strum === 'slow' ? beat / 3 : beat / 4, '8n');
    }, i * beat * 2));
  });
  timers.push(window.setTimeout(() => { onStep(-1); setPlaying(false); }, chords.length * beat * 2));
}
export function dispose() { stop(); synth?.dispose(); output?.dispose(); synth = null; output = null; loading = null; }
