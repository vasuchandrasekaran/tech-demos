import { playerName } from "./engine"
import type { GameState, PlayMode } from "./types"

const CLAIM_GLYPH = {
  0: "⬛",
  1: "🟥",
  2: "🟨",
} as const

export function claimGrid(state: GameState): string {
  const cells = state.boards.map((board) => CLAIM_GLYPH[board.claimedBy])
  return `${cells[0]}${cells[1]}\n${cells[2]}${cells[3]}`
}

export function resultHeadline(state: GameState): string {
  if (state.winner === "draw") return "Draw"
  if (state.winner === 1 || state.winner === 2) return `${playerName(state.winner)} wins`
  return "In progress"
}

export function shareSummary(state: GameState, mode: PlayMode): string {
  const modeLabel =
    mode === "pass" ? "Pass and play" : mode === "daily" ? "Daily challenge" : "Vs computer"
  return [
    "Redirect Four",
    resultHeadline(state),
    `${state.claims[1]}–${state.claims[2]} boards · ${modeLabel}`,
    claimGrid(state),
  ].join("\n")
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function downloadResultCard(state: GameState, mode: PlayMode) {
  const canvas = document.createElement("canvas")
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  ctx.fillStyle = "#161821"
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = "#f4f1ea"
  ctx.font = "600 42px ui-monospace, monospace"
  ctx.fillText("REDIRECT FOUR", 80, 140)

  ctx.font = "700 84px ui-monospace, monospace"
  ctx.fillText(resultHeadline(state).toUpperCase(), 80, 260)

  ctx.fillStyle = "#b7b3aa"
  ctx.font = "500 36px ui-monospace, monospace"
  ctx.fillText(`${state.claims[1]} – ${state.claims[2]} boards`, 80, 330)
  ctx.fillText(mode === "pass" ? "Pass and play" : mode === "daily" ? "Daily challenge" : "Vs computer", 80, 380)

  const colors = { 0: "#2a2e3b", 1: "#e24b4b", 2: "#e0a325" } as const
  const size = 280
  const gap = 36
  const originX = 80
  const originY = 480
  state.boards.forEach((board, index) => {
    const col = index % 2
    const row = Math.floor(index / 2)
    const x = originX + col * (size + gap)
    const y = originY + row * (size + gap)
    ctx.fillStyle = colors[board.claimedBy]
    ctx.fillRect(x, y, size, size)
    ctx.fillStyle = "#f4f1ea"
    ctx.font = "700 48px ui-monospace, monospace"
    ctx.fillText(String(index + 1), x + 24, y + 64)
  })

  ctx.fillStyle = "#8d8a84"
  ctx.font = "500 28px ui-monospace, monospace"
  ctx.fillText("Three boards take the match.", 80, 1240)

  canvas.toBlob((blob) => {
    if (!blob) return
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = "redirect-four-result.png"
    link.click()
    URL.revokeObjectURL(link.href)
  }, "image/png")
}
