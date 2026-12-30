import {
  applyMove,
  isBoardOpen,
  legalMoves,
  opponent,
} from "./engine"
import type { Difficulty, GameState, Move, Player } from "./types"
import { BOARD_COUNT, COLS, ROWS } from "./types"

function winningMoves(state: GameState, player: Player): Move[] {
  const view = { ...state, current: player }
  return legalMoves(view).filter((move) => {
    const next = applyMove(view, move)
    return next.boards[move.board].claimedBy === player || next.winner === player
  })
}

function randomMove(moves: Move[], rng: () => number): Move {
  return moves[Math.floor(rng() * moves.length)]!
}

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function evaluate(state: GameState, me: Player): number {
  if (state.winner === me) return 100000
  if (state.winner === opponent(me)) return -100000
  if (state.winner === "draw") return 0

  const them = opponent(me)
  let score = (state.claims[me] - state.claims[them]) * 800

  for (let b = 0; b < BOARD_COUNT; b += 1) {
    const board = state.boards[b]
    if (board.claimedBy === me) score += 120
    if (board.claimedBy === them) score -= 120
    if (!isBoardOpen(board)) continue
    score += threatScore(board.cells, me) - threatScore(board.cells, them)
  }

  if (state.forcedBoard !== null) {
    const forced = state.boards[state.forcedBoard]
    const toMove = state.current
    const claimsNow = winningMoves(state, toMove).some((m) => m.board === state.forcedBoard)
    if (claimsNow) score += toMove === me ? 250 : -250
    if (!isBoardOpen(forced)) score += 0
  }

  return score
}

function threatScore(cells: GameState["boards"][0]["cells"], player: Player): number {
  let score = 0
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ] as const
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      for (const [dr, dc] of dirs) {
        let mine = 0
        let empty = 0
        let blocked = false
        for (let k = 0; k < 3; k += 1) {
          const r = row + dr * k
          const c = col + dc * k
          if (r < 0 || r >= ROWS || c < 0 || c >= COLS) {
            blocked = true
            break
          }
          const cell = cells[r][c]
          if (cell === player) mine += 1
          else if (cell === 0) empty += 1
          else {
            blocked = true
            break
          }
        }
        if (blocked) continue
        if (mine === 2 && empty === 1) score += 18
        if (mine === 1 && empty === 2) score += 3
      }
    }
  }
  return score
}

function orderMoves(state: GameState, moves: Move[]): Move[] {
  const me = state.current
  return moves.slice().sort((a, b) => moveScore(state, b, me) - moveScore(state, a, me))
}

function moveScore(state: GameState, move: Move, me: Player): number {
  const next = applyMove(state, move)
  if (next.winner === me) return 10000
  if (next.boards[move.board].claimedBy === me) return 5000
  const oppClaim = winningMoves(next, opponent(me)).length > 0
  if (oppClaim) return -2000
  return evaluate(next, me)
}

function alphabeta(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  me: Player,
): number {
  if (depth === 0 || state.winner) return evaluate(state, me)
  const moves = orderMoves(state, legalMoves(state))
  if (moves.length === 0) return evaluate(state, me)

  if (state.current === me) {
    let best = -Infinity
    for (const move of moves) {
      best = Math.max(best, alphabeta(applyMove(state, move), depth - 1, alpha, beta, me))
      alpha = Math.max(alpha, best)
      if (beta <= alpha) break
    }
    return best
  }

  let best = Infinity
  for (const move of moves) {
    best = Math.min(best, alphabeta(applyMove(state, move), depth - 1, alpha, beta, me))
    beta = Math.min(beta, best)
    if (beta <= alpha) break
  }
  return best
}

function chooseAlphaBeta(state: GameState, depth: number): Move {
  const me = state.current
  const moves = orderMoves(state, legalMoves(state))
  let bestMove = moves[0]!
  let best = -Infinity
  for (const move of moves) {
    const score = alphabeta(applyMove(state, move), depth - 1, -Infinity, Infinity, me)
    if (score > best) {
      best = score
      bestMove = move
    }
  }
  return bestMove
}

type Node = {
  state: GameState
  move: Move | null
  parent: Node | null
  children: Node[]
  untried: Move[]
  wins: number
  visits: number
}

function uct(child: Node, parentVisits: number): number {
  if (child.visits === 0) return Infinity
  return child.wins / child.visits + 1.35 * Math.sqrt(Math.log(parentVisits) / child.visits)
}

function select(node: Node): Node {
  let current = node
  while (current.untried.length === 0 && current.children.length > 0 && !current.state.winner) {
    current = current.children.reduce((best, child) =>
      uct(child, current.visits) > uct(best, current.visits) ? child : best,
    )
  }
  return current
}

function expand(node: Node, rng: () => number): Node {
  if (node.untried.length === 0 || node.state.winner) return node
  const index = Math.floor(rng() * node.untried.length)
  const move = node.untried.splice(index, 1)[0]!
  const child: Node = {
    state: applyMove(node.state, move),
    move,
    parent: node,
    children: [],
    untried: legalMoves(applyMove(node.state, move)),
    wins: 0,
    visits: 0,
  }
  node.children.push(child)
  return child
}

function rollout(state: GameState, me: Player, rng: () => number): number {
  let current = state
  let guard = 0
  while (!current.winner && guard < 90) {
    const moves = legalMoves(current)
    if (moves.length === 0) break
    const claims = winningMoves(current, current.current)
    const blocks = winningMoves(
      { ...current, current: opponent(current.current) },
      opponent(current.current),
    )
    let move: Move
    if (claims.length) move = claims[0]!
    else if (blocks.length) {
      const blockCols = new Set(blocks.map((m) => `${m.board}:${m.col}`))
      const blocking = moves.filter((m) => blockCols.has(`${m.board}:${m.col}`))
      move = blocking.length ? randomMove(blocking, rng) : randomMove(moves, rng)
    } else {
      const ranked = orderMoves(current, moves)
      move = rng() < 0.7 ? ranked[0]! : randomMove(moves, rng)
    }
    current = applyMove(current, move)
    guard += 1
  }
  if (current.winner === me) return 1
  if (current.winner === "draw" || current.winner === null) return 0.5
  return 0
}

function backprop(node: Node, resultFromRoot: number, rootPlayer: Player) {
  let current: Node | null = node
  while (current) {
    current.visits += 1
    const playerJustMoved = current.state.current === rootPlayer ? opponent(rootPlayer) : rootPlayer
    current.wins += playerJustMoved === rootPlayer ? resultFromRoot : 1 - resultFromRoot
    current = current.parent
  }
}

function chooseMcts(state: GameState, timeMs: number, rng: () => number): Move {
  const root: Node = {
    state,
    move: null,
    parent: null,
    children: [],
    untried: legalMoves(state),
    wins: 0,
    visits: 0,
  }
  const me = state.current
  const deadline = Date.now() + timeMs
  let iterations = 0
  while (Date.now() < deadline && iterations < 4000) {
    const leaf = select(root)
    const child = expand(leaf, rng)
    const result = rollout(child.state, me, rng)
    backprop(child, result, me)
    iterations += 1
  }
  if (root.children.length === 0) return legalMoves(state)[0]!
  return root.children.reduce((best, child) => (child.visits > best.visits ? child : best)).move!
}

function chooseEasy(state: GameState, rng: () => number): Move {
  const moves = legalMoves(state)
  const claims = winningMoves(state, state.current)
  if (claims.length) return claims[0]!
  const threats = winningMoves({ ...state, current: opponent(state.current) }, opponent(state.current))
  const blocks = moves.filter((move) =>
    threats.some((threat) => threat.board === move.board && threat.col === move.col),
  )
  if (blocks.length && rng() < 0.55) return blocks[0]!
  return randomMove(moves, rng)
}

export function chooseMove(
  state: GameState,
  difficulty: Difficulty,
  options?: { seed?: number; timeMs?: number },
): Move {
  const moves = legalMoves(state)
  if (moves.length === 0) {
    throw new Error("No legal moves")
  }
  const rng = mulberry32(options?.seed ?? Date.now())
  if (difficulty === "easy") return chooseEasy(state, rng)
  if (difficulty === "medium") return chooseAlphaBeta(state, 4)
  return chooseMcts(state, options?.timeMs ?? 650, rng)
}
