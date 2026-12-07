# its frisson conventions

- Keep music theory in `src/lib/music-theory`, deterministic and independent of React and audio.
- Represent progression roots by major-scale degree plus chromatic alteration; represent slash bass with the same explicit type.
- Preserve diatonic letter spelling, including E# and Cb. Compare sounding pitches by chroma only for playback and keyboard highlights.
- Audio starts only from a user gesture. Stop cancels timers and releases voices; dispose synths on teardown.
- Store preferences locally. URL key, scale, and progression take precedence over stored state.
- Use semantic controls, visible focus, keyboard access, and responsive layouts. Check meaningful non-text states at 3:1 and regular text at 4.5:1 in both themes. Do not claim formal ADA or WCAG certification from scoped checks. Do not claim emotional effects are guaranteed.
- Run `npm test`, `npm run lint`, `npm run build`, and `npm run e2e` before reporting completion.
- Do not push or open pull requests unless asked. Stage only requested paths if committing.
