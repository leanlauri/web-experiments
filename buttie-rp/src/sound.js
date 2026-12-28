import { t, speechLanguage } from './language.js'
let engine
export let muted = localStorage.getItem('buttie-muted') === 'yes'
export function toggleMute() {
  muted = !muted
  localStorage.setItem('buttie-muted', muted ? 'yes' : 'no')
  if (muted) stopLine()
  play('tap')
}

export function play(name) {
  if (muted || !window.AudioContext) return
  engine ??= new AudioContext()
  if (engine.state === 'suspended') engine.resume()
  function note(hz, end, length, wave = 'sine', delay = 0, volume = 0.095) {
    const tone = engine.createOscillator(),
      gain = engine.createGain()
    const t = engine.currentTime + delay
    tone.type = wave
    tone.frequency.setValueAtTime(hz, t)
    tone.frequency.exponentialRampToValueAtTime(end, t + length)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.018)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    tone.connect(gain).connect(engine.destination)
    tone.start(t)
    tone.stop(t + length + 0.02)
  }
  if (name === 'quiet' || name === 'finish') return
  if (name === 'disco') name = 'party'
  if (name === 'picnic') name = 'berry'
  if (name === 'lightsOut') name = 'bedtime'
  if (/^note[0-3]$/.test(name)) {
    const hz = [523.25, 587.33, 659.25, 783.99][Number(name[4])]
    note(hz, hz, 0.6, 'sine', 0, 0.18)
    note(hz * 2, hz * 2, 0.28, 'sine', 0, 0.06)
  } else if (name === 'sling') {
    note(340, 88, 1.16, 'triangle')
    note(112, 1400, 0.61, 'sine', 1.24)
    note(1320, 155, 1.42, 'sine', 1.91, 0.065)
  } else if (name === 'ducks') {
    for (const delay of [0.1, 0.36, 1.26, 1.49]) note(514, 251, 0.17, 'sawtooth', delay, 0.034)
  } else if (['redCap', 'orangeCap', 'purpleCap', 'pinkCap', 'bounce'].includes(name)) {
    const index = ['redCap', 'orangeCap', 'purpleCap', 'pinkCap'].indexOf(name)
    for (let i = 0; i < (index < 0 ? 8 : 3); i++) {
      const hz = [523, 659, 784, 880][index < 0 ? i % 4 : index]
      note(hz * 0.84, hz, 0.32, 'sine', 0.79 + i * 0.8)
    }
  } else if (['water', 'splash', 'pads'].includes(name)) {
    for (let i = 0; i < 12; i++) note(210 + i * 33, 630 + i * 47, 0.13, 'sine', 0.12 * i, 0.055)
  } else if (name === 'swing' || name === 'bridge' || name === 'toadstool') {
    for (let i = 0; i < 4; i++) note(i % 2 ? 550 : 280, i % 2 ? 280 : 550, 0.38, 'sine', 0.48 * i, 0.061)
  } else if (name === 'bell' || name === 'ring') {
    for (const delay of [0, 0.19]) {
      note(784, 784, 0.7, 'sine', delay, 0.064)
      note(1568, 1568, 0.38, 'sine', delay, 0.021)
    }
  } else if (
    ['awaken', 'lights', 'leaves', 'petals', 'flowers', 'clover', 'garland', 'butterflies'].includes(name)
  ) {
    for (const [i, pitch] of [523, 659, 784, 1047, 1319, 1568].entries())
      note(pitch, pitch, 0.56, 'sine', 0.073 * i, 0.049)
  } else if (name === 'train' || name === 'whistle') {
    for (const delay of [0, 0.24]) {
      note(593, 704, 0.38, 'sine', delay)
      note(742, 880, 0.38, 'sine', delay, 0.055)
    }
  } else if (name === 'tumble') {
    for (let i = 0; i < 6; i++) note(450 - i * 39, 110, 0.14, 'triangle', 0.085 * i)
  } else if (name === 'stack') note(400, 787, 0.21, 'triangle')
  else if (['made', 'think', 'hang'].includes(name)) {
    for (const [i, pitch] of [523, 659, 784, 1047].entries()) note(pitch, pitch, 0.47, 'sine', 0.105 * i)
  } else if (name === 'opening' || name === 'ending') {
    const notes = name === 'opening' ? [392, 523, 659, 784, 1047] : [784, 659, 587, 523]
    notes.forEach((hz, i) => note(hz, hz, i === notes.length - 1 ? 0.64 : 0.3, 'sine', i * 0.15, 0.075))
  } else if (name === 'pass' || name === 'catch') {
    note(257, 665, 0.12)
    note(470, 750, 0.17, 'sine', 0.92)
  } else if (name === 'hello' || name === 'playroom') {
    for (const [i, pitch] of [392, 494, 587, 784].entries()) note(pitch, pitch, 0.22, 'sine', i * 0.095)
  } else if (['taco', 'pancakes', 'berry', 'cupcake', 'juice', 'apples', 'berries'].includes(name)) {
    for (let i = 0; i < 5; i++) note(400 + i * 85, 90, 0.091, 'triangle', i * 0.069, 0.17)
  } else if (name === 'piano') {
    for (const [i, n] of [0, 2, 4, 7, 9, 7, 4, 2, 0, 4, 7, 12].entries()) {
      const pitch = 261.63 * 2 ** (n / 12)
      note(pitch, pitch, 0.48, 'triangle', i * 0.295)
      if (!(i % 3)) note(pitch * 0.5, pitch * 0.5, 0.76, 'sine', i * 0.295, 0.06)
    }
  } else if (name === 'brush') {
    for (let i = 0; i < 13; i++) note(540, 1480, 0.096, 'sine', i * 0.27, 0.039)
  } else if (name === 'wash' || name === 'flush') {
    for (let i = 0; i < 9; i++) note(200 + i * 39, 560 + i * 46, 0.23, 'sine', i * 0.093)
  } else if (name === 'party') {
    for (const [i, hz] of [
      392, 494, 587, 784, 659, 587, 494, 523, 392, 494, 587, 659, 784, 659, 587, 392,
    ].entries())
      note(hz, hz, 0.23, 'triangle', i * 0.225, 0.068)
  } else if (name === 'sleep' || name === 'bedtime') {
    note(440, 290, 0.8)
    note(330, 226, 1, 'sine', 0.66)
  } else if (name === 'stink') {
    for (let i = 0; i < 5; i++) note(210 + i * 48, 735 + i * 75, 0.16, 'sine', i * 0.065)
  } else if (name === 'fart') {
    for (let i = 0; i < 8; i++) note(155 - i * 10, 66, 0.122, 'triangle', i * 0.047, 0.25)
    note(300, 660, 0.19, 'sine', 0.36)
  } else if (name === 'poop') {
    note(430, 75, 0.28, 'sine', 0, 0.19)
    note(372, 762, 0.21, 'sine', 0.19)
    note(790, 1150, 0.24, 'sine', 0.32)
  } else if (name === 'jump') note(240, 680, 0.25)
  else if (name === 'hat' || name === 'enter')
    [523, 659, 784].forEach((freq, i) => note(freq, freq, 0.25, 'sine', i * 0.077))
  else note(430, 620, 0.13)
}

// Use a matching voice on the device. An unavailable voice or a rejected
// request leaves the story on its normal caption schedule.
let speaking
export function speakLine({ speaker, text }) {
  if (muted || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === speechLanguage())
  if (!voices.length) return
  const speech = new SpeechSynthesisUtterance(t(text))
  const first = voices.find((v) => /Samantha|Karen|Ava/.test(v.name)) || voices[0]
  const second = voices.find((v) => /Daniel|Alex|Eddy/.test(v.name)) || voices[1] || first
  speech.voice = speaker === 'Butko' ? second : first
  speech.lang = speech.voice.lang
  speech.pitch = speaker === 'Butko' ? 1.23 : 1.41
  speech.rate = speaker === 'Butty' ? 0.98 : 1.12
  const current = (speaking = { speech, requested: performance.now() })
  const finished = () => {
    if (speaking === current) speaking = undefined
  }
  speech.onend = speech.onerror = finished
  try {
    window.speechSynthesis.speak(speech)
  } catch {
    finished()
  }
}

export function linePlaying() {
  if (!speaking) return false
  // Some devices silently block autoplay or omit the end event. Allow a
  // startup delay, then fall back to captions if the engine is idle.
  if (!window.speechSynthesis.speaking && performance.now() - speaking.requested > 5000) stopLine()
  return !!speaking
}

export function stopLine() {
  if (!speaking) return
  speaking = undefined
  window.speechSynthesis.cancel()
}
