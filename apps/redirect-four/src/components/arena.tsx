import { motion } from "motion/react"
import { MiniBoard } from "@/components/mini-board"
import { playableBoards } from "@/game/engine"
import type { GameState } from "@/game/types"

type ArenaProps = {
  state: GameState
  onDrop: (board: number, col: number) => void
  locked: boolean
}

export function Arena({ state, onDrop, locked }: ArenaProps) {
  const playable = new Set(playableBoards(state))
  const last = state.lastMove
  const target = last?.nextForcedBoard

  return (
    <div className="relative">
      <div className="grid grid-cols-2 gap-2">
        {state.boards.map((board, index) => (
          <MiniBoard
            key={index}
            index={index}
            board={board}
            active={playable.has(index)}
            dimmed={!state.winner && playable.size > 0 && !playable.has(index) && board.claimedBy === 0}
            lastDrop={last && last.board === index ? { col: last.col, row: last.row } : null}
            current={state.current}
            disabled={locked || Boolean(state.winner)}
            onDrop={(col) => onDrop(index, col)}
          />
        ))}
      </div>
      {last && (
        <RedirectArrow
          fromBoard={last.board}
          fromCol={last.col}
          toBoard={target}
        />
      )}
    </div>
  )
}

function RedirectArrow({
  fromBoard,
  fromCol,
  toBoard,
}: {
  fromBoard: number
  fromCol: number
  toBoard: number | null | undefined
}) {
  const from = boardCenter(fromBoard)
  const to = toBoard === null || toBoard === undefined ? null : boardCenter(toBoard)
  const startX = from.x + (fromCol - 1.5) * 6
  const startY = from.y

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {to ? (
        <motion.g
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <motion.line
            x1={startX}
            y1={startY}
            x2={to.x}
            y2={to.y}
            stroke="currentColor"
            strokeWidth="0.8"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
          />
          <motion.polygon
            points={`${to.x},${to.y - 2.4} ${to.x - 2},${to.y + 1.6} ${to.x + 2},${to.y + 1.6}`}
            fill="currentColor"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          />
        </motion.g>
      ) : (
        <motion.text
          x="50"
          y="50"
          textAnchor="middle"
          className="fill-foreground text-[4px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          FREE MOVE
        </motion.text>
      )}
    </svg>
  )
}

function boardCenter(index: number) {
  const col = index % 2
  const row = Math.floor(index / 2)
  return {
    x: col === 0 ? 25 : 75,
    y: row === 0 ? 25 : 75,
  }
}
