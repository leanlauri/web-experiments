import { classmates, danceBeat, danceDistance, games, headStart, pads, raceSide } from './classGames.js'
import { saveGrade } from './schoolwork.js'
import { play } from './sound.js'

const melody = [0, 1, 2, 1, 3, 2, 1, 0]

export function classMessage(frame, pupil, cues, tip, panel) {
  const { mode, score, won } = pupil.classroom
  const room = frame.games?.[mode]
  if (!room) return 'Gathering the class…'
  const { name, help } = games[mode]
  if (!cues.started) {
    cues.started = true
    tip(help, 3200)
  }
  if (won && !cues.won) {
    cues.won = true
    saveGrade(mode)
    play('awaken')
    tip(name + ' A+! Well done!', 2800)
  } else if (score && cues.score !== score) play('made')
  cues.score = score
  const progress = won ? 'A+!' : Math.min(score, 3) + '/3'
  if (mode === 'race') {
    const c = pupil.classroom
    const elapsed = c.finish ?? frame.time - (c.started ?? frame.time)
    const direction = raceSide(score) > 0 ? 'Run right →' : '← Run left'
    return (won ? 'Finished!' : direction) + ' · ' + elapsed.toFixed(1) + 's\nRibbon race · ' + progress
  }
  if (mode === 'bubbles') {
    return 'Bubble pop · You ' + progress + '\nClass · ' + room.total + ' popped'
  }
  if (mode === 'mail') {
    panel.dataset.cue = 'run'
    return 'Find ' + classmates[pupil.classroom.recipient] + ' ♥\nClass post · ' + progress
  }
  if (mode === 'rush') {
    const pad = pads[room.target]
    if (room.round !== cues.round) play('note' + room.target)
    cues.round = room.round
    const arrived = pupil.classroom.round === room.round
    panel.dataset.cue = arrived ? 'run' : 'rush'
    const left = Math.max(1, Math.ceil(room.next - frame.time))
    return (arrived ? 'Made it!' : pad.name) + ' · ' + left + 's\nRainbow Rush · ' + progress
  }
  if (mode === 'hunt') {
    return 'Star hunt · You ' + progress + '\nClass ' + Math.min(room.total, 12) + '/12 stars'
  }
  if (mode === 'dance') {
    const { beat, freeze, seconds } = danceBeat(room, frame.time)
    if (beat !== cues.beat && !freeze) play('note' + melody[beat])
    cues.beat = beat
    panel.dataset.cue = freeze ? 'freeze' : 'dance'
    const c = pupil.classroom
    let cue = freeze ? 'Freeze!' : 'Dance!'
    if (c.moved) cue = 'Oops! Try again'
    else if (c.judged) cue = c.groove >= danceDistance ? 'Great stop!' : 'Move more next time'
    else cue += ' · ' + seconds
    return cue + '\nGood stops · ' + progress
  }
  function who(id) {
    if (id < 0) return classmates[-1 - id]
    return frame.players.find((p) => p.id === id)?.displayName ?? 'A friend'
  }
  const it = room.it === pupil.id
  panel.dataset.cue = it ? 'it' : 'run'
  if (cues.it !== room.it && it && room.from) play('catch')
  cues.it = room.it
  let cue = it ? 'You’re It! Tag someone!' : 'Run! ' + who(room.it) + ' is It!'
  if (room.from && frame.time - room.since < headStart) {
    if (it) cue = who(room.from) + ' tagged you!'
    else if (room.from === pupil.id) cue = 'You tagged ' + who(room.it) + '!'
  }
  return cue + '\nClass tag · ' + progress
}
