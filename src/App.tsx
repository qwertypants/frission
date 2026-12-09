import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { InstrumentDiagram } from './components/InstrumentDiagram';
import { Inversions } from './components/Inversions';
import { ChevronDown, Moon, Pause, Play, RefreshCw, Sun } from 'lucide-react';
import { progressions, type ProgressionTemplate } from './data/progressions';
import { dispose, onPlaybackChange, playChord, playNote, playProgression, selectInstrument, stop, type Instrument, type StrumMode } from './lib/audio/engine';
import { chordFromSpec, diatonicChords, explainQuality, getScale, pretty, qualityLabel, ROOTS, type Chord, type ChordType, type Root, type ScaleId } from './lib/music-theory';
import { generatedChords, generateProgression, parseProgressionId, progressionId, type ProgressionDegrees } from './lib/music-theory/progression';
import { readPreferences, readUrl, savePreferences, writeUrl, type Preferences } from './lib/storage';

const initialUrl = readUrl(location.search);
const savedPreferences = readPreferences();
const initialPreferences = { ...savedPreferences, key: initialUrl.key ?? savedPreferences.key, scale: initialUrl.scale ?? savedPreferences.scale };
type Progression = { kind: 'generated'; degrees: ProgressionDegrees } | { kind: 'preset'; preset: ProgressionTemplate };

function initialProgression(): Progression {
  const preset = progressions.find(item => item.id === initialUrl.progression);
  if (preset) return { kind: 'preset', preset };
  return { kind: 'generated', degrees: parseProgressionId(initialUrl.progression) ?? generateProgression(Math.random()) };
}

type ExploreTab = 'triads' | 'sevenths' | 'inversions' | 'scale';
const exploreTabs: { id: ExploreTab; label: string }[] = [{ id: 'triads', label: 'Triads' }, { id: 'sevenths', label: 'Sevenths' }, { id: 'inversions', label: 'Inversions' }, { id: 'scale', label: 'Scale' }];

const strumModes = [
  { mode: 'slow', label: 'Slow strum', spacing: 4 },
  { mode: 'current', label: 'Current strum', spacing: 2 },
  { mode: 'together', label: 'Together', spacing: 0 },
] as const satisfies ReadonlyArray<{ mode: StrumMode; label: string; spacing: number }>;

function App() {
  const [prefs, setPrefs] = useState<Preferences>(initialPreferences);
  const [view, setView] = useState<'explore' | 'fission'>(initialUrl.progression ? 'fission' : 'explore');
  const [selectedDegree, setSelectedDegree] = useState(1);
  const [exploreTab, setExploreTab] = useState<ExploreTab>(initialPreferences.chordType === 'seventh' ? 'sevenths' : 'triads');
  const [progression, setProgression] = useState(initialProgression);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const scale = useMemo(() => getScale(prefs.key, prefs.scale), [prefs.key, prefs.scale]);
  const triads = useMemo(() => diatonicChords(scale, 'triad'), [scale]);
  const sevenths = useMemo(() => diatonicChords(scale, 'seventh'), [scale]);
  const selected = (prefs.chordType === 'triad' ? triads : sevenths)[selectedDegree - 1];
  const preset = progression.kind === 'preset' ? progression.preset : undefined;
  const activeProgressionId = progression.kind === 'preset' ? progression.preset.id : progressionId(progression.degrees);
  const progressionChords = useMemo(() => {
    if (progression.kind === 'generated') return generatedChords(scale, progression.degrees);
    const major = getScale(scale.root, 'major');
    return progression.preset.chords.map(spec => chordFromSpec(major, spec));
  }, [scale, progression]);
  const update = (change: Partial<Preferences>) => setPrefs(current => ({ ...current, ...change }));

  useEffect(() => {
    savePreferences(prefs);
    document.documentElement.dataset.theme = prefs.theme;
    writeUrl(prefs.key, prefs.scale, view === 'fission' ? activeProgressionId : undefined);
  }, [prefs, view, activeProgressionId]);
  useEffect(() => onPlaybackChange(setPlaying), []);
  useEffect(() => () => dispose(), []);
  useEffect(() => selectInstrument(prefs.instrument), [prefs.instrument]);
  useEffect(() => { stop(); setStep(-1); }, [prefs.key, prefs.scale, view, activeProgressionId, prefs.strum]);

  const generate = () => {
    const sample = Math.random();
    setProgression(current => ({
      kind: 'generated',
      degrees: generateProgression(sample, current.kind === 'generated' ? current.degrees : undefined),
    }));
  };
  const toggleProgression = () => {
    if (playing) {
      stop();
      setStep(-1);
    } else {
      void playProgression(progressionChords, prefs.tempo, prefs.strum, setStep);
    }
  };

  const changeKeyAndScale = (value: string) => {
    const [key, scaleId] = value.split(':');
    update({ key: key as Root, scale: scaleId as ScaleId });
  };
  const selectChord = (chord: Chord, type: ChordType) => {
    setSelectedDegree(chord.degree);
    update({ chordType: type });
    void playChord(chord, prefs.strum);
  };
  const chooseExploreTab = (tab: ExploreTab) => {
    setExploreTab(tab);
    if (tab === 'triads') update({ chordType: 'triad' });
    if (tab === 'sevenths') update({ chordType: 'seventh' });
  };
  const onExploreTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = event.key === 'ArrowRight' ? (index + 1) % exploreTabs.length
      : event.key === 'ArrowLeft' ? (index - 1 + exploreTabs.length) % exploreTabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? exploreTabs.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    chooseExploreTab(exploreTabs[next].id);
    document.getElementById(`explore-tab-${exploreTabs[next].id}`)?.focus();
  };
  const playScaleNote = (note: string, octave?: number) => void playNote(note, octave);
  const chooseInstrument = (instrument: Instrument) => {
    if (prefs.instrument === instrument) return;
    selectInstrument(instrument);
    setStep(-1);
    update({ instrument });
  };

  const chordTiles = (items: Chord[], type: ChordType) => <div className="focus-chord-grid">{items.map(chord => <button key={chord.degree} className={`focus-chord ${selectedDegree === chord.degree && prefs.chordType === type ? 'selected' : ''}`} aria-pressed={selectedDegree === chord.degree && prefs.chordType === type} aria-label={`${type === 'triad' ? 'Triad' : 'Seventh chord'} ${chord.roman}, ${pretty(chord.symbol)}, ${qualityLabel(chord.quality)}. Notes ${chord.notes.map(pretty).join(', ')}. Select and play`} onClick={() => selectChord(chord, type)}><div className="focus-chord-top"><strong>{pretty(chord.symbol)}</strong><span>{chord.roman}</span></div><InstrumentDiagram instrument={prefs.instrument} notes={chord.notes} root={chord.root}/></button>)}</div>;


  return <div className="app-shell">
    <header className="site-header">
      <div className="header-main">
        <div className="brand-block"><a className="wordmark" href={import.meta.env.BASE_URL} aria-label="its fission home">its <em>fission.</em></a><p>Learn the rules. Discover the feeling.</p></div>
        <div className="header-actions">
          <div className="strum-controls" role="group" aria-label="Strum speed">
            {strumModes.map(({ mode, label, spacing }) => (
              <button key={mode} type="button" className="icon-button" title={label} aria-label={label}
                aria-pressed={prefs.strum === mode} onClick={() => update({ strum: mode })}>
                <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  {[0, 1, 2].map(row => <path key={row} d={`M${3 + row * spacing} ${5 + row * 5}h6`}/>)}
                </svg>
              </button>
            ))}
          </div>
          <button className="icon-button" aria-label={`Switch to ${prefs.theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => update({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })}>{prefs.theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}</button>
        </div>
      </div>
      <nav className="main-nav" aria-label="Primary navigation"><button className={view === 'explore' ? 'current' : ''} onClick={() => setView('explore')}>Explore</button><button className={view === 'fission' ? 'current' : ''} onClick={() => setView('fission')}>Fission</button>
        <div className="instrument-controls" role="group" aria-label="Instrument">
          {(['guitar', 'piano'] as const).map(instrument => <button key={instrument} type="button"
            aria-pressed={prefs.instrument === instrument} onClick={() => chooseInstrument(instrument)}>
            {instrument === 'guitar' ? 'Guitar' : 'Piano'}
          </button>)}
        </div>
      </nav>
    </header>
    <main className="workspace">
      <div className="key-picker"><label className="sr-only" htmlFor="key-scale">Key and scale</label><select id="key-scale" aria-label="Key and scale" value={`${prefs.key}:${prefs.scale}`} onChange={event => changeKeyAndScale(event.target.value)}>{(['major', 'minor'] as const).map(id => <optgroup key={id} label={id === 'major' ? 'Major scales' : 'Natural minor scales'}>{ROOTS.map(root => <option key={`${root}:${id}`} value={`${root}:${id}`}>{pretty(root)} {id === 'major' ? 'major' : 'natural minor'}</option>)}</optgroup>)}</select><ChevronDown size={18} aria-hidden="true"/></div>
      {view === 'explore' ? <>
        <section className="harmony-section" aria-label="Chords in the selected scale">
          <div className="harmony-heading"><h2 className="section-label">01 / Harmony in {pretty(prefs.key)} {prefs.scale === 'major' ? 'major' : 'natural minor'}</h2>{(exploreTab === 'triads' || exploreTab === 'sevenths') && <p><i className="shape-root"/> Root <i className="shape-tone"/> Tone</p>}</div>
          <div className="explore-tabs" role="tablist" aria-label="Explore views">{exploreTabs.map((tab, index) => <button key={tab.id} id={`explore-tab-${tab.id}`} role="tab" aria-selected={exploreTab === tab.id} aria-controls={`explore-panel-${tab.id}`} tabIndex={exploreTab === tab.id ? 0 : -1} onClick={() => chooseExploreTab(tab.id)} onKeyDown={event => onExploreTabKeyDown(event, index)}>{tab.label}</button>)}</div>
          <div id="explore-panel-triads" role="tabpanel" aria-labelledby="explore-tab-triads" hidden={exploreTab !== 'triads'}>{exploreTab === 'triads' && chordTiles(triads, 'triad')}</div>
          <div id="explore-panel-sevenths" role="tabpanel" aria-labelledby="explore-tab-sevenths" hidden={exploreTab !== 'sevenths'}>{exploreTab === 'sevenths' && chordTiles(sevenths, 'seventh')}</div>
          <div id="explore-panel-inversions" role="tabpanel" aria-labelledby="explore-tab-inversions" hidden={exploreTab !== 'inversions'}>
            {exploreTab === 'inversions' && <Inversions triads={triads} sevenths={sevenths} chord={selected} instrument={prefs.instrument}
              chordType={prefs.chordType} strum={prefs.strum} onSelect={(chord, type) => {
                stop();
                setSelectedDegree(chord.degree);
                update({ chordType: type });
              }}/>}
          </div>
          <div id="explore-panel-scale" role="tabpanel" aria-labelledby="explore-tab-scale" hidden={exploreTab !== 'scale'}>
            {exploreTab === 'scale' && <div className="scale-reference">
              <InstrumentDiagram instrument={prefs.instrument} notes={scale.notes} root={scale.root} onPlayNote={playScaleNote}/>
              <div className="scale-reference-grid" role="group" aria-label="Scale notes">
                {scale.notes.map((note, index) => <button key={note} type="button" aria-label={`Play ${pretty(note)}`} onClick={() => playScaleNote(note)}>
                  <small>{scale.formula[index]}</small><strong>{pretty(note)}</strong><span>{scale.steps[index]}</span>
                </button>)}
              </div>
              <p>Step pattern <strong>{scale.steps.join(' · ')}</strong><span>W = whole step · H = half step</span></p>
            </div>}
          </div>
        </section>
        <section className="compact-anatomy" aria-label="Chord anatomy">
          <div className="compact-anatomy-heading"><div><span className="section-label">02 / Selected chord</span><h2>{pretty(selected.symbol)} <small>{selected.roman} · {qualityLabel(selected.quality)}</small></h2></div><button className="play-button" aria-label={`Hear chord ${pretty(selected.symbol)}`} onClick={() => void playChord(selected, prefs.strum)}><Play size={15} fill="currentColor"/> Play</button></div>
          <div className="note-pads" role="group" aria-label="Chord notes">{selected.notes.map((note, index) => <button key={index} onClick={() => void playNote(note)} aria-label={`Play ${pretty(note)}`}><small>{selected.formula[index]}</small><strong>{pretty(note)}</strong></button>)}</div>
          <p className="compact-explanation">{explainQuality(selected)} All its notes belong to this scale.</p>
          <p className="compact-formula">Formula {selected.formula.join(' · ')} <span>Semitones {selected.offsets.join(' · ')}</span></p>
        </section>
      </> : <section className="fission-section" aria-label="Fission progressions">
        <div className="progression-detail">
          <h2 className="fission-title">{preset?.name ?? 'Chord progression'}</h2>
          <div className={`sequence${preset ? ' preset-sequence' : ''}`} role="group" aria-label="Progression chords">
            {progressionChords.map((chord, index) => {
              const notes = chord.bass ? [chord.bass, ...chord.notes] : chord.notes;
              const bassLabel = chord.bass ? `. Bass ${pretty(chord.bass)}` : '';
              const keyLabel = preset && !chord.diatonic ? ', outside the key' : '';
              return <button
                key={index}
                type="button"
                className="sequence-chord"
                aria-current={step === index ? 'step' : undefined}
                aria-label={`Play ${pretty(chord.symbol)}, ${chord.roman}${keyLabel}. Notes ${chord.notes.map(pretty).join(', ')}${bassLabel}`}
                onClick={() => { setStep(-1); void playChord(chord, prefs.strum); }}
              >
                <span className="sequence-chord-heading">
                  <strong>{pretty(chord.symbol)}</strong>
                  <small>{chord.roman}</small>
                </span>
                <InstrumentDiagram instrument={prefs.instrument} notes={notes} root={chord.root} bass={chord.bass}/>
              </button>;
            })}
          </div>
          <p className="sr-only" role="status">{progressionChords.map(chord => pretty(chord.symbol)).join(', ')}</p>
          <div className="playback-bar">
            <button type="button" className="primary-play" onClick={toggleProgression}>
              {playing ? <Pause size={16} fill="currentColor" aria-hidden="true"/> : <Play size={16} fill="currentColor" aria-hidden="true"/>}
              {playing ? 'Stop progression' : 'Play progression'}
            </button>
            <button type="button" className="icon-button generate-button" onClick={generate}>
              <RefreshCw size={16} aria-hidden="true"/> Generate
            </button>
          </div>
          {preset && <div className="technique">
            {prefs.scale === 'minor' && <p>This shared progression plays in {pretty(prefs.key)} major.</p>}
            <h3>{preset.technique}</h3>
            <p>{preset.explanation}</p>
          </div>}
        </div>
      </section>}
    </main>
    <footer><span>its <em>fission.</em></span><small>Learn the rules. Discover the feeling.</small></footer>
  </div>;
}
export default App;
