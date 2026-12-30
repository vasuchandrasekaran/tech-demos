import { chooseMove } from "./ai"
import type { Difficulty, GameState } from "./types"

export type AiRequest = {
  id: number
  state: GameState
  difficulty: Difficulty
  seed?: number
  timeMs?: number
}

export type AiResponse = {
  id: number
  move: { board: number; col: number }
}

self.onmessage = (event: MessageEvent<AiRequest>) => {
  const { id, state, difficulty, seed, timeMs } = event.data
  const move = chooseMove(state, difficulty, { seed, timeMs })
  const response: AiResponse = { id, move }
  self.postMessage(response)
}
