import {
  BOARD_COUNT,
  CLAIM_LENGTH,
  CLAIMS_TO_WIN,
  COLS,
  ROWS,
  type AppliedMove,
  type Board,
  type Cell,
  type Coord,
  type GameState,
  type Move,
  type Player,
} from "./types"

const DIRECTIONS: Coord[] = [
  { row: 0, col: 1 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: -1 },
]

export function opponent(player: Player): Player {
  return player === 1 ? 2 : 1
}

export function emptyBoard(): Board {
  return {
    cells: Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(0)),
    claimedBy: 0,
    claimLine: null,
  }
}

export function createGame(): GameState {
  return {
    boards: Array.from({ length: BOARD_COUNT }, () => emptyBoard()),
    current: 1,
    forcedBoard: null,
    winner: null,
    lastMove: null,
    history: [],
    claims: [0, 0, 0],
  }
}

export function cloneBoard(board: Board): Board {
  return {
    cells: board.cells.map((row) => row.slice() as Cell[]),
    claimedBy: board.claimedBy,
    claimLine: board.claimLine ? board.claimLine.map((c) => ({ ...c })) : null,
  }
}

export function cloneState(state: GameState): GameState {
  return {
    boards: state.boards.map(cloneBoard),
    current: state.current,
    forcedBoard: state.forcedBoard,
    winner: state.winner,
    lastMove: state.lastMove
      ? { ...state.lastMove }
      : null,
    history: state.history.map((move) => ({ ...move })),
    claims: [...state.claims] as [number, number, number],
  }
}

export function columnHeight(board: Board, col: number): number {
  let height = 0
  for (let row = 0; row < ROWS; row += 1) {
    if (board.cells[row][col] !== 0) height += 1
  }
  return height
}

export function isColumnFull(board: Board, col: number): boolean {
  return board.cells[ROWS - 1][col] !== 0
}

export function isBoardFull(board: Board): boolean {
  for (let col = 0; col < COLS; col += 1) {
    if (!isColumnFull(board, col)) return false
  }
  return true
}

export function isBoardOpen(board: Board): boolean {
  return board.claimedBy === 0 && !isBoardFull(board)
}

export function openBoards(state: GameState): number[] {
  const open: number[] = []
  for (let i = 0; i < BOARD_COUNT; i += 1) {
    if (isBoardOpen(state.boards[i])) open.push(i)
  }
  return open
}

export function playableBoards(state: GameState): number[] {
  if (state.winner) return []
  if (state.forcedBoard !== null && isBoardOpen(state.boards[state.forcedBoard])) {
    return [state.forcedBoard]
  }
  return openBoards(state)
}

export function legalMoves(state: GameState): Move[] {
  const moves: Move[] = []
  for (const board of playableBoards(state)) {
    for (let col = 0; col < COLS; col += 1) {
      if (!isColumnFull(state.boards[board], col)) {
        moves.push({ board, col })
      }
    }
  }
  return moves
}

export function isLegalMove(state: GameState, move: Move): boolean {
  if (state.winner) return false
  if (move.board < 0 || move.board >= BOARD_COUNT) return false
  if (move.col < 0 || move.col >= COLS) return false
  if (!playableBoards(state).includes(move.board)) return false
  return !isColumnFull(state.boards[move.board], move.col)
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS
}

export function findClaimLine(
  board: Board,
  player: Player,
  origin: Coord,
): Coord[] | null {
  for (const dir of DIRECTIONS) {
    const line: Coord[] = [origin]
    for (const sign of [1, -1] as const) {
      let row = origin.row + dir.row * sign
      let col = origin.col + dir.col * sign
      while (inBounds(row, col) && board.cells[row][col] === player) {
        if (sign === 1) line.push({ row, col })
        else line.unshift({ row, col })
        row += dir.row * sign
        col += dir.col * sign
      }
    }
    if (line.length >= CLAIM_LENGTH) {
      return line.slice(0, CLAIM_LENGTH)
    }
  }
  return null
}

export function nextForcedBoard(stateAfterDrop: GameState, col: number): number | null {
  const target = col
  if (isBoardOpen(stateAfterDrop.boards[target])) return target
  return null
}

export function computeWinner(state: GameState): GameState["winner"] {
  if (state.claims[1] >= CLAIMS_TO_WIN) return 1
  if (state.claims[2] >= CLAIMS_TO_WIN) return 2
  if (legalMoves({ ...state, winner: null }).length > 0) return null
  if (state.claims[1] > state.claims[2]) return 1
  if (state.claims[2] > state.claims[1]) return 2
  return "draw"
}

export function applyMove(state: GameState, move: Move): GameState {
  if (!isLegalMove(state, move)) {
    throw new Error(`Illegal move: board ${move.board} column ${move.col}`)
  }

  const next = cloneState(state)
  const board = next.boards[move.board]
  const row = columnHeight(board, move.col)
  board.cells[row][move.col] = next.current

  const line = findClaimLine(board, next.current, { row, col: move.col })
  let claimed = false
  if (line && board.claimedBy === 0) {
    board.claimedBy = next.current
    board.claimLine = line
    next.claims[next.current] += 1
    claimed = true
  }

  const applied: AppliedMove = {
    board: move.board,
    col: move.col,
    row,
    player: next.current,
    claimed,
    nextForcedBoard: null,
  }

  next.forcedBoard = nextForcedBoard(next, move.col)
  applied.nextForcedBoard = next.forcedBoard
  next.lastMove = applied
  next.history.push(applied)
  next.current = opponent(next.current)
  next.winner = computeWinner(next)
  if (next.winner) next.forcedBoard = null
  return next
}

export function undo(state: GameState): GameState {
  if (state.history.length === 0) return state
  return replay(state.history.slice(0, -1).map(({ board, col }) => ({ board, col })))
}

export function replay(moves: Move[]): GameState {
  let state = createGame()
  for (const move of moves) {
    state = applyMove(state, move)
  }
  return state
}

export function dropRow(state: GameState, board: number, col: number): number {
  return columnHeight(state.boards[board], col)
}

export function playerName(player: Player): string {
  return player === 1 ? "Red" : "Gold"
}
