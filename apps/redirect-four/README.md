# Redirect Four

Phone-first game: four small gravity boards, claim a board with three in a row, and the column you drop into sends your opponent to that numbered board.

## Run

```bash
bun install
bun run dev
```

```bash
bun run test
bun run build
```

## Rules in brief

Boards are 4×5. Claimed boards are closed. If you are sent to a closed board, you may play anywhere open. First to three boards wins; if the boards lock up, most claims wins, otherwise the match is a draw.

See `PLAN.md` for the full rule decisions and the later iOS wrap path.
