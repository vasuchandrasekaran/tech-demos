export function tapHaptic(kind: "drop" | "claim" | "win" | "deny" = "drop") {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return
  if (kind === "drop") navigator.vibrate(12)
  if (kind === "claim") navigator.vibrate([18, 30, 18])
  if (kind === "win") navigator.vibrate([24, 40, 24, 40, 36])
  if (kind === "deny") navigator.vibrate(30)
}
