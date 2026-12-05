export const joinWords = (texts: string[], conjunction = 'a') =>
  texts
    .map((t, i) => {
      if (i === texts.length - 2) {
        return `${t} ${conjunction} `
      }
      return i === texts.length - 1 ? t : `${t}, `
    })
    .join('')
