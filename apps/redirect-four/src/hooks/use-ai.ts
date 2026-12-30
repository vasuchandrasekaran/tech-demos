import { useCallback, useEffect, useRef } from "react"
import type { AiRequest, AiResponse } from "@/game/ai.worker"
import type { Difficulty, GameState, Move } from "@/game/types"

export function useAiWorker() {
  const workerRef = useRef<Worker | null>(null)
  const pending = useRef(new Map<number, (move: Move) => void>())
  const nextId = useRef(1)

  useEffect(() => {
    const worker = new Worker(new URL("../game/ai.worker.ts", import.meta.url), {
      type: "module",
    })
    worker.onmessage = (event: MessageEvent<AiResponse>) => {
      const resolve = pending.current.get(event.data.id)
      if (resolve) {
        pending.current.delete(event.data.id)
        resolve(event.data.move)
      }
    }
    worker.onerror = () => {
      pending.current.clear()
    }
    workerRef.current = worker
    return () => {
      worker.terminate()
      workerRef.current = null
      pending.current.clear()
    }
  }, [])

  const think = useCallback((state: GameState, difficulty: Difficulty, timeMs?: number): Promise<Move> => {
    const worker = workerRef.current
    if (!worker) {
      return Promise.reject(new Error("AI worker is not ready"))
    }
    const id = nextId.current
    nextId.current += 1
    return new Promise((resolve, reject) => {
      pending.current.set(id, resolve)
      const payload: AiRequest = { id, state, difficulty, timeMs }
      try {
        worker.postMessage(payload)
      } catch (error) {
        pending.current.delete(id)
        reject(error)
      }
    })
  }, [])

  return { think }
}
