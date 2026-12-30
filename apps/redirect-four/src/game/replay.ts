import { isLegalMove, replay } from "./engine"
import type { GameState, Move } from "./types"

export function encodeMoves(moves: Move[]): string {
  return moves.map((move) => `${move.board + 1}${move.col + 1}`).join("")
}

export function decodeMoves(raw: string): Move[] | null {
  const cleaned = raw.trim()
  if (!cleaned || cleaned.length % 2 !== 0 || /[^1-4]/.test(cleaned)) return null
  const moves: Move[] = []
  for (let i = 0; i < cleaned.length; i += 2) {
    moves.push({
      board: Number(cleaned[i]) - 1,
      col: Number(cleaned[i + 1]) - 1,
    })
  }
  return moves
}

export function replayFromMoves(moves: Move[]): GameState | null {
  try {
    let state = replay([])
    for (const move of moves) {
      if (!isLegalMove(state, move)) return null
      state = replay([...state.history.map(({ board, col }) => ({ board, col })), move])
    }
    return state
  } catch {
    return null
  }
}

export function readReplayParam(search = window.location.search): string | null {
  const value = new URLSearchParams(search).get("replay")
  return value && value.length > 0 ? value : null
}

export function replayUrl(moves: Move[], origin = window.location.origin, path = window.location.pathname): string {
  const url = new URL(path, origin)
  url.searchParams.set("replay", encodeMoves(moves))
  return url.toString()
}
