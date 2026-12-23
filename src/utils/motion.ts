export const DURATION_HOVER_MS = 160
export const DURATION_SMALL_MS = 260
export const DURATION_PANEL_MS = 500
export const DURATION_PAGE_MS = 750

export const EASE_OUT = 'cubic-bezier(0.6, 0, 0.1, 1)'
export const EASE_IN = 'cubic-bezier(0.7, 0, 0.4, 1)'
export const EASE_HOVER = 'cubic-bezier(0.2, 0.7, 0.2, 1)'

const NEWTON_ITERATIONS = 8
const BISECTION_ITERATIONS = 24
const SOLVER_EPSILON = 1e-5

const cubicBezier = (x1: number, y1: number, x2: number, y2: number) => {
  const coordinate = (a: number, b: number, t: number) =>
    3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3
  const slope = (a: number, b: number, t: number) =>
    3 * a * (1 - t) ** 2 + 6 * (b - a) * (1 - t) * t + 3 * (1 - b) * t ** 2

  const newton = (x: number) =>
    Array.from({ length: NEWTON_ITERATIONS }).reduce<number>((t) => {
      const derivative = slope(x1, x2, t)
      return Math.abs(derivative) < SOLVER_EPSILON
        ? t
        : t - (coordinate(x1, x2, t) - x) / derivative
    }, x)

  const bisect = (x: number) =>
    Array.from({ length: BISECTION_ITERATIONS }).reduce<{ low: number; high: number }>(
      ({ low, high }) =>
        coordinate(x1, x2, (low + high) / 2) < x
          ? { low: (low + high) / 2, high }
          : { low, high: (low + high) / 2 },
      { low: 0, high: 1 },
    )

  return (x: number) => {
    if (x <= 0 || x >= 1) {
      return Math.min(Math.max(x, 0), 1)
    }
    const guess = newton(x)
    const solved =
      guess >= 0 && guess <= 1 && Math.abs(coordinate(x1, x2, guess) - x) < SOLVER_EPSILON
        ? guess
        : (({ low, high }) => (low + high) / 2)(bisect(x))
    return coordinate(y1, y2, solved)
  }
}

export const easeOut = cubicBezier(0.6, 0, 0.1, 1)
export const easeHover = cubicBezier(0.2, 0.7, 0.2, 1)
