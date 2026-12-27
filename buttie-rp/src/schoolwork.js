import { challenges } from './challenges.js'
import { clubs } from './clubs.js'
import { games } from './classGames.js'

// Each exercise has three choices and one hint. A pupil can correct a mistake
// on the same sheet without losing any of the questions already solved.
export const subjects = [
  {
    name: 'Maths',
    icon: 'blocks',
    work: [
      [
        'How many apples altogether?',
        'apple apple apple',
        ['2', '3', '4'],
        '3',
        'Count the red apples one at a time.',
      ],
      [
        'Two ducks meet two more. How many now?',
        'duck duck + duck duck',
        ['4', '3', '5'],
        '4',
        'Start at two, then count two more.',
      ],
      [
        'Five stars. Two fly away. How many stay?',
        'star star star star star',
        ['7', '2', '3'],
        '3',
        'Count back two steps from five.',
      ],
    ],
  },
  {
    name: 'Reading',
    icon: 'book',
    work: [
      ['Which letter starts “Butko”?', 'plush', ['P', 'B', 'K'], 'B', 'Look at the first letter in Butko.'],
      ['Which word rhymes with “hat”?', 'bat', ['Bat', 'Sun', 'Tree'], 'Bat', 'Listen for the “at” sound.'],
      [
        'What belongs in the gap?',
        'school',
        ['book', 'duck', 'bell'],
        'bell',
        'At school we ring a b-e-l-l.',
        'Ring the school ___!',
      ],
    ],
  },
  {
    name: 'Nature',
    icon: 'trees',
    work: [
      [
        'What floats on Lily Pond?',
        'pond',
        ['A rock', 'A lily pad', 'A shoe'],
        'A lily pad',
        'Look for the flat green leaf on the pond.',
      ],
      [
        'Who visits flowers for nectar?',
        'blossom',
        ['A duck', 'A bear', 'A butterfly'],
        'A butterfly',
        'It flutters from flower to flower on colourful wings.',
      ],
      [
        'What helps a seed grow?',
        'trees',
        ['Water', 'Juice', 'Paint'],
        'Water',
        'What falls from rain clouds?',
      ],
    ],
  },
]
export const schoolKey = 'buttie-school-v1'
export function readWork(saved) {
  let rows
  try {
    rows = JSON.parse(saved)
  } catch {
    rows = []
  }
  return subjects.map(({ work }, i) => {
    const score = rows?.[i]
    return Number.isInteger(score) && score >= 0 && score <= work.length ? score : 0
  })
}
export const earned = (scores, index) => scores[index] === subjects[index].work.length
export const tunes = [
  [0, 1, 2],
  [3, 2, 1, 0],
  [0, 2, 1, 3, 2],
  [0, 0, 2, 2, 3, 3, 2],
]
export const activities = {
  art: { name: 'Art', icon: 'palette', goal: 'Use 3 colours' },
  music: { name: 'Music', icon: 'music', goal: 'Play 4 tunes' },
  pairs: { name: 'Twin Pairs', icon: 'plush', goal: 'Match 4 pairs' },
  cakes: { name: 'Cupcake Club', icon: 'cupcake', goal: 'Serve 3 cakes' },
  ...games,
  ...clubs,
  ...challenges,
}

// Keep the original three scores intact, even when two tabs are playing.
export function saveGrade(id) {
  localStorage.setItem(schoolKey + '-' + id, 'A+')
}
export function reportCard(scores, storage) {
  const grades = subjects.filter((_, i) => earned(scores, i)).map((s) => s.name)
  for (const [id, activity] of Object.entries(activities)) {
    if (storage?.getItem(schoolKey + '-' + id) === 'A+') grades.push(activity.name)
  }
  return grades
}
export const graduated = (scores, storage) => reportCard(scores, storage).length >= 3
export function answer(scores, index, choice) {
  const task = subjects[index]?.work[scores[index]]
  if (!task || task[3] !== choice) return false
  scores[index]++
  return true
}
