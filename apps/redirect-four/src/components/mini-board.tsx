import { motion } from "motion/react"
import { cn } from "cn"
import { isBoardOpen, isColumnFull } from "@/game/engine"
import type { Board, Player } from "@/game/types"
import { COLS, ROWS } from "@/game/types"

type MiniBoardProps = {
  index: number
  board: Board
  active: boolean
  dimmed: boolean
  lastDrop: { col: number; row: number } | null
  current: Player
  onDrop: (col: number) => void
  disabled: boolean
}

export function MiniBoard({
  index,
  board,
  active,
  dimmed,
  lastDrop,
  current,
  onDrop,
  disabled,
}: MiniBoardProps) {
  const open = isBoardOpen(board)
  return (
    <div
      className={cn(
        "relative flex flex-col gap-1 border bg-card p-1.5 transition-all",
        active && "border-foreground ring-1 ring-foreground/40",
        !active && "border-border",
        dimmed && "opacity-40",
        board.claimedBy === 1 && "bg-[color-mix(in_oklch,var(--disc-red)_16%,var(--card))]",
        board.claimedBy === 2 && "bg-[color-mix(in_oklch,var(--disc-gold)_18%,var(--card))]",
      )}
    >
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[10px] tracking-[0.2em] text-muted-foreground">BOARD {index + 1}</span>
        {board.claimedBy !== 0 && (
          <span className="text-[10px] tracking-wide">
            {board.claimedBy === 1 ? "RED" : "GOLD"}
          </span>
        )}
      </div>
      <div className="grid grid-cols-4 gap-1">
        {Array.from({ length: COLS }, (_, col) => {
          const full = isColumnFull(board, col)
          const canDrop = !disabled && open && active && !full
          return (
            <button
              key={col}
              type="button"
              disabled={!canDrop}
              onClick={() => onDrop(col)}
              className={cn(
                "group/col flex flex-col gap-1 rounded-none p-0.5",
                canDrop && "hover:bg-muted/70",
              )}
              aria-label={`Board ${index + 1} column ${col + 1}`}
            >
              {Array.from({ length: ROWS }, (_, visual) => {
                const row = ROWS - 1 - visual
                const cell = board.cells[row][col]
                const isLast = lastDrop?.col === col && lastDrop.row === row
                const claimedCell = board.claimLine?.some((c) => c.row === row && c.col === col)
                return (
                  <span
                    key={row}
                    className="relative flex aspect-square items-center justify-center bg-muted/80"
                  >
                    {cell !== 0 && (
                      <motion.span
                        initial={isLast ? { y: -28, opacity: 0.2 } : false}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 420, damping: 24 }}
                        className={cn(
                          "block size-[78%] rounded-full shadow-sm",
                          cell === 1 ? "bg-[var(--disc-red)]" : "bg-[var(--disc-gold)]",
                          claimedCell && "ring-2 ring-foreground",
                        )}
                      />
                    )}
                    {cell === 0 && canDrop && row === topEmpty(board, col) && (
                      <span
                        className={cn(
                          "absolute size-[42%] rounded-full opacity-0 [@media(hover:hover)]:group-hover/col:opacity-40",
                          current === 1 ? "bg-[var(--disc-red)]" : "bg-[var(--disc-gold)]",
                        )}
                      />
                    )}
                  </span>
                )
              })}
              <span className="text-center text-[10px] text-muted-foreground">{col + 1}</span>
            </button>
          )
        })}
      </div>
      {board.claimedBy !== 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/15"
        >
          <span className="border border-foreground bg-background px-2 py-1 text-[10px] tracking-[0.18em]">
            CLAIMED
          </span>
        </motion.div>
      )}
    </div>
  )
}

function topEmpty(board: Board, col: number): number {
  for (let row = 0; row < ROWS; row += 1) {
    if (board.cells[row][col] === 0) return row
  }
  return -1
}
