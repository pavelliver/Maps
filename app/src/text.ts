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
  offline: 'No connection. Trying again...', you: 'You',
};
