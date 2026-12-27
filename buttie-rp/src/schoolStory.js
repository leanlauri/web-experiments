// One timeline for captions, voices and the puppets, both on start and on a visit.
export const wakeAt = 6.1
export const creditAt = 10.05
export const schoolDuration = 11.85
export const schoolLines = [
  { start: 0.31, end: 2.22, speaker: 'Butty', text: "Where's my owner?" },
  {
    start: 2.22,
    end: wakeAt,
    speaker: 'Butko',
    text: 'When are they, and when are they gonna come and play?',
  },
  {
    start: 6.55,
    end: creditAt,
    speaker: 'Butty & Butko',
    text: "We're alive. We're free to do what we want.",
  },
]

export function schoolLine(t) {
  return schoolLines.find((line) => t >= line.start && t < line.end)
}
