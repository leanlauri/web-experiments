// Coordinates are in world units. The knight's position is the centre of his feet.
// Walls are solid, while timber walkways let the knight jump or climb through.
export const castles = [
  {
    name: 'Briar Keep',
    goal: 10,
    end: 41,
    gate: [39, 6.5],
    walls: [
      [11.7, 15.5, 1.9],
      [16.9, 21, 4.1],
      [23, 28, 2],
      [30, 34, 4.4],
      [36, 41, 6.5],
    ],
    bridges: [
      [21, 23, 2],
      [28, 30, 2],
    ],
    ropes: [
      [16.38, 0, 4.25],
      [29.5, 2, 4.55],
      [35.5, 0, 6.65],
    ],
    coins: [
      [6.5, 0.85],
      [7.6, 1.17],
      [8.7, 0.85],
      [12.4, 2.75],
      [13.45, 2.75],
      [20.4, 5],
      [21.5, 4.65],
      [22.45, 4.05],
      [25, 4.9],
      [28.85, 3],
      [31, 5.3],
      [32, 5.3],
      [35, 6.65],
    ],
    apples: [[14.8, 2.65]],
    chests: [
      [18.8, 4.1],
      [22, 0],
    ],
    guards: [
      [9.55, 10.8, 0],
      [31.1, 33.25, 4.4],
    ],
    trap: [25, 2],
  },
  {
    name: 'Emberwatch',
    goal: 20,
    end: 48,
    gate: [46, 9.6],
    walls: [
      [10, 13, 2.2],
      [15.5, 20, 6.4],
      [24, 27, 4.5],
      [30, 33, 2.2],
      [35, 38, 5.5],
      [43, 48, 9.6],
    ],
    bridges: [
      [12.8, 15.6, 4.3],
      [20.5, 23, 8.5],
      [26.9, 30, 2.2],
      [38, 41.3, 7.6],
    ],
    ropes: [
      [14.8, 0, 6.55],
      [23.45, 0, 4.65],
      [34.5, 0, 5.65],
      [42.5, 0, 9.75],
    ],
    coins: [
      [6.8, 0.9],
      [8.4, 1.75],
      [11, 3],
      [13.5, 5.15],
      [16.65, 7.25],
      [18, 7.25],
      [21, 9.35],
      [22, 9.35],
      [23, 1],
      [24.7, 5.35],
      [26, 5.35],
      [31, 3.1],
      [36.5, 6.35],
      [39, 8.5],
      [40, 8.5],
      [43.7, 10.45],
    ],
    apples: [
      [11.95, 2.95],
      [32.4, 2.95],
    ],
    chests: [
      [21.5, 0],
      [22.5, 8.5],
      [40, 0],
    ],
    guards: [
      [7.45, 9, 0],
      [16.5, 19.2, 6.4],
      [24.7, 26.3, 4.5],
      [28, 30.75, 2.2],
      [38.9, 40.55, 7.6],
    ],
  },
  {
    name: 'Crownspire',
    goal: 30,
    end: 55,
    gate: [52.7, 14.5],
    walls: [
      [11, 14, 4.3],
      [17, 21, 6.4],
      [22, 25, 8.6],
      [30, 35, 4.3],
      [37, 39.5, 8.5],
      [44, 47, 10.5],
      [50, 55, 14.5],
    ],
    bridges: [
      [7, 10, 2.1],
      [14, 16.5, 2.1],
      [25, 28, 10.8],
      [26, 29, 6.5],
      [35, 37, 6.4],
      [39.5, 42, 8.5],
      [41, 44, 4.3],
      [47, 49.5, 12.5],
    ],
    ropes: [
      [10.5, 0, 4.45],
      [16.5, 0, 6.55],
      [21.5, 0, 8.75],
      [29.5, 0, 6.65],
      [36.5, 0, 8.65],
      [43.5, 0, 10.65],
      [49.5, 0, 14.65],
    ],
    coins: [
      [6, 0.9],
      [7.5, 3],
      [9, 3],
      [12.5, 5.2],
      [15, 3],
      [18, 7.3],
      [19, 7.3],
      [23, 9.5],
      [24, 9.5],
      [26, 11.7],
      [27, 11.7],
      [28, 7.4],
      [30.8, 5.2],
      [32.2, 5.2],
      [35.9, 7.3],
      [38.1, 9.4],
      [41, 9.4],
      [42, 5.2],
      [46.2, 11.4],
      [48.2, 13.4],
      [51, 15.4],
    ],
    apples: [
      [13.4, 5.05],
      [34, 5.05],
    ],
    chests: [
      [15.3, 0],
      [27.2, 0],
      [27.5, 10.8],
      [42, 0],
    ],
    guards: [
      [7.7, 9.2, 2.1],
      [11.7, 13.3, 4.3],
      [18, 20, 6.4],
      [22.7, 24.3, 8.6],
      [26.8, 28.3, 6.5],
      [30.8, 34, 4.3],
      [38, 41, 8.5],
      [44.7, 46.3, 10.5],
    ],
  },
]

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const step = 1 / 120
const radius = 0.32
const spawn = 5.05
const near = (p, [x, y], dx, dy) => Math.abs(p.x - x) <= dx && Math.abs(p.y - y) <= dy

export class Game {
  constructor(emit = () => {}) {
    this.emit = emit
    this.restart()
  }
  restart() {
    this.gold = 0
    this.gun = false
    this.load(0)
  }
  load(index) {
    this.index = index
    this.level = castles[index]
    const l = this.level
    this.mode = 'play'
    this.flight = 0
    this.upHeld = false
    this.p = {
      x: spawn,
      y: 0,
      vx: 0,
      vy: 0,
      dir: 1,
      ground: true,
      hp: 3,
      power: 0,
      hurt: 0,
      attack: 0,
      grace: 0,
      buffer: 0,
      grip: null,
      detach: 0,
    }
    this.surfaces = [[0, l.end, 0], ...l.walls, ...l.bridges]
    this.items = ['coins', 'apples', 'chests'].flatMap((type) =>
      l[type].map(([x, y]) => ({ type, x, y, taken: false })),
    )
    this.enemies = l.guards.map(([left, right, y]) => ({
      left,
      right,
      y,
      x: (left + right) / 2,
      dir: -1,
      dead: false,
    }))
    this.shots = []
    this.emit('level')
  }
  bridge() {
    const p = this.p
    return this.level.bridges.find(([a, b, y]) => p.y === y && p.x >= a && p.x <= b && p.ground)
  }
  floor(x, y) {
    let h = 0
    for (const [a, b, top] of this.surfaces)
      if (x >= a - radius && x <= b + radius && top <= y + 0.001) h = Math.max(top, h)
    return h
  }
  grip() {
    const p = this.p
    for (const [x, y, top] of this.level.ropes)
      if (p.y >= y - 0.1 && p.y < top && Math.abs(p.x - x) < 0.57) return { x, y, top, side: 0 }
    for (const [a, b, top] of this.level.walls) {
      if (p.y >= top) continue
      if (Math.abs(p.x - a + radius) < 0.2) return { x: a - radius, top, y: 0, side: 1 }
      if (Math.abs(p.x - b - radius) < 0.2) return { x: b + radius, top, y: 0, side: -1 }
    }
    return null
  }
  prompt() {
    const p = this.p,
      l = this.level
    if (this.mode !== 'play') return
    if (near(p, [2, 0], 1.6, 0.6)) return { label: 'Workshop', action: 'house' }
    if (near(p, l.gate, 1.15, 0.65))
      return {
        action: 'gate',
        label:
          this.gold < l.goal
            ? 'Need ' + (l.goal - this.gold) + ' more gold'
            : this.index === 2
              ? 'Take the crown'
              : 'Next castle',
      }
    const chest = this.items.find((i) => !i.taken && i.type === 'chests' && near(p, [i.x, i.y], 0.96, 0.55))
    if (chest) return { label: 'Open chest', action: 'chest', chest }
    if (this.bridge()) return { label: 'Drop through', action: 'drop' }
    if (!p.grip && this.grip()) return { label: 'Climb', action: 'climb' }
  }
  use(prompt = this.prompt()) {
    if (!prompt) return
    switch (prompt.action) {
      case 'house':
        this.mode = 'craft'
        this.emit('open')
        break
      case 'gate':
        if (this.gold < this.level.goal) return this.emit('locked')
        if (this.index === 2) {
          this.mode = 'win'
          this.emit('win')
        } else {
          this.load(this.index + 1)
          this.emit('next')
        }
        break
      case 'chest':
        prompt.chest.taken = true
        this.gold += 4
        this.emit('chest', prompt.chest)
        break
      case 'drop':
        this.p.y -= 0.03
        break
      case 'climb':
        this.p.grip = this.grip()
    }
  }
  craft() {
    if (this.mode !== 'craft') return
    if (!this.gun) {
      this.gun = true
      this.emit('craft')
    } else {
      this.p.hp = 3
      this.emit('heal')
    }
    this.mode = 'play'
  }
  move(input, dt) {
    const p = this.p,
      l = this.level
    const dx = (input.right || 0) - (input.left || 0)
    const dy = (input.up || 0) - (input.down || 0)
    for (const k of ['power', 'hurt', 'attack', 'grace', 'buffer', 'detach']) p[k] = Math.max(0, p[k] - dt)
    if (input.jump) p.buffer = 0.14
    if (p.ground) p.grace = 0.1
    if (dy < 0 && this.bridge()) {
      p.y -= 0.03
      p.ground = false
      p.detach = 0.15
    }
    if (dy && !p.grip && !p.detach) {
      const grip = this.grip()
      if (grip && !(dx && Math.sign(dx) === -grip.side)) p.grip = grip
    }
    if (p.buffer && (p.grace || p.grip)) {
      p.vy = p.power ? 14 : 11.7
      p.buffer = p.grace = 0
      p.detach = 0.23
      p.grip = null
      p.ground = false
      this.emit('jump', p)
    }
    if (p.grip) {
      const g = p.grip
      if (dx && !dy && Math.sign(dx) !== g.side) {
        p.grip = null
        p.detach = 0.12
      } else {
        p.dir = g.side || p.dir
        p.vx = p.vy = 0
        p.ground = false
        p.x = g.x
        p.y = clamp(p.y + dy * dt * 4.9, g.y, g.top)
        if (p.y >= g.top || (dy < 0 && p.y <= g.y)) {
          if (p.y >= g.top) p.x += (g.side || 1) * 0.64
          p.grip = null
          p.detach = 0.18
        }
        return
      }
    }
    if (dx) p.dir = Math.sign(dx)
    const speed = p.power ? 7.6 : 6
    p.vx += clamp(dx * speed - p.vx, -dt * 51, dt * 51)
    p.x = clamp(p.x + p.vx * dt, 0.45, l.end - 0.45)
    for (const [a, b, y] of l.walls) {
      if (p.y >= y || p.x <= a - radius || p.x >= b + radius) continue
      p.x = p.x < (a + b) / 2 ? a - radius : b + radius
      p.vx = 0
    }
    const floor = this.floor(p.x, p.y)
    p.vy = Math.max(p.vy - 25 * dt, -19)
    p.y += p.vy * dt
    p.ground = p.y <= floor
    if (p.ground) {
      p.y = floor
      p.vy = 0
    }
  }
  fight(input, dt) {
    const p = this.p
    if (input.attack && !p.attack && !p.grip) {
      p.attack = 0.36
      if (this.gun) this.shots.push({ x: p.x + p.dir * 0.68, y: p.y + 0.67, vx: 14 * p.dir, life: 0.72 })
      this.emit(this.gun ? 'shoot' : 'swing', p)
    }
    for (const s of this.shots) {
      s.x += dt * s.vx
      s.life -= dt
      if (this.level.walls.some(([a, b, y]) => s.x > a && s.x < b && s.y < y)) s.life = 0
    }
    for (const e of this.enemies) {
      if (e.dead) continue
      e.x += dt * e.dir * (1.02 + this.index * 0.33)
      if (e.x > e.right || e.x < e.left) e.dir *= -1
      const shot = this.shots.find((s) => s.life > 0 && near(s, [e.x, e.y + 0.59], 0.7, 0.58))
      const stomp = p.vy < 0 && near(p, [e.x, e.y + 1], 0.75, 0.28)
      const slash =
        !this.gun && p.attack > 0.14 && (e.x - p.x) * p.dir > -0.42 && near(p, [e.x, e.y], 1.66, 1)
      if (stomp || shot || slash) {
        if (shot) shot.life = 0
        if (stomp) {
          p.vy = 8
          p.ground = false
        }
        e.dead = true
        this.gold++
        this.emit('defeat', e)
      } else if (!p.hurt && near(p, [e.x, e.y - 0.12], 0.74, 0.87)) {
        p.hp--
        p.hurt = 1.65
        p.grip = null
        p.vx = p.x < e.x ? -10 : 10
        p.vy = 5
        this.emit('hurt', p)
        if (!p.hp) {
          this.mode = 'lost'
          break
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0)
  }
  tick(input = {}, dt = step) {
    if (this.mode === 'flight') {
      this.flight = Math.min(1, this.flight + dt / 1.85)
      const t = this.flight
      const [x, y] = this.level.trap
      this.p.x = x + 11 * t
      this.p.y = y + Math.sin(Math.PI * t) * 8.5 - 11 * t * t
      if (t === 1) {
        this.mode = 'splat'
        this.emit('splat', this.p)
      }
      return
    }
    if (this.mode !== 'play') return
    this.move(input, dt)
    for (const i of this.items) {
      if (i.taken || i.type === 'chests' || !near(i, [this.p.x, this.p.y + 0.75], 0.61, 0.85)) continue
      i.taken = true
      if (i.type === 'apples') {
        this.p.hp = 3
        this.p.power = 12
      } else this.gold++
      this.emit(i.type, i)
    }
    if (this.level.trap && near(this.p, this.level.trap, 0.49, 0.8)) {
      this.mode = 'flight'
      this.emit('launch')
      return
    }
    this.fight(input, dt)
    // Diagonals keep climbing while travelling. Roll straight up to interact
    // once, with a little slack before an analog stick rearms.
    const vertical = !input.left && !input.right
    const up = vertical ? input.up || input.upPressed || 0 : 0
    const pushedUp = !this.upHeld && up >= 0.35
    this.upHeld = up >= (this.upHeld ? 0.15 : 0.35)
    if (input.use) this.use()
    else if (pushedUp) {
      const prompt = this.prompt()
      if (['chest', 'house', 'gate'].includes(prompt?.action)) this.use(prompt)
    }
  }
}
