// Short synthesized cues. Create the audio context only on a user gesture.
const cues = {
  coins: [988, 1480],
  jump: [295, 510],
  swing: [242, 92],
  shoot: [116, 55],
  defeat: [410, 315, 833],
  hurt: [196, 131, 82],
  chest: [523, 659, 784, 1047],
  apples: [659, 988, 1318, 1568],
  launch: [165, 247, 370, 554, 831, 1244],
  splat: [123, 91, 67, 48],
  open: [392, 523],
  locked: [247, 196],
  craft: [440, 660, 880, 1320],
  heal: [659, 988],
  next: [523, 784, 988, 1047],
  win: [523, 659, 784, 1047, 784, 1047, 1318, 1568],
  play: [523, 784],
}
let ctx
export let muted = false
export function unlock() {
  if (!window.AudioContext) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
}
export function toggle() {
  muted = !muted
  if (!muted) play('play')
}
export function play(name) {
  if (!ctx || muted || !cues[name]) return
  const gap = name === 'win' ? 0.146 : 0.069
  cues[name].forEach((freq, i) => {
    const start = ctx.currentTime + gap * i
    const osc = ctx.createOscillator(),
      amp = ctx.createGain()
    osc.type = freq < 300 ? 'triangle' : 'sine'
    osc.frequency.value = freq
    amp.gain.setValueAtTime(0.0001, start)
    amp.gain.exponentialRampToValueAtTime(0.092, start + 0.008)
    amp.gain.exponentialRampToValueAtTime(0.0001, start + gap * 3)
    osc.connect(amp).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + gap * 3)
  })
}
