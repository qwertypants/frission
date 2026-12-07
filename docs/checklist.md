# MVP implementation checklist

- [x] Inspect repository and establish architecture
- [x] Write project conventions
- [x] Implement and test theory engine
- [x] Build Explore and piano
- [x] Integrate audio
- [x] Build Frisson progressions
- [x] Refine responsive and accessible interface
- [x] Run tests, lint, type check, build, browser inspection
- [x] Document development and deployment

## Reference UI revision

- [x] Replace the large hero and panels with the compact reference layout
- [x] Show all seven diatonic chords together with Roman numeral, symbol, and quality
- [x] Keep triad and seventh chord modes, anatomy, piano, and playback
- [x] Inspect phone and desktop layouts and rerun all checks

## Compact phone pass

- [x] Fit all seven triad and seventh chord cards above a 320 × 667 fold
- [x] Keep the W/H legend readable at 320 px
- [x] Recheck desktop, phone, and Frisson layouts

## All-chords Explore pass

- [x] Show all seven triads and seven seventh chords without a mode switch
- [x] Replace the full piano with playable chord-tone buttons
- [x] Keep the scale formula in expandable details
- [x] Check the full 14-chord matrix at narrow phone and desktop widths

## Piano-shape overview

- [x] Show a C–B keyboard diagram for each of 14 chords
- [x] Distinguish the root from other chord tones
- [x] Keep all diagrams visible together at 320 × 667
- [x] Preserve chord playback and selected-note playback

## Tabbed Explore

- [x] Add Triads and Sevenths tabs with larger chord shapes and note lists
- [x] Keep all 14 shapes available in Compare
- [x] Add Scale reference tab for degrees and step pattern
- [x] Support keyboard tab navigation and saved chord type
- [x] Verify narrow layouts and all interaction flows

## Pressed-key contrast pass

- [x] Add visible key depth and a root dot independent of color
- [x] Check pressed key, root marker, selected border, and note-label contrast in both themes
- [x] Scan Explore tabs and Frisson in dark and light mode with axe
