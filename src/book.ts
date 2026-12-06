/** Short public opening lines. A move is "theory" when the game's UCI list is still inside one of these. */
export const BOOK: readonly (readonly string[])[] = [
  ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'],
  ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'],
  ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4'],
  ['e2e4', 'c7c5', 'g1f3', 'd7d6'],
  ['e2e4', 'c7c5', 'g1f3', 'b8c6'],
  ['e2e4', 'e7e6', 'd2d4'],
  ['e2e4', 'c7c6', 'd2d4'],
  ['e2e4', 'e7e5', 'f2f4'],
  ['e2e4', 'd7d5'],
  ['d2d4', 'd7d5', 'c2c4'],
  ['d2d4', 'g8f6', 'c2c4'],
  ['d2d4', 'd7d5', 'g1f3'],
  ['c2c4', 'e7e5', 'b1c3'],
  ['g1f3', 'd7d5', 'd2d4'],
  ['e2e4', 'e7e5', 'g1f3', 'g8f6'],
];

export function isBookLine(ucis: readonly string[]): boolean {
  if (!ucis.length || ucis.length > 12) return false;
  return BOOK.some((line) => line.length >= ucis.length && ucis.every((u, i) => line[i] === u));
}
