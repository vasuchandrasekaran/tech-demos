import { useEffect, useMemo, useRef, useState } from "react"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import {
  ArrowCounterClockwiseIcon,
  MoonIcon,
  SunIcon,
} from "@phosphor-icons/react"
import { Arena } from "@/components/arena"
import { RulesCopy } from "@/components/rules-copy"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  dailyAlreadyWon,
  dailyMoveLimit,
  loadDailyRecord,
  recordDailyWin,
  todayStamp,
} from "@/game/daily"
import { applyMove, createGame, isLegalMove, legalMoves, playerName, undo } from "@/game/engine"
import { tapHaptic } from "@/game/haptics"
import { decodeMoves, readReplayParam, replayFromMoves, replayUrl } from "@/game/replay"
import { copyText, downloadResultCard, shareSummary } from "@/game/share"
import type { Difficulty, GameState, PlayMode } from "@/game/types"
import { chooseMove } from "@/game/ai"
import { useAiWorker } from "@/hooks/use-ai"

type Screen = "home" | "play" | "tutorial" | "replay"

export default function App() {
  const { theme, setTheme } = useTheme()
  const { think } = useAiWorker()
  const [screen, setScreen] = useState<Screen>("home")
  const [mode, setMode] = useState<PlayMode>("cpu")
  const [difficulty, setDifficulty] = useState<Difficulty>("medium")
  const [state, setState] = useState<GameState>(createGame)
  const [busy, setBusy] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [resultOpen, setResultOpen] = useState(false)
  const [tutorialStep, setTutorialStep] = useState(0)
  const [replayMoves, setReplayMoves] = useState<{ board: number; col: number }[]>([])
  const [replayIndex, setReplayIndex] = useState(0)
  const dailyLimit = dailyMoveLimit()
  const dailyRecord = loadDailyRecord()
  const thinking = useRef(false)
  const thinkTurn = useRef(0)

  const redMoves = state.history.filter((move) => move.player === 1).length
  const humanTurn =
    screen === "play" &&
    !state.winner &&
    (mode === "pass" || state.current === 1) &&
    !busy

  useEffect(() => {
    const raw = readReplayParam()
    if (!raw) return
    const moves = decodeMoves(raw)
    if (!moves || !replayFromMoves(moves)) {
      toast.error("That replay link is not valid.")
      return
    }
    setReplayMoves(moves)
    setReplayIndex(0)
    setState(createGame())
    setScreen("replay")
  }, [])

  useEffect(() => {
    if (screen !== "replay") return
    if (replayIndex >= replayMoves.length) return
    const timer = window.setTimeout(() => {
      const move = replayMoves[replayIndex]
      setState((current) => applyMove(current, move))
      setReplayIndex((index) => index + 1)
    }, 700)
    return () => window.clearTimeout(timer)
  }, [screen, replayIndex, replayMoves])

  useEffect(() => {
    if (screen !== "play" || mode === "pass" || state.winner || state.current !== 2) return
    if (thinking.current) return
    thinking.current = true
    setBusy(true)
    const level = mode === "daily" ? "medium" : difficulty
    const timeMs = level === "hard" ? 700 : 280
    const turn = state.history.length
    const token = thinkTurn.current + 1
    thinkTurn.current = token
    think(state, level, timeMs)
      .catch(() => chooseMove(state, level, { timeMs }))
      .then((move) => {
        if (thinkTurn.current !== token) return
        setState((current) => {
          if (current.history.length !== turn || current.current !== 2 || current.winner) {
            return current
          }
          if (!isLegalMove(current, move)) return current
          const next = applyMove(current, move)
          tapHaptic(next.lastMove?.claimed ? "claim" : "drop")
          return next
        })
      })
      .catch(() => {
        if (thinkTurn.current === token) toast.error("The computer could not move.")
      })
      .finally(() => {
        if (thinkTurn.current !== token) return
        thinking.current = false
        setBusy(false)
      })
  }, [screen, mode, state, difficulty, think])

  useEffect(() => {
    if (screen !== "play" || !state.winner) return
    setResultOpen(true)
    tapHaptic("win")
    if (mode === "daily" && state.winner === 1 && redMoves <= dailyLimit) {
      recordDailyWin()
    }
  }, [screen, state.winner, mode, redMoves, dailyLimit])

  const status = useMemo(() => {
    if (screen === "replay") {
      return replayIndex >= replayMoves.length ? "Replay finished" : "Replaying the match"
    }
    if (state.winner === "draw") return "Draw"
    if (state.winner) return `${playerName(state.winner)} wins`
    if (busy) return "Gold is thinking"
    const who = playerName(state.current)
    if (state.forcedBoard === null) return `${who} may play any open board`
    return `${who} must play board ${state.forcedBoard + 1}`
  }, [screen, replayIndex, replayMoves.length, state, busy])

  function startGame(nextMode: PlayMode, nextDifficulty: Difficulty = difficulty) {
    setMode(nextMode)
    setDifficulty(nextDifficulty)
    setState(createGame())
    setBusy(false)
    thinking.current = false
    thinkTurn.current += 1
    setResultOpen(false)
    setScreen("play")
  }

  function startTutorial() {
    setMode("pass")
    setState(createGame())
    setTutorialStep(0)
    setResultOpen(false)
    setScreen("tutorial")
  }

  function handleDrop(board: number, col: number) {
    if (screen === "tutorial") {
      handleTutorialDrop(board, col)
      return
    }
    if (!humanTurn) return
    if (!isLegalMove(state, { board, col })) {
      tapHaptic("deny")
      return
    }
    const next = applyMove(state, { board, col })
    setState(next)
    tapHaptic(next.lastMove?.claimed ? "claim" : "drop")
  }

  function handleTutorialDrop(board: number, col: number) {
    if (!isLegalMove(state, { board, col })) {
      tapHaptic("deny")
      return
    }
    let next = applyMove(state, { board, col })
    tapHaptic(next.lastMove?.claimed ? "claim" : "drop")
    if (tutorialStep === 0) {
      setTutorialStep(1)
    }
    const goldMoves = legalMoves(next)
    const gold = goldMoves.find((move) => move.col !== 1) ?? goldMoves[0]
    if (gold && !next.winner) {
      next = applyMove(next, gold)
    }
    if (next.boards.some((item) => item.claimedBy === 1)) {
      setTutorialStep(2)
    } else if (tutorialStep >= 1) {
      setTutorialStep(1)
    }
    setState(next)
  }

  async function shareResult() {
    const text = shareSummary(state, mode)
    const copied = await copyText(text)
    toast[copied ? "success" : "error"](copied ? "Result copied" : "Could not copy the result")
  }

  async function copyReplay() {
    const url = replayUrl(state.history.map(({ board, col }) => ({ board, col })))
    const copied = await copyText(url)
    toast[copied ? "success" : "error"](copied ? "Replay link copied" : "Could not copy the link")
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md flex-col px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <header className="mb-3 flex items-center justify-between gap-2">
        <button type="button" className="text-left" onClick={() => setScreen("home")}>
          <p className="text-[10px] tracking-[0.28em] text-muted-foreground">THE REDIRECT GAME</p>
          <h1 className="font-heading text-lg tracking-tight">Redirect Four</h1>
        </button>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setRulesOpen(true)}>
            Rules
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </Button>
        </div>
      </header>

      {screen === "home" && (
        <HomeScreen
          difficulty={difficulty}
          onDifficulty={setDifficulty}
          onCpu={() => startGame("cpu")}
          onPass={() => startGame("pass")}
          onDaily={() => startGame("daily")}
          onTutorial={startTutorial}
          dailyLimit={dailyLimit}
          streak={dailyRecord.streak}
          dailyDone={dailyAlreadyWon()}
        />
      )}

      {(screen === "play" || screen === "tutorial" || screen === "replay") && (
        <section className="flex flex-1 flex-col gap-3">
          {screen === "tutorial" && <TutorialBanner step={tutorialStep} />}
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm">{status}</p>
            <div className="flex gap-1">
              <Badge variant="secondary">Red {state.claims[1]}</Badge>
              <Badge variant="outline">Gold {state.claims[2]}</Badge>
            </div>
          </div>
          {mode === "daily" && screen === "play" && (
            <p className="text-xs text-muted-foreground">
              Daily: win as Red in {dailyLimit} drops. Used {redMoves}.
            </p>
          )}
          <Arena
            state={state}
            locked={screen === "replay" || busy || (screen === "play" && !humanTurn)}
            onDrop={handleDrop}
          />
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            {screen === "play" && mode === "pass" && (
              <Button
                variant="outline"
                onClick={() => setState((current) => undo(current))}
                disabled={state.history.length === 0}
              >
                <ArrowCounterClockwiseIcon data-icon="inline-start" />
                Undo
              </Button>
            )}
            {screen !== "replay" && (
              <Button variant="outline" onClick={() => (screen === "tutorial" ? startTutorial() : startGame(mode))}>
                New game
              </Button>
            )}
            <Button variant="ghost" onClick={() => setScreen("home")}>
              Home
            </Button>
          </div>
        </section>
      )}

      <Sheet open={rulesOpen} onOpenChange={setRulesOpen}>
        <SheetContent side="bottom" className="max-h-[85svh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>How to play</SheetTitle>
            <SheetDescription>Redirect Four in one sitting.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            <RulesCopy />
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={resultOpen} onOpenChange={setResultOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{state.winner === "draw" ? "Draw" : `${state.winner ? playerName(state.winner) : ""} wins`}</DialogTitle>
            <DialogDescription>
              {state.claims[1]}–{state.claims[2]} boards claimed. Share a spoiler-free summary or a replay link.
            </DialogDescription>
          </DialogHeader>
          {mode === "daily" && (
            <p className="text-xs text-muted-foreground">
              {state.winner === 1 && redMoves <= dailyLimit
                ? `Daily cleared in ${redMoves} drops.`
                : `Daily needs a Red win in ${dailyLimit} drops.`}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={shareResult}>
              Copy summary
            </Button>
            <Button variant="outline" onClick={() => downloadResultCard(state, mode)}>
              Save card
            </Button>
            <Button onClick={copyReplay}>Copy replay</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function HomeScreen({
  difficulty,
  onDifficulty,
  onCpu,
  onPass,
  onDaily,
  onTutorial,
  dailyLimit,
  streak,
  dailyDone,
}: {
  difficulty: Difficulty
  onDifficulty: (value: Difficulty) => void
  onCpu: () => void
  onPass: () => void
  onDaily: () => void
  onTutorial: () => void
  dailyLimit: number
  streak: number
  dailyDone: boolean
}) {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <Card>
        <CardHeader>
          <CardTitle>Claim three boards</CardTitle>
          <CardDescription>
            Drop a disc, claim a board with three in a row, and the column you used sends your
            opponent to that numbered board.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ToggleGroup
            type="single"
            value={difficulty}
            onValueChange={(value) => value && onDifficulty(value as Difficulty)}
            variant="outline"
            className="w-full"
          >
            <ToggleGroupItem value="easy" className="flex-1">
              Easy
            </ToggleGroupItem>
            <ToggleGroupItem value="medium" className="flex-1">
              Medium
            </ToggleGroupItem>
            <ToggleGroupItem value="hard" className="flex-1">
              Hard
            </ToggleGroupItem>
          </ToggleGroup>
          <Button size="lg" onClick={onCpu}>
            Play the computer
          </Button>
          <Button size="lg" variant="outline" onClick={onPass}>
            Pass and play
          </Button>
        </CardContent>
      </Card>
      <Card size="sm">
        <CardHeader>
          <CardTitle>Daily challenge</CardTitle>
          <CardDescription>
            {todayStamp()} · Win as Red in {dailyLimit} drops. Streak {streak}
            {dailyDone ? " · cleared today" : ""}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full" variant="secondary" onClick={onDaily}>
            {dailyDone ? "Play again" : "Start daily"}
          </Button>
        </CardContent>
      </Card>
      <Button variant="ghost" onClick={onTutorial}>
        3-step tutorial
      </Button>
    </div>
  )
}

function TutorialBanner({ step }: { step: number }) {
  const copy = [
    "Step 1 of 3 · Tap any column on any board. The first disc is free.",
    "Step 2 of 3 · The column you chose sends Gold to that numbered board. Follow the arrow.",
    "Step 3 of 3 · Make three in a row to claim a board. First to three boards wins the match.",
  ]
  return (
    <div className="border border-foreground/20 bg-muted px-3 py-2 text-xs leading-relaxed">
      {copy[Math.min(step, 2)]}
    </div>
  )
}
