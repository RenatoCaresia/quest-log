/** Vibração curta no Android. O iPhone não deixa sites vibrarem, então lá não acontece nada. */
export function vibrar(padrao: number | number[]): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(padrao);
}
