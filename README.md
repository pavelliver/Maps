# Year of the Map

A browser game: see a map, type its year, lowest total after ten rounds wins.
`DECISIONS.md` explains what was chosen and why.

Needs Node 22.18 or newer.

| Command | What it does |
|---|---|
| `npm ci` | installs the tools |
| `npm run maps` | downloads the sources (about 60 MB, checksums verified), builds every finished map, checks every record, writes `out/report.md` |
| `npm run maps -- --samples` | also draws one trial map per region into `out/samples.png` |
| `npm test` | runs all tests |
| `npm run typecheck` | checks the types |

The build stops with a list of problems if a map lacks evidence, sources, clues or an allowed licence, or shows a known place under the wrong state.

- `content/` holds everything decided by hand: regions, quotas, map records, events, repairs, known places.
- `workshop/` turns sources into maps. `rules/` is shared with the game.
- `.cache/` and `out/` can be deleted at any time; they are rebuilt.
