# its fission.

Learn the rules. Discover the feeling.

A client-side harmony explorer for musicians. Explore major and natural minor scales through Triads and Sevenths tabs with larger C–B piano diagrams for each chord. Compare shows all 14 chords together, and Scale shows notes and step patterns. Hear any chord or its individual notes. Fission generates playable four-chord progressions in the selected key and scale.

## Run locally

Requires Node.js 20 or newer.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. Audio starts after you press a piano key or playback control. Select a chord diagram to hear it; pressed keys show its shape on a fixed C–B keyboard. The root has a separate dot marker. Tap a note button below to hear one tone. In Fission, use Generate to build a new progression. The chord row sits directly below the key picker, and the Share button copies a link to the exact sequence. Older curated links still play their original major-key arrangements.

## Install and use offline

Open the app once while online so it can cache the production build. Use your browser’s install command to add it as a standalone app. On iPhone or iPad, open Safari’s Share menu and choose **Add to Home Screen**. Explore, Fission, playback, and shared progression links work offline once the app is cached.

## Verify

```sh
npm test
npm run lint
npm run build
npm run e2e
```

Vitest covers all 12 major and natural minor scales, enharmonic spelling, diatonic harmony, interval formulas, progressions, borrowed and slash chords, keyboard position calculations, and URL parsing. Playwright builds the app and checks desktop and phone interactions, including offline playback. The Playwright server uses port 4187.

## Deploy to GitHub Pages

Pushes and merges to `main` deploy automatically through `.github/workflows/deploy-pages.yml`. The workflow installs dependencies, runs lint, unit tests, browser tests, and the production build, then publishes `dist` with GitHub Pages. The build uses the `/frission/` base path.

Enable **GitHub Actions** as the Pages publishing source in the repository settings. The site is available at `https://qwertypants.github.io/frission/` after the workflow succeeds. You can also start the workflow manually from the Actions tab.

For a local check of the Pages build, run `GITHUB_PAGES=true npm run build` and `npm run preview`; the preview URL is under `/frission/`. The app uses localStorage for preferences and query parameters for shareable keys, scales, and progressions.

## Code layout

- `src/lib/music-theory/`: deterministic scale, chord, notation, and keyboard calculations
- `src/data/progressions.ts`: degree-based progression templates
- `src/lib/audio/`: Tone.js synthesis and playback scheduling
- `src/components/MiniPiano.tsx`: C–B chord-shape diagrams for all 14 chords
- `src/components/Piano.tsx`: retained keyboard component for future instrument views
- `src/App.tsx`: Explore, Fission, state, and controls
- `src/tests/`, `e2e/`: unit and browser checks

See `AGENTS.md` for project conventions and `docs/checklist.md` for delivery status.
