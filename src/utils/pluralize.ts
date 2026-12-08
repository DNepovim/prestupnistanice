export const pluralize = (
  count: number,
  [one, few, many]: readonly [string, string, string],
  separator = ' ',
) => {
  if (count === 1) {
    return `${String(count)}${separator}${one}`
  }
  return `${String(count)}${separator}${count >= 2 && count <= 4 ? few : many}`
}
