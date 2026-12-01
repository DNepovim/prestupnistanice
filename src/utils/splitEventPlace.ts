export const splitEventPlace = (place: string) => {
  const [name = place, ...rest] = place.split(/,\s*/)
  return {
    name,
    address: rest.join(', ').replace(/ (\S+)$/, ' $1'),
  }
}
