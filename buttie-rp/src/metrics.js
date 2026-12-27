import { trails, outside, school } from './trails.js'
import { activities, subjects } from './schoolwork.js'
import { allStars, countries } from './travel.js'

// The browser and Worker share a vocabulary. Only the Worker creates dashboard
// events. None of these labels comes from a player, save, room code or URL.
export const modes = { local: 'Local Practise', quick: 'Quick Play', private: 'Private Server' }
export const levels = {
  village: 'Village',
  home: 'Home',
  friend: 'Friend’s house',
  playroom: 'Playroom',
  forest: 'Forest trail',
  school: 'Forest School',
  remote: 'Remote learning',
  ...Object.fromEntries(trails.map((t, i) => ['trail' + i, t === school ? 'Schoolyard' : t.name])),
  ...Object.fromEntries(countries.map((country) => [country, country])),
}
export const games = {
  free: 'Free roam',
  brush: 'Brush teeth',
  piano: 'Piano duet',
  read: 'Library',
  train: 'Train',
  blocks: 'Building blocks',
  tent: 'Tent',
  book: 'Story time',
  craft: 'Arts and crafts',
  catch: 'Catch',
  quiet: 'Quiet time',
  party: 'Dance together',
  disco: 'Family disco',
  picnic: 'Family snack',
  outing: 'Forest activities',
  holiday: 'Holiday star hunt',
  ...Object.fromEntries(subjects.map(({ name }) => [name, name])),
  ...Object.fromEntries(Object.entries(activities).map(([id, { name }]) => [id, name])),
}
export const actions = {
  stink: 'Stink',
  fart: 'Fart',
  poop: 'Poop',
  hat: 'Toggle hat',
  wash: 'Bubble bath',
  flush: 'Use toilet',
  explore: 'Play in the forest',
  visit: 'Visit a friend',
  playdate: 'Start a playdate',
  sleepover: 'Start a sleepover',
  camp: 'Host a sleepover',
  volunteer: 'Look after the twins',
  holiday: 'Go on holiday',
  made: 'Finish a craft',
}
export const sampleMs = 30_000
export const maxSamples = 20
export const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i

function locationFor(p, lesson) {
  if (lesson) return p.playroom ? 'remote' : 'school'
  if (p.classroom) return 'school'
  if (countries.includes(p.trip)) return p.trip
  if (p.playroom) return 'playroom'
  if (p.inside) return p.visit === undefined ? 'home' : 'friend'
  if (!outside(p)) return 'village'
  const index = trails.findIndex((t) => Math.hypot(p.x - t.x, p.z - t.z) < 6.65)
  return index < 0 ? 'forest' : 'trail' + index
}

export function playContext(s, p, lesson) {
  if (!s?.ready || s.reconnecting || !p || p.sling || p.classroom?.until || p.activity === 'sleep')
    return null
  const mode = s.local ? 'local' : s.code ? 'private' : 'quick'
  const level = locationFor(p, lesson)
  const mini =
    lesson ||
    p.classroom?.mode ||
    (countries.includes(p.trip) && p.stars !== allStars ? 'holiday' : p.outing ? 'outing' : p.activity)
  return { mode, level, mini: Object.hasOwn(games, mini) ? mini : 'free' }
}
