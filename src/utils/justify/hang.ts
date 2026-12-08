const HANG_SHARES: ReadonlyMap<string, number> = new Map([
  ['.', 1],
  [',', 1],
  [';', 0.5],
  [':', 0.5],
  ['!', 0.5],
  ['?', 0.5],
  ['“', 0.5],
  ['”', 0.5],
  ['’', 0.5],
  [')', 0.5],
  ['-', 0.5],
  ['…', 0.5],
])

const hangShare = (char: string) => HANG_SHARES.get(char) ?? 0

export const getHangWidth = (charWidth: number, char: string) =>
  charWidth * hangShare(char)

export const getTrailingHang = (text: string) => {
  const trimmed = text.trimEnd()
  const index = trimmed.length - 1
  const char = trimmed.charAt(index)
  return hangShare(char) > 0 ? { index, char } : undefined
}
