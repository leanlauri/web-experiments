export const clubs = {
  patterns: { name: 'Pattern lab', icon: 'blocks', goal: 'Finish 3 rows' },
  shop: { name: 'Star shop', icon: 'cupcake', goal: 'Pay for 3 treats' },
  spelling: { name: 'Word builder', icon: 'book', goal: 'Build 3 words' },
  garden: { name: 'Grow a garden', icon: 'blossom', goal: 'Grow 3 plants' },
  clues: { name: 'Who am I?', icon: 'help', goal: 'Solve 3 riddles' },
}

const words = [
  'sun',
  'duck',
  'moon',
  'apple',
  'star',
  'train',
  'tent',
  'cup',
  'bell',
  'ball',
  'book',
  'heart',
  'taco',
  'box',
  'house',
]
const riddles = [
  ['I have wings and stripes. I buzz from flower to flower.', 'William'],
  ['I wear a green scarf and a pink cap.', 'Ferrandina'],
  ['I am a teacher with a keyhole for a nose.', 'Mrs. Key'],
  ['Pull my little tab to close your coat.', 'Zip'],
  ['I am round and squishy with a flower on my little hat.', 'Bao Bun'],
  ['I have sharp little teeth and colourful stripes in an arch.', 'Angry Rainbow'],
  ['My twin is Butsley. I have a tangerine tummy.', 'Butmin'],
  ['My twin is Butmin. I have a yellow tummy.', 'Butsley'],
  ['I have a red stripe on top and a blue tummy. My twin is Butty.', 'Butko'],
  ['I have two round ears, a grey coat and my paws are up.', 'Bear'],
]
const pictures = [
  'star',
  'apple',
  'moon',
  'duck',
  'berry',
  'blossom',
  'heart',
  'butterfly',
  'cupcake',
  'ball',
]
export function clubRound(id, seed, round) {
  const n = seed + round
  if (id === 'patterns') {
    const a = pictures.slice(n % 5, (n % 5) + 3)
    const row = ['010101', '001001', '012012', '011011', '012210'][n % 5]
    const sequence = [...row].map((i) => a[i])
    return {
      prompt: 'What comes next?',
      answer: [sequence.pop()],
      pictures: sequence,
      choices: a,
      hint: 'Say the pattern out loud.',
    }
  }
  if (id === 'spelling') {
    const word = words[n % words.length]
    return {
      prompt: 'Spell the picture',
      pictures: [word],
      answer: [...word.toUpperCase()],
      choices: [...new Set((word + 'xz').toUpperCase())],
      hint: 'Try spelling ' + word.toUpperCase() + '.',
    }
  }
  if (id === 'shop') {
    const cost = 3 + ((n * 3) % 10)
    return {
      prompt: 'Pay exactly ' + cost + ' stars',
      target: cost,
      pictures: [['taco', 'pancakes', 'berry', 'cupcake'][n % 4]],
      choices: [1, 2, 5],
      hint: 'That’s too much! Try smaller coins.',
    }
  }
  if (id === 'garden') {
    const flower = ['blossom', 'apple', 'berry'][n % 3]
    return {
      prompt: 'Grow a ' + ['flower', 'tree', 'strawberry'][n % 3],
      pictures: [flower],
      choices: ['Seed', 'Water', 'Sun', 'Pick', 'Snow'],
      answer: ['Seed', 'Water', 'Sun', 'Pick'],
      hint: 'Plant the seed, water it, give it sun, then pick!',
    }
  }
  const [prompt, name] = riddles[n % riddles.length]
  return {
    prompt,
    answer: [name],
    choices: [name, riddles[(n + 3) % riddles.length][1], riddles[(n + 7) % riddles.length][1]],
    hint: 'Try another friend!',
  }
}
