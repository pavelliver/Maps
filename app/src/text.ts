/** Every word of the game, in one place, so that another language can be added. */
export const T = {
  question: 'When was this map made?',
  lowest: 'Lowest total wins',
  exact: 'Exactly right',
  off: (n: number) => `${n} ${n === 1 ? 'year' : 'years'} off`,
  points: (n: string) => `${n} ${n === '1' ? 'point' : 'points'}`,
  noGuess: 'No guess before the time ran out',
  next: 'Next map',
  clues: 'How to date it',
  zoomIn: 'Zoom in', zoomOut: 'Zoom out', whole: 'Show the whole map',
  left: (s: number) => `${s} seconds left`,
};
