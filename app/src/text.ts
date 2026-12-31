/** Every word of the game, in one place, so that another language can be added. */
const years = (n: number) => `${n} ${n === 1 ? 'year' : 'years'}`;
export const T = {
  name: 'Year of the Map', question: 'When was this map made?', lowest: 'Lowest total wins',
  map: 'Map', total: 'Total', of: (n: number) => `/${n}`,
  left: (s: number) => `${s} seconds left`, noClock: 'No time limit',
  guess: 'Guess', keys: 'Number keys', erase: 'Delete the last digit', yourYear: (y: string) => (y ? `Your year: ${y}` : 'No year typed yet'),
  describe: 'An old map. Drag to move, pinch or scroll to zoom.', zoomIn: 'Zoom in', zoomOut: 'Zoom out', full: 'Full screen', small: 'Back to the keys', soundOn: 'Turn sound on', soundOff: 'Turn sound off',
  yourGuess: 'Your guess', waiting: (n: string[]) => (n.length > 2 ? `Waiting for ${n.length} players` : `Waiting for ${n.join(' and ')}`),
  exact: 'Exactly right', off: (n: number, points: number) => (points === n ? `${years(n)} off = ${n} ${n === 1 ? 'point' : 'points'}` : `${years(n)} off, 100 points at most`), noGuess: 'No guess in time = 100 points',
  next: 'Next map', last: 'See the result', others: (n: string) => `${n} opens the next map`, clues: 'How to tell', clue: (n: number) => `Show clue ${n} on the map`, place: 'Standings',
  // Home
  short: 'See an old map. Type the year it was made.', alone: 'Play alone', open: 'Open a room', join: 'Join with a code', joinGo: 'Join', back: (code: string) => `Back to room ${code}`,
  clock: 'Clock', noLimit: 'Off', seconds: (n: number) => (n ? `${n} s` : 'Off'), best: 'Your best game', codeBox: (i: number) => `Letter ${i} of the code`,
  how: 'How points work', example: 'You say 1700. It was made between 1648 and 1659: 41 years off, 41 points.', exampleExact: 'Exactly right takes 20 points off.',
  // Name and room
  who: 'What is your name?', whoWhy: 'The others see it next to your guesses.', nameField: 'Your name', toRoom: (code: string) => `Join room ${code}`, cancel: 'Back', room: 'Room', scan: 'Scan to join, or type the code on the home screen.', share: 'Send the link', copied: 'Link copied', players: (n: number) => `${n} of 8 players`,
  start: 'Start the game', needTwo: 'Waiting for another player', hostStarts: (n: string) => `${n} starts the game`, isHost: 'opened the room', time: 'Time for each map', leave: 'Leave', leaveSure: 'Leave for good?', stay: 'Stay',
  // Result
  won: 'You won!', shared: (p: number) => `You share ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][p - 1]} place`, came: (p: number) => `You came ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][p - 1]}`, yourTotal: 'Your total', newBest: 'New best!', bestIs: (n: string) => `Your best is ${n}`, exacts: (n: number) => (n === 1 ? '1 exact answer' : `${n} exact answers`),
  again: 'Play again', home: 'Home', hostAgain: (n: string) => `${n} can start a rematch`, allMaps: 'The ten maps', said: (y: string) => `You said ${y}`, saidNothing: 'You did not guess', look: (t: string) => `Look at the map again: ${t}`, close: 'Close',
  // Trouble: every message says what to do.
  trouble: { 'no-room': ['This room does not exist', 'Check the four letters, or open a new room.'], full: ['This room is full', 'Eight players at most. Open a second room for the others.'], started: ['This game has already started', 'You can join when it is over. Ask the others to tell you.'], name: ['Please type a name', 'One letter is enough.'], 'signed-out': ['Rooms are not available here', 'Sign in to Claude and open the link again. If it still fails, ask for an invitation to this page. Playing alone always works.'], elsewhere: ['You are playing in another window', 'Go on there, or come back here.'] } as Record<string, [string, string]>,
  comeBack: 'Play here', connecting: 'Connecting...', retry: 'Try again', noServer: ['The game cannot be reached', 'Check your connection and try again.'],
  offline: 'No connection. Trying again...', you: 'You',
};
