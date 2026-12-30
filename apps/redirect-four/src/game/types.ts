export const BOARD_COUNT = 4
export const COLS = 4
export const ROWS = 5
export const CLAIM_LENGTH = 3
export const CLAIMS_TO_WIN = 3

export type Player = 1 | 2
export type Cell = 0 | Player
export type Winner = Player | "draw" | null

export type Coord = { row: number; col: number }

export type Board = {
  /** cells[row][col], row 0 is the bottom */
  cells: Cell[][]
  claimedBy: Player | 0
  claimLine: Coord[] | null
}

export type Move = {
  board: number
  col: number
}

export type AppliedMove = Move & {
  row: number
  player: Player
  claimed: boolean
  nextForcedBoard: number | null
}

export type GameState = {
  boards: Board[]
  current: Player
  /** Board index the current player must use, or null for a free choice */
  forcedBoard: number | null
  winner: Winner
  lastMove: AppliedMove | null
  history: AppliedMove[]
  claims: [number, number, number]
}

export type Difficulty = "easy" | "medium" | "hard"

export type PlayMode = "pass" | "cpu" | "daily"
