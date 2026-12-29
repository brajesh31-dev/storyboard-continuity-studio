# Storyboard Continuity Studio

![Original geometric storyboard montage](site/art/cover.svg)

Independent fictional cinematic-inspired editorial portfolio and actual silent storyboard timing bench. Four invented sequences each have four original geometric static SVG frames. No actual video, generated media, audio, playback, footage or production service.

## Contents
- [Live site](https://brajesh31-dev.github.io/storyboard-continuity-studio/)
- [Storyboard archive](site/work.html)
- [Storyboard bench](site/bench.html)
- [Model](docs/MODEL.md)
- [Design](docs/DESIGN.md)
- [Accessibility](docs/ACCESSIBILITY.md)
- [Testing](docs/TESTING.md)
- [Security](SECURITY.md)
- [Contributing](CONTRIBUTING.md)

## Exact timing
Each fictional sequence has four unique shot identifiers, with integer durations1–8 seconds. The timeline starts at0 and each shot begins at the previous shot's end. Total duration is the sum. The source SVG bar is positioned at x=20+360×start/total with width=360×duration/total. The playhead x=20+360×time/total. No simulated playback or animation occurs.

The user manually scrubs in half-second increments. Nonterminal intervals are half-open [start,end), so a shared boundary selects the next shot with elapsed0. The exact terminal endpoint selects the final shot at elapsed=its duration. The visible still is selected by sequence and shot identifiers, both allowlisted.

Default Dawn durations3,4,2,3 sum12; at t3 Drift starts. Move Rest one place earlier and set it to8 sec: order Rise/Drift/Rest/Turn, durations3,4,8,2 total17. At t7 Rest begins, at t17 Turn elapsed2. Undo clamps the playhead to12 and restores Rest elapsed3. Archive Afterlight total14, with order Glow/Shade/Trace/Fade.

## Interaction
Select a sequence, choose a shot, edit duration or swap it earlier/later. Changes remain draft until Apply. Apply commits and recomputes bars and exact receipts; Undo restores up to30 prior applied states. Reset returns to Dawn, t0 and empty history. Archive links carry one allowlisted sequence ID. No state persists on reload.

```mermaid
flowchart LR
 A[Draft shot order and duration] --> B[Apply and history]
 B --> C[Cumulative timeline]
 C --> D[SVG bars and receipts]
 C --> E[Manual playhead]
 E --> F[Select static frame]
```

## Development
Runtime uses native browser HTML/CSS/ES modules and local original SVGs. Node24 fixture covers every permutation of all four sequences and every single shot-duration edit: 4×24×4×8=3072 cases. Independent token expansion at half-second granularity verifies cumulative starts, ends, total, selection and elapsed at each tick, including terminal boundaries.

```sh
npm test
npm install --no-save --no-package-lock --ignore-scripts --no-audit --no-fund playwright@1.62.1
CHROMIUM_PATH=/path/to/chrome npm run test:browser
```

Hosted browser checks actual bar positions and widths, playhead and selected original frame, native reorder/duration, draft/apply/undo/reset, keyboard/touch, archive, original artwork, canonical routes, 404 and document overflow/errors at four widths and both motion preferences. Pages deploys only after tests and CodeQL scans JavaScript/Actions. The initial hosted results are recorded below.

## Provenance
The public official Framer [Stellan](https://www.framer.com/marketplace/templates/stellan/) listing informed broad cinematic editorial portfolio hierarchy only. All16 frames, cover, mark, layout, text and code are original. No copied film footage, photography, Framer source, fonts, audio, real clients, transactions, licensing grant, release or package distribution.

## Verified deployment — 29 December 2026

Exact initial source commit `7963c6a25cb49ec3449bd5a86d5e697dfb845bee` passed [Pages verification and deployment](https://github.com/brajesh31-dev/storyboard-continuity-studio/actions/runs/52534846111) and [CodeQL](https://github.com/brajesh31-dev/storyboard-continuity-studio/actions/runs/52534846260). A separate prefix-sum oracle verified 3,072 states, 89,472 half-second scrub selections and 768 adjacent moves, totaling 99,456 comparisons. Actual Dawn timeline initially showed 12 seconds and four exact proportional SVG bars. At t=3 the still changed to Drift with elapsed zero. Reordering Rest and setting its duration to eight changed only draft settings until Apply, then total became 17 and Rest occupied [7,15). At terminal t=17 Turn remained selected at elapsed two; Undo clamped to 12 with Rest elapsed three. Reset restored zero. All sixteen original archive frames loaded; Afterlight preset changes were verified. See [test evidence](docs/TESTING.md).
