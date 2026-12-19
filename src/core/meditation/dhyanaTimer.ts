// The meditation timer counts down from the clock, not from ticks: a phone slows or stops page
// timers while the screen is off, so a tick count would end the timer late. Pure helpers, tested.

/** The moment (ms) a timer with `secondsLeft` ends when started at `now`. */
export function timerEndsAt(secondsLeft: number, now: number): number {
  return now + Math.max(0, secondsLeft) * 1000;
}

/** Whole seconds left until `endAt`, never below 0 (1.2 s left shows as 2, like a wall clock). */
export function timerSecondsLeft(endAt: number, now: number): number {
  return Math.max(0, Math.ceil((endAt - now) / 1000));
}
