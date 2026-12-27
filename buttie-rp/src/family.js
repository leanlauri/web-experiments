// Colours run from the centre of each plush to the outside of its arch.
export const bands = {
  'Main Character': [0x58c9ff, 0xb47aed, 0xff89c4],
  Butko: [0x3695ff, 0xff85c3, 0x9953ce, 0xed3457],
  Butmin: [0xffab5b, 0xb672de, 0xf391db],
  Butsley: [0xffdc68, 0xff933f, 0xea4556],
  'Angry Rainbow': [0x95d66a, 0x69b7ef, 0xff91b7, 0xf9af4c],
}
export const newcomers = ['Butmin', 'Butsley', 'Bear', 'Bao Bun', 'Angry Rainbow']
export const twinOf = (character) => {
  if (character === 'Butko') return 'Main Character'
  if (character === 'Butmin') return 'Butsley'
  if (character === 'Butsley') return 'Butmin'
  return 'Butko'
}
export const toyName = (character) => (character === 'Main Character' ? 'Butty' : character)
export const twinName = (character) => toyName(twinOf(character))
