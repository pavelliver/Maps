# Year of the Map

A browser game: see a map, type its year, lowest total after ten rounds wins.
`DECISIONS.md` explains what was chosen and why.

Needs Node 22.18 or newer.

| Command | What it does |
|---|---|
| `npm ci` | installs the tools |
| `npm run maps` | fetches the scans, covers printed years, cuts zoom levels, checks every record, writes `out/report.md` |
| `npm run sheet` | builds the contact sheet with a playable round into `dist/sheet` |
| `npm run sources` | writes `SOURCES.md` from the records |
| `npm test` | runs all tests |
| `npm run typecheck` | checks the types |

The build stops with a list of problems if a map lacks a catalogue date, a rights statement, clues with sources, or an allowed licence.

- `content/` holds everything decided by hand: map records, quotas, rejected maps. It contains the answers.
- `workshop/` turns scans into maps. `rules/` holds years and points. `app/` is what players see.
- `.cache/` and `out/` can be deleted at any time; they are rebuilt.
