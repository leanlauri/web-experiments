let engine
export let muted = localStorage.getItem('buttie-muted') === 'yes'
export function toggleMute() {
  muted = !muted
  localStorage.setItem('buttie-muted', muted ? 'yes' : 'no')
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
  if (name === 'train' || name === 'whistle') {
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
  } else if (['taco', 'pancakes', 'berry', 'cupcake'].includes(name)) {
    for (let i = 0; i < 5; i++) note(400 + i * 85, 90, 0.091, 'triangle', i * 0.069, 0.17)
  } else if (name === 'wash' || name === 'flush') {
    for (let i = 0; i < 9; i++) note(200 + i * 39, 560 + i * 46, 0.23, 'sine', i * 0.093)
  } else if (name === 'sleep') {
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
