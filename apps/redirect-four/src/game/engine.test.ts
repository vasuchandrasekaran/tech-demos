import { describe, expect, it } from "vitest"
import {
  applyMove,
  computeWinner,
  createGame,
  isBoardOpen,
  isLegalMove,
  legalMoves,
  replay,
  undo,
} from "./engine"
import type { GameState, Move } from "./types"
import { COLS, ROWS } from "./types"

const VERTICAL: Move[] = [
  { board: 0, col: 1 },
  { board: 1, col: 0 },
  { board: 0, col: 1 },
  { board: 1, col: 0 },
  { board: 0, col: 1 },
]

const HORIZONTAL: Move[] = [
  { board: 0, col: 0 },
  { board: 0, col: 0 },
  { board: 0, col: 1 },
  { board: 1, col: 0 },
  { board: 0, col: 2 },
]

const DIAGONAL: Move[] = [
  { board: 0, col: 0 },
  { board: 0, col: 0 },
  { board: 0, col: 0 },
  { board: 0, col: 1 },
  { board: 1, col: 0 },
  { board: 0, col: 0 },
  { board: 0, col: 1 },
  { board: 1, col: 0 },
  { board: 0, col: 2 },
]

const RED_WINS: Move[] = [
  { board: 0, col: 0 },
  { board: 0, col: 3 },
  { board: 3, col: 0 },
  { board: 0, col: 3 },
  { board: 3, col: 0 },
  { board: 0, col: 2 },
  { board: 2, col: 0 },
  { board: 0, col: 2 },
  { board: 2, col: 0 },
  { board: 0, col: 0 },
  { board: 0, col: 0 },
  { board: 0, col: 0 },
  { board: 0, col: 0 },
  { board: 0, col: 3 },
  { board: 3, col: 0 },
  { board: 2, col: 3 },
  { board: 2, col: 0 },
  { board: 1, col: 3 },
  { board: 1, col: 0 },
  { board: 1, col: 3 },
  { board: 1, col: 0 },
  { board: 1, col: 2 },
  { board: 1, col: 0 },
]

describe("gravity", () => {
  it("drops discs to the lowest empty cell", () => {
    const state = replay([
      { board: 0, col: 0 },
      { board: 0, col: 0 },
    ])
    expect(state.boards[0].cells[0][0]).toBe(1)
    expect(state.boards[0].cells[1][0]).toBe(2)
    expect(state.boards[0].cells[2][0]).toBe(0)
  })
})

describe("redirect", () => {
  it("lets the first move go to any board", () => {
    expect(legalMoves(createGame())).toHaveLength(16)
  })

  it("sends the opponent to the board matching the column", () => {
    const state = replay([{ board: 2, col: 3 }])
    expect(state.forcedBoard).toBe(3)
    expect(state.current).toBe(2)
    expect(legalMoves(state).every((move) => move.board === 3)).toBe(true)
  })

  it("gives a free move when the target board is claimed", () => {
    const claimed = replay(VERTICAL)
    expect(claimed.boards[0].claimedBy).toBe(1)
    const sentHome = applyMove(claimed, { board: 1, col: 0 })
    expect(sentHome.forcedBoard).toBeNull()
    expect(sentHome.current).toBe(1)
    expect(isLegalMove(sentHome, { board: 0, col: 2 })).toBe(false)
    const boards = new Set(legalMoves(sentHome).map((move) => move.board))
    expect(boards.has(0)).toBe(false)
    expect(boards.size).toBeGreaterThan(1)
  })

  it("closes a claimed board even if cells remain", () => {
    const state = replay(VERTICAL)
    expect(isBoardOpen(state.boards[0])).toBe(false)
    expect(state.boards[0].cells[3][1]).toBe(0)
    expect(isLegalMove({ ...state, forcedBoard: null, current: 1 }, { board: 0, col: 2 })).toBe(
      false,
    )
  })
})

describe("claim", () => {
  it("claims a vertical three", () => {
    const state = replay(VERTICAL)
    expect(state.boards[0].claimedBy).toBe(1)
    expect(state.claims[1]).toBe(1)
    expect(state.boards[0].claimLine).toHaveLength(3)
  })

  it("claims a horizontal three", () => {
    const state = replay(HORIZONTAL)
    expect(state.boards[0].claimedBy).toBe(1)
    expect(state.boards[0].claimLine).toEqual([
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ])
  })

  it("claims a diagonal three", () => {
    const state = replay(DIAGONAL)
    expect(state.boards[0].claimedBy).toBe(1)
    expect(state.boards[0].claimLine).toHaveLength(3)
  })
})

describe("win and tie-break", () => {
  it("wins when a player claims three boards", () => {
    const state = replay(RED_WINS)
    expect(state.claims[1]).toBe(3)
    expect(state.winner).toBe(1)
    expect(legalMoves(state)).toHaveLength(0)
  })

  it("awards the match to the player with more claims when no moves remain", () => {
    const state = filledTieBreakState(2, 1)
    expect(computeWinner(state)).toBe(1)
  })

  it("draws when claims are level and no moves remain", () => {
    const state = filledTieBreakState(1, 1)
    expect(computeWinner(state)).toBe("draw")
  })

  it("undo restores the previous position", () => {
    const state = replay([
      { board: 0, col: 1 },
      { board: 1, col: 2 },
    ])
    const previous = undo(state)
    expect(previous.history).toHaveLength(1)
    expect(previous.forcedBoard).toBe(1)
    expect(previous.current).toBe(2)
  })
})

function filledTieBreakState(redClaims: number, goldClaims: number): GameState {
  const state = createGame()
  for (const board of state.boards) {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        board.cells[row][col] = ((row + col) % 2 === 0 ? 1 : 2)
      }
    }
  }
  state.boards[0].claimedBy = redClaims > 0 ? 1 : 0
  state.boards[1].claimedBy = redClaims > 1 ? 1 : 0
  state.boards[2].claimedBy = goldClaims > 0 ? 2 : 0
  state.boards[3].claimedBy = goldClaims > 1 ? 2 : 0
  state.claims = [0, redClaims, goldClaims]
  state.winner = null
  return state
}
