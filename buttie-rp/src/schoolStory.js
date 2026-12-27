// One timeline for captions, voices and the puppets, both on start and on a visit.
export const wakeAt = 5.2
export const creditAt = wakeAt + 3.95
export const schoolDuration = creditAt + 1.8
export const schoolLines = [
  {
    start: 0.31,
    end: wakeAt,
    speaker: 'Butty',
    text: "Where's my owner and when are they going to come?",
  },
  {
    start: wakeAt + 0.45,
    end: creditAt,
    speaker: 'Butty & Butko',
    text: "We're alive. We're free to do what we want.",
  },
]

export function schoolLine(t) {
  return schoolLines.find((line) => t >= line.start && t < line.end)
}

// Captions have a minimum reading time. Hold just before a scene change until
// the voice finishes. A slow frame or a sleeping tab must never skip a line.
export function advanceSchool(t, delta, talking) {
  const next = t + Math.min(Math.max(delta, 0), 0.2)
  const line = schoolLine(t)
  return line && talking ? Math.min(next, line.end - 0.32) : next
}
