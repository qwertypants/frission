import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { MiniPiano } from './components/MiniPiano';
import { ChevronDown, Copy, Moon, Pause, Play, RefreshCw, Sun, Volume2 } from 'lucide-react';
import { progressions, type ProgressionTemplate } from './data/progressions';
import { dispose, onPlaybackChange, playChord, playNote, playProgression, setVolume, stop } from './lib/audio/engine';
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

type ExploreTab = 'triads' | 'sevenths' | 'compare' | 'scale';
const exploreTabs: { id: ExploreTab; label: string }[] = [{ id: 'triads', label: 'Triads' }, { id: 'sevenths', label: 'Sevenths' }, { id: 'compare', label: 'Compare' }, { id: 'scale', label: 'Scale' }];

function App() {
  const [prefs, setPrefs] = useState<Preferences>(initialPreferences);
  const [view, setView] = useState<'explore' | 'fission'>(initialUrl.progression ? 'fission' : 'explore');
  const [selectedDegree, setSelectedDegree] = useState(1);
  const [exploreTab, setExploreTab] = useState<ExploreTab>(initialPreferences.chordType === 'seventh' ? 'sevenths' : 'triads');
  const [progression, setProgression] = useState(initialProgression);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const [copied, setCopied] = useState(false);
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
    setVolume(prefs.volume);
    writeUrl(prefs.key, prefs.scale, view === 'fission' ? activeProgressionId : undefined);
  }, [prefs, view, activeProgressionId]);
  useEffect(() => onPlaybackChange(setPlaying), []);
  useEffect(() => () => dispose(), []);
  useEffect(() => { stop(); setStep(-1); }, [prefs.key, prefs.scale, view, activeProgressionId]);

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
      void playProgression(progressionChords, prefs.tempo, prefs.volume, prefs.arpeggiate, setStep);
    }
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { setCopied(false); }
  };
  const changeKeyAndScale = (value: string) => {
    const [key, scaleId] = value.split(':');
    update({ key: key as Root, scale: scaleId as ScaleId });
  };
  const selectChord = (chord: Chord, type: ChordType) => {
    setSelectedDegree(chord.degree);
    update({ chordType: type });
    void playChord(chord, prefs.volume, prefs.arpeggiate);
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
  const chordTiles = (items: Chord[], type: ChordType) => <div className="focus-chord-grid">{items.map(chord => <button key={chord.degree} className={`focus-chord ${selectedDegree === chord.degree && prefs.chordType === type ? 'selected' : ''}`} aria-pressed={selectedDegree === chord.degree && prefs.chordType === type} aria-label={`${type === 'triad' ? 'Triad' : 'Seventh chord'} ${chord.roman}, ${pretty(chord.symbol)}, ${qualityLabel(chord.quality)}. Notes ${chord.notes.map(pretty).join(', ')}. Select and play`} onClick={() => selectChord(chord, type)}><div className="focus-chord-top"><strong>{pretty(chord.symbol)}</strong><span>{chord.roman}</span></div><MiniPiano notes={chord.notes} root={chord.root}/></button>)}</div>;


  return <div className="app-shell">
    <header className="site-header">
      <div className="header-main">
        <div className="brand-block"><a className="wordmark" href={import.meta.env.BASE_URL} aria-label="its fission home">its <em>fission.</em></a><p>Learn the rules. Discover the feeling.</p></div>
        <div className="header-actions">
          <button className="icon-button" aria-label={`Switch to ${prefs.theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => update({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })}>{prefs.theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}</button>
          <button className="icon-button" aria-label={copied ? 'Link copied' : 'Share current view'} onClick={() => void share()}><Copy size={17}/></button>
        </div>
      </div>
      <nav className="main-nav" aria-label="Primary navigation"><button className={view === 'explore' ? 'current' : ''} onClick={() => setView('explore')}>Explore</button><button className={view === 'fission' ? 'current' : ''} onClick={() => setView('fission')}>Fission</button></nav>
    </header>
    <main className="workspace">
      <div className="key-picker"><label className="sr-only" htmlFor="key-scale">Key and scale</label><select id="key-scale" aria-label="Key and scale" value={`${prefs.key}:${prefs.scale}`} onChange={event => changeKeyAndScale(event.target.value)}>{(['major', 'minor'] as const).map(id => <optgroup key={id} label={id === 'major' ? 'Major scales' : 'Natural minor scales'}>{ROOTS.map(root => <option key={`${root}:${id}`} value={`${root}:${id}`}>{pretty(root)} {id === 'major' ? 'major' : 'natural minor'}</option>)}</optgroup>)}</select><ChevronDown size={18} aria-hidden="true"/></div>
      {view === 'explore' ? <>
        <section className="harmony-section" aria-label="Chords in the selected scale">
          <div className="harmony-heading"><h2 className="section-label">01 / Harmony in {pretty(prefs.key)} {prefs.scale === 'major' ? 'major' : 'natural minor'}</h2>{exploreTab !== 'scale' && <p><i className="shape-root"/> Root <i className="shape-tone"/> Tone</p>}</div>
          <div className="explore-tabs" role="tablist" aria-label="Explore views">{exploreTabs.map((tab, index) => <button key={tab.id} id={`explore-tab-${tab.id}`} role="tab" aria-selected={exploreTab === tab.id} aria-controls={`explore-panel-${tab.id}`} tabIndex={exploreTab === tab.id ? 0 : -1} onClick={() => chooseExploreTab(tab.id)} onKeyDown={event => onExploreTabKeyDown(event, index)}>{tab.label}</button>)}</div>
          <div id="explore-panel-triads" role="tabpanel" aria-labelledby="explore-tab-triads" hidden={exploreTab !== 'triads'}>{exploreTab === 'triads' && chordTiles(triads, 'triad')}</div>
          <div id="explore-panel-sevenths" role="tabpanel" aria-labelledby="explore-tab-sevenths" hidden={exploreTab !== 'sevenths'}>{exploreTab === 'sevenths' && chordTiles(sevenths, 'seventh')}</div>
          <div id="explore-panel-compare" role="tabpanel" aria-labelledby="explore-tab-compare" hidden={exploreTab !== 'compare'}>{exploreTab === 'compare' && <><div className="harmony-column-heads" aria-hidden="true"><span>Degree</span><span>Triad</span><span>Seventh</span></div><div className="harmony-grid">{triads.map((triad, index) => {
            const seventh = sevenths[index];
            return <div className="degree-card" key={triad.degree}><div className="degree-card-heading"><span>{scale.formula[index]}</span><strong>{pretty(scale.notes[index])}</strong></div>{([triad, seventh] as const).map((chord, kind) => <button key={kind} className={`harmony-choice ${selectedDegree === chord.degree && prefs.chordType === (kind === 0 ? 'triad' : 'seventh') ? 'selected' : ''}`} aria-pressed={selectedDegree === chord.degree && prefs.chordType === (kind === 0 ? 'triad' : 'seventh')} aria-label={`${kind === 0 ? 'Triad' : 'Seventh chord'} ${chord.roman}, ${pretty(chord.symbol)}, ${qualityLabel(chord.quality)}. Notes ${chord.notes.map(pretty).join(', ')}. Select and play`} onClick={() => selectChord(chord, kind === 0 ? 'triad' : 'seventh')}><div className="focus-chord-top"><strong>{pretty(chord.symbol)}</strong><span>{chord.roman}</span></div><MiniPiano notes={chord.notes} root={chord.root}/></button>)}</div>;
          })}</div><p className="mini-keyboard-caption">Triads and sevenths together. Each keyboard maps C–B.</p></>}</div>
          <div id="explore-panel-scale" role="tabpanel" aria-labelledby="explore-tab-scale" hidden={exploreTab !== 'scale'}>{exploreTab === 'scale' && <div className="scale-reference"><MiniPiano notes={scale.notes} root={scale.root}/><div className="scale-reference-grid">{scale.notes.map((note, index) => <div key={index}><small>{scale.formula[index]}</small><strong>{pretty(note)}</strong><span>{scale.steps[index]}</span></div>)}</div><p>Step pattern <strong>{scale.steps.join(' · ')}</strong><span>W = whole step · H = half step</span></p></div>}</div>
        </section>
        <section className="compact-anatomy" aria-label="Chord anatomy">
          <div className="compact-anatomy-heading"><div><span className="section-label">02 / Selected chord</span><h2>{pretty(selected.symbol)} <small>{selected.roman} · {qualityLabel(selected.quality)}</small></h2></div><button className="play-button" aria-label={`Hear chord ${pretty(selected.symbol)}`} onClick={() => void playChord(selected, prefs.volume, prefs.arpeggiate)}><Play size={15} fill="currentColor"/> Play</button></div>
          <div className="note-pads" role="group" aria-label="Chord notes">{selected.notes.map((note, index) => <button key={index} onClick={() => void playNote(note, prefs.volume)} aria-label={`Play ${pretty(note)}`}><small>{selected.formula[index]}</small><strong>{pretty(note)}</strong></button>)}</div>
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
                onClick={() => { setStep(-1); void playChord(chord, prefs.volume, prefs.arpeggiate); }}
              >
                <span className="sequence-chord-heading">
                  <strong>{pretty(chord.symbol)}</strong>
                  <small>{chord.roman}</small>
                </span>
                <MiniPiano notes={notes} root={chord.root}/>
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
      <details className="playback-settings"><summary><Volume2 size={17}/> Playback settings <ChevronDown size={16}/></summary><div className="settings-fields"><label>Tempo <strong>{prefs.tempo} BPM</strong><input type="range" min="50" max="160" value={prefs.tempo} onChange={event => update({ tempo: Number(event.target.value) })}/></label><label>Volume <strong>{prefs.volume} dB</strong><input type="range" min="-30" max="0" value={prefs.volume} onChange={event => update({ volume: Number(event.target.value) })}/></label><label className="toggle-setting"><input type="checkbox" checked={prefs.arpeggiate} onChange={event => update({ arpeggiate: event.target.checked })}/> Arpeggiate chords</label></div></details>
    </main>
    <footer><span>its <em>fission.</em></span><small>Learn the rules. Discover the feeling.</small></footer>
  </div>;
}
export default App;
