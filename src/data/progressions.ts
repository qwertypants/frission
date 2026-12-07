import type { ChordSpec, Root } from '../lib/music-theory';
export type ProgressionTemplate = { id: string; name: string; mood: string; technique: string; explanation: string; chords: ChordSpec[] };
const d = (degree: number, quality: ChordSpec['quality'], alter = 0, bass?: ChordSpec['bass']): ChordSpec => ({ degree, quality, alter, bass });
export const progressions: ProgressionTemplate[] = [
  { id:'bittersweet', name:'Bittersweet', mood:'Nostalgic · tender', technique:'Borrowed chord', explanation:'The minor iv comes from the parallel minor key. Its lowered sixth scale tone slips gently back to I.', chords:[d(1,'major'),d(4,'major'),d(4,'minor'),d(1,'major')] },
  { id:'nostalgia', name:'Nostalgia', mood:'Reflective', technique:'Modal interchange', explanation:'The shift from IV to borrowed iv changes one note by a semitone, giving the return home a wistful edge.', chords:[d(1,'major'),d(3,'minor'),d(4,'major'),d(4,'minor')] },
  { id:'dreamlike', name:'Dreamlike', mood:'Ethereal', technique:'Extended harmony', explanation:'Sevenths and a ninth soften the edges. Borrowed minor iv6 adds a chromatic color before Imaj9.', chords:[d(1,'major7'),d(4,'major7'),d(4,'minor6'),d(1,'major9')] },
  { id:'longing', name:'Longing', mood:'Unresolved', technique:'Deceptive cadence', explanation:'V points toward I, but vi arrives instead. The expected resolution is deferred.', chords:[d(1,'major'),d(4,'major'),d(5,'major'),d(6,'minor')] },
  { id:'cinematic', name:'Cinematic', mood:'Expansive · dramatic', technique:'Borrowed chords', explanation:'Three major chords borrowed from the parallel minor move through wide harmonic colors before returning.', chords:[d(1,'major'),d(6,'major',-1),d(3,'major',-1),d(7,'major',-1)] },
  { id:'weightless', name:'Weightless', mood:'Surreal', technique:'Chromatic mediants', explanation:'Major seventh chords with roots a third apart share tones while changing the tonal center unexpectedly.', chords:[d(1,'major7'),d(3,'major7'),d(6,'major7',-1),d(1,'major7')] },
  { id:'coming-home', name:'Coming Home', mood:'Warm resolution', technique:'Circle motion', explanation:'Roots descend by fifths through diatonic seventh chords. V7 finally resolves to Imaj7.', chords:[d(3,'minor7'),d(6,'minor7'),d(2,'minor7'),d(5,'dominant7'),d(1,'major7')] },
  { id:'falling', name:'Falling', mood:'Melancholic', technique:'Descending bass line', explanation:'The bass walks down C–B–A–G–F in C major. Borrowed iv adds a final ache before home.', chords:[d(1,'major'),d(5,'major',0,{degree:7}),d(6,'minor'),d(6,'minor',0,{degree:5,label:'♭7'}),d(4,'major'),d(4,'minor'),d(1,'major')] },
];
export function progressionUrl(root: Root, id: string): string { const params = new URLSearchParams({ key: root, progression: id }); return `?${params}`; }
