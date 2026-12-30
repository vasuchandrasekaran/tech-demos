# Redirect Four

## Goal

Ship a phone-first, shareable, installable game: four small gravity boards, claim a board with three in a row, and the column you drop into sends your opponent to that numbered board.

## Single-user MVP

One person on one device. Pass-and-play, or vs computer (Easy / Medium / Hard). Local state only. No backend, accounts, or API keys.

**In this cut**

- Full rules, 3-step interactive tutorial, in-app rules screen
- Pass-and-play with undo; vs computer at three strengths (Hard in a web worker)
- Drop, claim, and redirect animations; light/dark themes; vibration where the browser allows it
- End-of-game share: spoiler-free emoji summary, downloadable result card, replay URL
- Daily challenge (date-seeded “win as Red in N moves”) with a localStorage streak
- Installable PWA (manifest, icons, offline service worker)
- Capacitor config and wrap path for a later iOS build (no App Store submission)

**Out**

- Online multiplayer, accounts, leaderboards, analytics
- Native `ios/` project generation, signing, or store listing
- Hasbro / Connect Four trademarks in UI copy or assets

## Rules (decisions)

One sentence: *Drop a disc, claim a board with three in a row, and the column you used sends your opponent to that numbered board — first to claim three boards wins.*

| Topic | Decision | Why |
| --- | --- | --- |
| Board size | **4 columns × 5 rows** | Connect-3 on a 4×4 fills too fast and makes claims cheap. Five rows keep gravity, blocks, and diagonals interesting while still fitting a 2×2 phone layout. |
| Claim | First **three** in a row (horizontal, vertical, diagonal) claims that board for the player who made the line. | Matches the brief. A later line on an already claimed board does nothing. |
| Claimed boards | **Closed.** No further drops, even if cells remain. | Stops dumping discs onto a finished board just to steer the redirect. Open leftover cells would also make “full” vs “claimed” confusing. |
| Full, unclaimed | Closed for drops (no legal column). Treated like a claimed board for redirection. | Same as a filled board in the recursive Connect variant. |
| Redirect | Column `k` (1–4) sends the **opponent** to board `k` for their next move. | Core twist. |
| Free move | Opponent may play any **open** board (not claimed, not full) when the target board is claimed or full. The first move of the game is also free. | Standard recursive rule. |
| Self-send | Dropping in column `n` on board `n` sends the opponent back to board `n` if it is still open. | Legal and often strong; shown in the tutorial. |
| Win | First to **claim three boards** wins immediately. | Brief. |
| No moves left | If nobody has three claims: most boards claimed wins; equal claims is a draw. | Needed because closed boards can stall the match. |
| Simultaneous lines | One drop can complete more than one line; it still claims the board once. | Gravity drop is a single move. |

These edge cases also appear on the in-app rules screen.

## Outcome-oriented tasks

1. Scaffold Vite React + shadcn, PWA shell, original icon and name treatment.
2. Pure game engine with unit tests for drop, claim, redirect, free move, win, and tie-break.
3. Playable board UI: 2×2 boards, gravity drop, claim state, animated redirect arrow, target highlight.
4. Home, tutorial, rules, pass-and-play (undo), vs computer (worker AI).
5. Share summary, result image, replay-from-URL.
6. Daily challenge + streak if the core loop is solid.
7. Verify on a phone viewport, attach screenshot and gameplay video, open one PR.

## Stack

| Choice | Rationale |
| --- | --- |
| Vite + React + TypeScript (`bunx create-vite`) | Client-only SPA, static `dist/`, workers, and a later Capacitor `webDir`. Next.js / TanStack Start add server wiring this game does not need. |
| shadcn/ui, **Lyra** preset | Repo asks for the minimalist preset; Lyra is the sharp, low-radius named style. |
| Tailwind CSS v4 | Ships with the shadcn Vite setup. |
| Motion (`motion/react`) | Disc drop, claim, and redirect arrow need sequenced motion; CSS alone gets messy. |
| Vitest | Fast unit tests for the engine; no browser harness required for rules. |
| `vite-plugin-pwa` | Maintained manifest + Workbox offline precache. |
| Hand-written MCTS / alpha-beta in a worker | No extra AI library; Hard uses redirect-aware search so the UI never stalls. |
| `capacitor.config.ts` only | Documents `webDir: dist` without generating a native project. |

## AI

- **Easy:** take a claim, block a claim, otherwise a random legal move.
- **Medium:** depth-limited alpha-beta with a redirect-aware heuristic (claims, threats, forced board, send quality).
- **Hard:** iterative MCTS with tactical bias (claim / block / safe redirect), time-capped in a web worker.

## Share and replay

- Move list: each ply is `board` (1–4) + `column` (1–4). Free moves still record the chosen board.
- Replay URL: `?replay=` plus a compact encoding of that list. Opening it plays the game back; it does not spoil a live match.
- Clipboard summary: winner, mode, and a 2×2 claim grid using colored squares — no move list.
- Result card: canvas PNG download with the same spoiler-free summary.

## Daily challenge

Date-seeded start position or seed vs Medium computer. Red must win within N moves. Completing it extends a localStorage streak. Skip only if the core game is not solid.

## PWA and later iOS wrap

- Manifest name: **Redirect Four**. Theme colors follow light/dark.
- Service worker precaches the built assets for offline play.
- Capacitor path (do not run store submission). `capacitor.config.json` is already in the app (`appId: com.redirectfour.app`, `webDir: dist`):
  1. `bun add @capacitor/core @capacitor/cli @capacitor/ios`
  2. Production native build uses `base: './'` (already the Vite default here)
  3. `bun run build && bunx cap add ios && bunx cap sync ios`
  4. Open in Xcode on a Mac for icons, splash, signing, and later submission

## Testing

Unit tests for: gravity drop, three-in-a-row claim (H/V/D), claimed board closed, redirect to column board, free move when target closed, first-to-three win, most-boards tie-break, draw.

## Deferred

- Native iOS project, App Store assets beyond the web icon, Game Center
- Online play
- Stronger opening book
