# Decisions

What was chosen and why. Newest task at the bottom. Status words: **decided** (mine, correct me), **open** (yours).

## Task 0. Brainstorm (31 December 2026)

### 1. What I measured before planning

| Finding | Evidence | What it changes |
|---|---|---|
| Your quota numbers add up | Table and JSON agree in all 40 boxes: 500 + 300 + 200 | Used as written |
| Your scoring table is consistent | All 7 test values reproduced | Used as written |
| All five known errors are in the data | Looked up each city in the 13,246 records | They become permanent checks |
| **Four of the five have one cause** | The data was drawn at 507 sample years and each drawing is stretched until the next one. Dhaka flips in 1973, Hong Kong in 2000, Dili in 2006, Juba in 2014: all sample years. All 11,282 records in play start on a sample year | See "Finding the window" below |
| A sixth error: divided Berlin is wrong until 1990 | Checked district by district (corrected on closer look; my first note said all of Berlin was French): the British sector is drawn as France, the French one as Britain, the American one as East Germany, and part of East Berlin as the Soviet Union | Added to the checks. A map that shows Berlin between 1949 and 1990 is refused until West Berlin is redrawn |
| Prague is wrong for longer than the brief says | The Soviet Union holds it from 1969 on, not only from 1975, and the Czech Republic starts in 1992 instead of 1993 | Repaired with the data's own outline of Czechoslovakia from 1968 |
| Few recent drawings | After 1980 only 1983, 1987, 1990, 1991, 1992, 1996, 2000, 2006, 2014 | Recent region maps come from these moments only |
| Region candidates are plentiful | Rough count with 33 trial regions on a 0.5° grid: every box has at least 3.3 times its quota | Upper limit, because a mere change of name counted as a change. The real count is part of Task 1 |
| **NYPL cannot fill the antique quota for 1500 to 1799** | Its published metadata (snapshot of January 2016) lists 16,436 maps: 18 from the 1500s, 68 from the 1600s, 382 from the 1700s. We need 40, 60 and 80, spread over the world | Library of Congress and Wikimedia Commons come first for these centuries, NYPL for the 1800s |
| The Library of Congress can carry much of the antique quota | Its catalogue answers without an account and lists 167 maps dated 1500 to 1599, 512 for the 1600s and 3,199 for the 1700s. Some are modern sheets filed under old dates, so each needs reading | First source for antique maps |
| Wikimedia's interface refuses this cloud address ("too many requests"); normal Wikipedia pages load | Tried twice, with pauses | Pages are read one at a time, waiting as long as the site asks. If that is too slow for scans, I tell you before Task 2 |
| Colours pass | Ink on the tints 6.08 to 8.88, white on Vermilion 5.26, on Verdigris 6.18 | Used as written |
| Vermilion and Verdigris are equally dark | Contrast between them only 1.18 | They must also differ in shape: your guess is a round pin, the correct years are a hatched band |

### 2. Home screen: three versions

**A. The plate.** A real map fills the frame. The lower edge holds ten segments: your best game.

```
┌──────────────────────────────┐
│▓▓░░▓▓░░▓▓░░▓▓░░▓▓░░▓▓░░▓▓░░▓▓│
│▓                            ░│
│░   YEAR OF THE MAP          ▓│
│▓   See a map. Type its year. ░│
│░   Lowest total wins.       ▓│
│▓                            ░│
│░      (map, very slow drift) ▓│
│▓                            ░│
│░  [ Play alone            ] ▓│
│▓  [ Open a room           ] ░│
│░  Join with a code  [_ _ _ _]▓│
│▓                            ░│
│ 1  2  3  4  5  6  7  8  9 10 │
│▓▓ ░░ ▓▓ ░░ ▓▓ ░░ ▓▓ ░░ ▓▓ ░░ │ best total: 112
└──────────────────────────────┘
```

**B. The time ruler.** You drag a year along the lower edge and the borders above change.

```
│   (borders of 1648)          │
│ 1500 ─┼──┼──▼──┼──┼─ 1800    │
│ [Play alone]  [Open a room]  │
```

**C. The score sheet.** No map. Large type, ten empty segments, one worked example.

```
│ Lowest total wins.           │
│ You type 1700. True: 1648–1659.│
│ 41 years off = 41 points     │
│ Exactly right = −20          │
│ [Play alone]  [Open a room]  │
```

**Choice: A, with the worked example from C** shown on the first visit only.
- A shows the subject and the frame at once, and starts a game with one tap.
- B is attractive but gives away answers and loads far more data before the first tap.
- C explains the scoring best but looks like a form.

### 3. Reveal: three versions

**A. The frame becomes the ruler.** The map stays; only its lower edge changes.

```
│          M A P               │
│        ●Ana     ●You         │
│         │   ▒▒▒▒ │      ●Ben │
│ ──┼─────┴───▒▒▒▒─┴───┼──┴──  │
│  1640      1648–1659    1700 │
│  You: 1662      3 points     │
```

**B. Full-screen ruler.** The map leaves and time fills the screen. Dramatic, but the hero is gone exactly when you want to look at it again.

**C. Cards over the map.** One card per player with year and points. Clear, but it is a table, and nobody sees how close the guesses were.

**Choice: A.** Timeline, skippable with a tap:

| Seconds | What happens |
|---|---|
| 0.0 to 0.5 | Lower edge stretches into the ruler, year marks appear |
| 0.5 to 1.6 | Pins drop, farthest guess first, each with a dry tick |
| 1.6 to 2.1 | The window lights up in Verdigris with its years |
| 2.1 to 2.9 | Points count; an exact answer gets a stamp and "−20" |
| then | Two or three clues; tapping one moves the map there |

- The ruler shows at most 100 years on either side of the window. Farther guesses cost 100 anyway, so they stand at the edge with an arrow and their year. Otherwise one wild guess would squash everyone else together.
- With 8 players, pins that collide stack upwards.
- With reduced motion everything appears at once, in the same order for screen readers.

### 4. Finding the window (the most important method)

Because every record starts on a sample year, each drawing has a known moment **S**, and the drawings before and after it are known too (on average 2 to 7 years away, at most 46 before 500 CE).

1. A map shows the world as drawn for S. Its real window starts with the last border event at or before S and ends with the first one after S.
2. Both events must lie between the neighbouring sample years. That tells us exactly where to search, and a date found outside that gap is an alarm.
3. Both events are confirmed in two independent sources and stored once in `events.json`.
4. A map whose drawing mixes two moments (one state as of 1450, another as of 1456) was never true. It is repaired or dropped.
5. If a year counts only partly, it still counts as correct, as your rules say. Both event years are therefore inside the window.

### 5. The five biggest risks

| # | Risk | How I handle it |
|---|---|---|
| 1 | **A right answer is marked wrong** because a window is wrong | The method above. A second pass that does not see the first notes. A list of cities and years with known owners that every build must pass (your five, Berlin and more). From 1886 also compared with CShapes. In doubt the map is dropped |
| 2 | **1,000 maps are never honestly finished.** 500 region and 130 empire maps have up to 1,260 window edges to prove, plus 300 scans to read closely | Events are shared between maps. Batches of 50, each saved with its evidence. The report counts only maps that passed both checks, so an unfinished map cannot look finished. The game is balanced at 30, 300 and every batch after |
| 3 | **A licence turns out not to allow selling the game** | Allowed list in the build: public domain, CC0, CC BY. Rights are read on the page of each item and quoted in the record. Share-alike and non-commercial are refused. CShapes never enters the game files |
| 4 | **The answer leaks**: a year in a cartouche, a dedication, a privilege, a file name, a message | Every scan is read in full at full size, in Arabic and Roman numerals and in other calendars, by text recognition and by eye. New files are written without metadata under random names. The server sends the answer only after the round. A test reads every message and file of whole games |
| 5 | **It stutters or confuses on a phone**: heavy scans, a small map, or players who think high is good | Budgets checked in every build (start 2.5 s, 60 frames, map 55% of height). Only the current and next map are loaded. "Lowest total wins" on the home screen, points written as "3 years off = 3 points" in the first round |

### 6. Technical choices

| Choice | Why | Set aside |
|---|---|---|
| One language: TypeScript for game, server and map workshop | One command, one set of types for a map record | Python for the workshop: good geometry tools, but a second toolchain |
| GEOS (WebAssembly) for cutting, closing gaps and simplifying | Its coverage tools treat all states as one sheet, so neighbours keep one shared border and no slivers appear. It runs only in the workshop | mapshaper: was the first plan, no longer needed. Simplifying each state alone leaves gaps |
| Each region has its own equal-area projection; the workshop computes in kilometres and ships finished shapes | Areas and widths are true. The phone only draws, so it stays fast | Projecting on the phone |
| d3-geo draws on a canvas; labels are redrawn when the map comes to rest | Smooth pinch and drag on a phone | SVG: slower with detailed coasts. Web-map libraries: look like a web map |
| sharp cuts scans into WebP zoom levels for OpenSeadragon | Reads large scans quickly, writes no metadata | |
| Rules as pure functions, used only by the server | One set of rules, easy to test | Counting points on the phone |
| Cloudflare Workers and one Durable Object per room, tested locally with wrangler | As you suggested. No account is needed before Task 10 | |
| A year is stored as a whole number without a gap: 1 BCE = 0, 2 BCE = −1 | "No year 0" is then solved in one place | Special cases in the scoring |

Small rules the brief leaves open, **decided**:
- A year typed but not sent when time runs out counts as no guess. In the last 10 seconds the Guess button pulses.
- "With names" or "Without names" is chosen by the host and is the same for everyone in the room.
- Colonies carry the name of the ruling state ("France"), in its colour. After the reveal the clues use full historical names.
- Without a time limit the frame stays full.
- The game is in English. All texts are in one file, so another language can be added.
- With fewer than 500 finished maps the 50-game memory cannot be met, so your fallback applies (seen by the fewest players, longest ago).

### 7. Plan

```
year-of-the-map/
  workshop/   sources → maps, report, contact sheet       (Tasks 1, 2, 7)
  content/    map records, events.json, quotas.json       (Tasks 2, 7)
  rules/      points, windows, years, map selection       (Task 3)
  server/     rooms, clock, reconnecting                  (Tasks 3, 6)
  app/        screens, design system, sound               (Tasks 2, 4, 5, 6)
  tests/      rules, leaks, whole games, screen sizes     (all)
```

| Task | Built in this order | Proof before moving on |
|---|---|---|
| 1 Workshop | Download with checksums → regions → cut and simplify → tints → sample-year method → known-city check → scan cutter → date patches → report | One command from a clean folder; six known errors caught; at least 1.5 times as many region candidates as each box needs |
| 2 First 30 | Evidence for 15 region, 9 antique, 6 themed maps → design system → contact sheet | Every record passes the build check. **Stop** |
| 3 Rules and server | Tests first: points, years, selection → room → reconnecting | Test table, 10,000 simulated games, leak test |
| 4 One round | Map → keys → clock → guess → reveal → clues → sound | Four screen sizes, 60 frames on a slowed-down processor. **Stop** |
| 5 Alone | Home, settings, ten rounds, result, best total | Start within two taps, full game by automated play |
| 6 Together | Room, code, link, QR, waiting room, standings, rematch | 2, 5 and 8 phones with bad connection, reload, dropout, host leaving |
| 7 1,000 maps | Batches of 50, second pass after each | Failure share per batch at most 1 in 20. **Stop at 300** |
| 8 Balance | Difficulty, luck-only maps replaced | A written way to within 25 years for every map |
| 9 Polish | Speed, access, sound, errors, dark version | Chrome, Safari engine and Firefox; no console errors |
| 10 Release | Credits, preview picture, icon, instructions | One command, run only after your yes |

### 8. Still to confirm

- Licences of the railway data sets (Italy, Spain, Galicia), the city data and the night-light data: read on their own pages before use. Search results alone did not settle any of them.
- Cloudflare's daily limits on the free plan: read on the pricing page before Task 10.
- Whether the largest scans fit in 10 GB: measured after the first 30 maps.

### 9. Questions and your answers (31 December 2026)

| Question | Your answer | What follows |
|---|---|---|
| Which home screen? | A, the plate | Built as sketched, with the scoring example from C on the first visit |
| Where is the project kept? | Private GitHub repository | Every finished step and every batch of maps is saved there. Large scans and downloads stay out; the workshop fetches them again |
| May the stops be shown as private pages on claude.ai? | Yes | Contact sheet (Task 2), playable round (Task 4), 300 maps (Task 7). No Cloudflare account before Task 10 |
| May Wikipedia count as one of the two sources? | Yes, as one of two | The second is always a reference work, a scholarly publication or an official document. The build refuses an event whose two links are both Wikipedia |

The playable round shown after Task 4 runs without the room server, so its page contains the answers. It is for judging look and feel; the real game keeps them on the server.

## Task 1. Map workshop (31 December 2026)

**Result.** `npm run maps` downloads the pinned sources, builds every map, checks every record and writes the quota report. With 33 regions the data offers 4,443 candidates. The tightest box (Americas, 1800 to 1899) has 2.5 times what it needs; 1.5 was the minimum.

| Choice | Why |
|---|---|
| A candidate ends at the next visible change, not at the next large one | "Every year in which that exact map was true": a small change also ends the window. Visible means at least 0.15% of the land on the plate |
| A state that only changes its name on the same land is no change | Otherwise every new dynasty would look like a new map |
| Known places are tested twice | Once over the raw data, to find its errors, and once per map: a map is refused when a known place inside it has the wrong owner or changes hands within the claimed years |
| Narrow strips along coasts, and small islets, go to the nearest state | The two sources draw coasts a little differently. On the three maps measured this moved 0.7 to 2.3% of the land |
| Years that date the sheet are covered; library notes are cropped away; years in old captions stay | On the trial scan (world map of 1639) the year stood in the cartouche **and** in a librarian's pencilled call number. A caption such as "Davis 1586" does not date the sheet and is a fair clue |
| Event sources must come from different places | Two Wikipedia pages in two languages do not count as two |

**Known limits**
- Known places cover seven spots since 1946 so far. The list grows with every event that is checked.
- The comparison with CShapes from 1886 on is not done yet: its site is not open to this machine.
- A map file has 16 to 24 KB compressed on the maps measured, not 5 KB as in the brief, because it also carries coast, rivers, lakes and grid. That is still small next to one scan.
- Flevoland and other reclaimed land still shows on early maps of the Netherlands. This must be fixed before such a map is used.

## Change of direction: real pictures instead of drawn maps (31 December 2026)

**Your decision:** the game shows actual pictures of maps, not maps drawn from border data. The brief had 500 drawn region maps and 130 drawn empire maps; these stop. The cutter for region maps stays in the workshop but is not used.

| Finding | Evidence |
|---|---|
| Enough real maps from 1500 to 1930 | Library of Congress: 167 entries dated 1500 to 1599, 512 for the 1600s, 3,199 for the 1700s, 21,517 for the 1800s, 21,971 for 1900 to 1930. Many later ones are fire-insurance plans of small US towns and do not suit the game |
| Sharp enough | Seven of seven scans checked are 5,999 to 19,819 pixels wide or high |
| Before 1500 there are almost no real maps | The quotas ask for 267 maps before 1500. Pages of old history atlases could stand in, but mostly show Europe, carry printed years in many places, and the one checked on Commons is only 960 pixels wide |

**Open:** whether pages from old history atlases are added for the time before 1500. You have been asked; until you answer, the game uses real old maps from 1500 to 1930 only, which are needed in both cases. `quotas.json` spreads the 1,000 maps over five spans from 1500 to 1930 and is provisional.

## Task 2. The first 30 maps and the look (31 December 2026)

| Choice | Why |
|---|---|
| A map enters only if the library gives its date without a question mark, or a short range | Blaeu's Africa ("1657?") and Arrowsmith's Pacific ("1798?") were left out for this reason |
| The sheet itself can overrule the catalogue | Gerritsz's Russia is catalogued as 1614 but names a later printer. Reasons for every rejected map are in `content/rejected.json` |
| Two years count where the evidence allows two | Nagakubo's Japan is dated 1779, but the maker's papers put its publication in the next year. The Kaiser map is catalogued under 1917 and printed in January 1918 |
| **Every year that dates the sheet, and any year up to ten years before it, is covered or cropped off** | Your instruction: if the date appears, crop it or hide it. 55 covers on 24 maps, 14 maps cropped. Found in Roman, Chinese, Japanese, Arabic and Armenian figures, in tiny copyright lines, on library stamps and in librarians' pencil |
| Older years in explorers' notes stay | "Marquette and Jolliet 1673" on a map of 1688 is a fair clue |
| Clues are tied to a spot and to a page that was read | 72 clues. Each spot was looked at in close-up |
| Scans are reduced to 7,000 pixels and WebP quality 50 | Lettering stays sharp. 4 MB per map, so about 4 GB for 1,000 maps; the free storage holds 10 GB |
| The six map tints now mark the players | They were meant for drawn states. Vermilion and Verdigris keep their single meaning |
| No BCE switch for now | All maps date from 1500 to 1930. The rules still handle BCE |

**How printed years are found.** Text recognition over the whole sheet, then the title, imprint, margins, notes and stamps by eye, then covering, then a second recognition at double size, then every cover by eye. The last look caught five covers that still showed a digit.

**A mistake worth remembering.** The first build produced garbled pictures and passed its tests, because the test only measured brightness. There is now a test that compares every pixel outside the covers with the original.

**Known limits**
- The second, independent check of dates and clues belongs to Task 7 and has not been done for these 30.
- Most clues rest on Wikipedia pages. For the clue text that is enough; the answer itself always comes from the library.
- 21 of the 30 makers are European. The goal for later batches is a larger share from Asia, Africa and the Ottoman and Persian world.
- All 30 scans come from one library. Others follow, so that the mix does not depend on a single collection.
- The scans are fetched from the library's image service. If it ever delivers a different file, the build stops and the map has to be looked at again.

## Second round on the look (31 December 2026)

**Your verdict:** the maps are great, the timer must be more visible, and the design does not appeal.

| Choice | Why |
|---|---|
| The pale sea-blue atlas look and the frame that doubles as the clock are given up | The countdown was easy to miss. The design guide you asked for (ui-ux-pro-max) recommends vibrant blocks and quick reactions for quiz games and warns against "muted colors + low energy" |
| The countdown is now a large number that is always there, with a shape that empties around or behind it | It turns red or coral and beats in the last ten seconds. Screen readers hear 30, 10 and 5 |
| Three looks on the same playable round: Quiz show, Night, Poster | You choose by playing. The two that are not chosen are deleted |
| All text pairs reach a contrast of at least 4.6 to 1 in all three | Checked by calculation |

The guide has no entry on countdowns; that part is my own design.

**Your choice (31 December 2026): Quiz show, and old maps only.** Night and Poster are deleted. The question is always "When was this map made?", the years run from about 1500 to 1930, and the quotas in `quotas.json` are now final. The BCE switch is dropped from the screen; the rules still handle BCE.

## Task 3. Rules and room server (31 December 2026)

| Choice | Why |
|---|---|
| A room is one pure set of rules (`rules/room.ts`); the server only carries messages | The same rules can be tested in milliseconds, and the preview without a server uses them too |
| Maps nobody has ever seen come first, then those from more than 50 games ago | One player meets no map twice in 50 games and has seen all 1,000 after about 110 games. A phone remembers 1,000 maps |
| Two maps by the same maker never meet in one game | Not in the brief. Two sheets by Sanson from 1654 would give each other away |
| A guess may arrive 0.7 seconds late | It was sent in time but travelled slowly |
| A missing player holds up a round for 12 seconds at most; a missing host hands over after the same time | Long enough for a lift or a tunnel, short enough for the others |
| Opening the game twice moves the seat to the newer window | Otherwise one player could guess twice |

**Proof.** 10,000 simulated games follow every mixing rule. Three games of three phones over the network: 474 messages and 40 map files were searched for the year, title, maker, library, clues and other players' guesses, and nothing was found before a round ended. The same search does find them in the reveal.

## Task 4. One perfect round (31 December 2026)

| Choice | Why |
|---|---|
| The clock hangs over the upper edge of the map; the map starts below it | It is always in view and covers nothing |
| "Guess" needs four digits | All maps date from after 1500, and nobody sends half a year by accident |
| Points and standings stay hidden until the pins have landed | Otherwise the reveal gives itself away |
| Clue markers are pins whose tip touches the spot | A disc covered the very word the clue is about |
| Sounds are made by the browser: paper, pins, stamp, clock | No files to load and no licences. The clock ticks only in the last ten seconds and only until you have guessed |
| A tapped button gives the keyboard back | After pressing Mute, Enter used to press Mute again instead of sending the year |
| The map takes 59 to 61% of the height on phones, 70% on a tablet held upright | The brief asks for at least 55% |

**Measured** in Chromium: two rounds each on 360 x 740, 390 x 844, 820 x 1180, 1440 x 900, a 1024 x 600 laptop and a phone on its side, no console errors. With the processor slowed down four times: playable after 0.7 s on simulated 4G, first map sharp after 0.4 s, 60 frames per second while dragging. No accessibility problems found by axe in the light and dark versions. Not yet tested: real phones, Safari, Firefox.

## Tasks 5 and 6. A whole game alone and together (31 December 2026)

| Choice | Why |
|---|---|
| "Play alone" starts at once; the clock switch stands beside it | One tap to the first map |
| The example of the scoring stands on the home screen until there is a best game; then the ten blocks of that game take its place | Newcomers need the rule, others want their record |
| The picture on the home screen is a relief map of India from 1922 that was rejected for the game | It gives no answer away |
| A room lives at a short address, such as `/ABCD`; a reload returns to the same seat | The link, the QR code and the browser's reload all lead to the same place |
| A rematch goes back to the waiting room | Others can join between games |
| A room needs two players to start | Alone there is a better way in |
| Whoever leaves is asked once more, in the same spot | No accidental exit in the middle of a game |
| Only games alone count for the best total | In a room the others matter |

**Proof.** `tests/browser/games.ts` plays whole games in real browser windows against the real server: alone (with a reload in round 4 and an unfinished game that goes on after closing the page) and in rooms of 2, 5 and 8, with one phone on a very slow line, a reload in round 3, a lost connection in round 5 and a host who leaves in round 7. All phones end with the same standings. The whole game can be played with the keyboard only; axe finds no problems on any screen, light or dark.

## A page to play together before the server is online (31 December 2026)

| Choice | Why |
|---|---|
| Rooms run on the players' own phones, over the live room of a claude.ai page | Playable today, without a hosting account. The real server stays the plan for the release |
| One phone runs the rules; if it leaves, the next player's phone goes on from the last state after 3 seconds | Nobody can end the evening for the others by leaving |
| The page holds the answers | Unavoidable without a server. Fine among friends, not for the release |
| Only maps that have passed every check: 62 | The library's own rights statement has been read for these; for the others its website is not answering at the moment |

**Proof.** `tests/browser/table.ts` plays it with a stand-in for claude.ai's room: alone, and with 2, 5 and 8 phones, with a reload, a slow phone and a leading phone that leaves in round 6. All end with the same standings. Not tested: several real people on claude.ai.

## Online at Cloudflare with 62 maps (1 January 2027)

Address: https://play.year-of-the-map.workers.dev

| Choice | Why |
|---|---|
| Pictures and the built game lie in Workers KV, and the server hands them out | Free up to 1 GB, 1,000 new files and 100,000 reads a day, no payment card. Static files with the Worker were the first plan, but their upload signs in with a pass of its own, which the key storage of the build machine replaces. R2 has to be switched on by hand in the dashboard first; it is needed beyond about 200 maps |
| Pieces of 2048 points instead of 512, long side at most 6144 instead of 7000, no level below the small picture | 852 files instead of 12,000, and 2 to 12 requests for a map instead of dozens. Small lettering was compared on an emulated iPhone and stays sharp |
| No description file (.dzi): the viewer works it out from width and height | One request less before the map shows |
| A piece that failed is asked for again after a second | A phone that lost its signal for four seconds got no map for the whole round |
| A phone that is silent for 24 seconds is away | A locked phone does not say goodbye. Without a time limit everyone would have waited for it. Found by running the tests against the live server |
| `GAME_URL=https://… NODE_USE_ENV_PROXY=1` runs the same tests against the live server | The internet behaves differently from this computer |
| Neutral address | Nothing in it points to the owner |

## 100 maps, and a second check (1 January 2027)

| Choice | Why |
|---|---|
| 38 maps added, chosen to even out centuries and parts of the world; 31 of 100 makers are from outside Europe | The first 62 leaned on the 1500s and on Europe |
| Each of the 100 was looked at a second time: the sheet as players see it, with every clue spot enlarged next to its text | The brief asks for a second check from scratch |
| Of 50 new candidates 7 were dropped | The thing a clue speaks of could not be confirmed on the sheet, or the sheet was a later reprint (Oahu 1881) |
| Of the 62 maps already online 14 were corrected | One clue was plainly wrong (the Suez Canal is drawn on the map of 1869), one map still showed its year (1566, on a curved ribbon), the others had a pin beside the spot, a loose wording or a later date in pencil. That is more than 1 in 20, so the enlarged second look is now part of the method for every further map |
| A search by machine in eight directions was tried and dropped | It did not find the 1566 in a control, so it proves nothing. All maps whose year has no cover, but which the catalogue dates without brackets, were searched by eye instead: title, notes, margins |
| A map whose picture changes gets new file names | Phones keep pictures for a year |

193 further maps wait in `content/waiting`. They need the library's rights note and the second look.
