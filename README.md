# Year of the Map

A browser game: see a map, type its year, lowest total after ten rounds wins.
`DECISIONS.md` explains what was chosen and why.

Needs Node 22.18 or newer.

| Command | What it does |
|---|---|
| `npm ci` | installs the tools |
| `npm run maps` | fetches the scans, covers printed years, cuts zoom levels, checks every record |
| `npm run dev` | builds the game and starts it with its server on this computer (needs `npm run maps` first) |
| `npm run preview` | a playable round without a server, in `dist/preview`. It contains the answers |
| `npm run release` | checks the maps, builds the game, sends new files and updates the game at Cloudflare. Needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` |
| `npm run table` | the whole game as one page without a server, in `dist/table`, for claude.ai. It contains the answers |
| `npm run sheet` | a page with every map, its year, clues and sources, in `dist/sheet` |
| `npm run sources` | writes `SOURCES.md` from the records |
| `npm test` | rules, map selection, records and scans |
| `npm run test:server` | whole games against the real server, and the search for leaked answers |
| `node tests/browser/games.ts` | whole games in browser windows, alone and with 2, 5 and 8 phones (needs Playwright) |
| `npm run typecheck` | checks the types |

The build stops with a list of problems if a map lacks a catalogue date, a rights statement, clues with sources, or an allowed licence.

- `content/` holds everything decided by hand: map records, quotas, rejected maps. It contains the answers.
- `workshop/` turns scans into maps. `rules/` holds years, points, map selection and the room. `server/` is the Cloudflare worker. `app/` is what players see.
- `.cache/` and `out/` can be deleted at any time; they are rebuilt.
