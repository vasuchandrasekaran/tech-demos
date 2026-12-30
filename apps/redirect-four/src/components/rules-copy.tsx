export function RulesCopy() {
  return (
    <div className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
      <p className="text-foreground">
        Drop a disc, claim a board with three in a row, and the column you used sends your opponent
        to that numbered board — first to claim three boards wins.
      </p>
      <ol className="flex list-decimal flex-col gap-2 pl-4">
        <li>Four boards sit in a 2×2 grid, numbered 1 to 4. Each board is 4 columns by 5 rows. Discs fall to the lowest open slot.</li>
        <li>Three of your discs in a row — across, up, or diagonal — claim that board.</li>
        <li>The column you drop into (1–4) sends the other player to the board with that number.</li>
        <li>The first move of the game may be on any board.</li>
        <li>Claimed boards are closed, even if empty slots remain. Full unclaimed boards are closed too.</li>
        <li>If you are sent to a closed board, you may play on any open board.</li>
        <li>Dropping in column 3 on board 3 sends the opponent back to board 3 if it is still open.</li>
        <li>First to three claimed boards wins. If no moves remain, most boards wins; equal claims are a draw.</li>
      </ol>
    </div>
  )
}
