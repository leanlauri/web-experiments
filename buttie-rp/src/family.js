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

// Whichever pair the player picks, the other pair comes along as well.
export const siblingsOf = (character) =>
  ['Butmin', 'Butsley'].includes(character) ? ['Main Character', 'Butko'] : ['Butmin', 'Butsley']

export const guests = ['Bear', 'Bao Bun', 'Angry Rainbow', 'Zip', 'William', 'Ferrandina', 'Snorlax']
export const familyX = 23
export const inDen = (p) => p.inside && !p.playroom && p.x > 18
export const sleepingBags = (p) => inDen(p) && p.activity === 'sleep'
export const bagX = (slot) => familyX + (slot - 2) * 1.77
export const familyGames = ['disco', 'picnic']

// Both twins share a routine with their carers. Regular meals, play and naps
// count too, even if the player takes a break or visits a different house.
export const tasks = ['Share a snack', 'Play together', 'Tuck them in']
const careActivities = [
  ['picnic', 'taco', 'pancakes', 'berry', 'cupcake'],
  ['disco', 'party', 'piano', 'read', 'catch', 'blocks', 'tent', 'train', 'book', 'craft', 'box'],
  ['sleep', 'bedtime', 'lightsOut'],
]
export function lookAfter(p, action) {
  if (p.inside && Number.isInteger(p.care) && careActivities[p.care]?.includes(action)) {
    p.care++
    p.twin.happy = 2
    return true
  }
}
