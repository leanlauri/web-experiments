// Fixed choices keep the local game and Cloudflare rooms on the same rules.
export const projects = [
  { title: 'Paper butterfly', icon: 'butterfly', steps: ['Fold the wings', 'Add spots'] },
  { title: 'Star wand', icon: 'star', steps: ['Glue on a star', 'Tie ribbons'] },
  { title: 'Heart card', icon: 'heart', steps: ['Stick on a heart', 'Add sparkles'] },
]
export const stories = [
  ['Little Seed', 'blossom', 'We tucked a seed into a sock.', 'By morning it had grown a slipper!'],
  ['Two Moons', 'moon', 'We found a moon in the pond.', 'We waved. Both moons waved back.'],
  ['Tea for Two', 'mushroom', 'A mushroom invited us for tea.', 'We sat on its two little cousins.'],
  ['The Big Jump', 'ball', 'Our ball bounced over a cloud.', 'The cloud bounced it right back!'],
  ['Tiny Wings', 'butterfly', 'A butterfly landed on my nose.', 'Butko grew a butterfly moustache too!'],
  ['Picnic', 'berry', 'We picked a berry bigger than a house.', 'We ate jam all winter long.'],
  ['Star Catchers', 'star', 'We caught a shooting star in a jar.', 'It wished for a hug. We gave it two!'],
  ['Twin Hearts', 'heart', 'I made a card for Butko.', 'We opened two identical cards!'],
]
export const boxes = ['Yellow box', 'Pink box']
export const playActions = {
  think: 0.4,
  craft: 0.2,
  train: 0.2,
  blocks: 0.2,
  tent: 0.2,
  book: 0.2,
  box: 0.2,
  tidy: 0.2,
  next: 0.18,
}

export const stations = [
  { action: 'blocks', label: 'Play with blocks', x: -5.05, z: 2.56, w: 2.43, d: 0.79 },
  { action: 'tent', label: 'Go in the tent', x: -4.6, z: -2.5, w: 3.45, d: 2.9 },
  { action: 'cupboard', label: 'Open cupboard', x: 4.7, z: -3.86, w: 3.5, d: 1.55 },
  { action: 'train', label: 'Ride the train', x: 4.65, z: 2.26, w: 3.08, d: 2.31 },
]

export function playPrompt(p) {
  const toys = p.toys
  switch (p.activity) {
    case 'tent':
      return 'Leave tent'
    case 'train':
      return ['Start train', 'Go faster', 'Stop train'][toys.speed]
    case 'blocks':
      return toys.stack === 6 ? 'Knock it down!' : 'Stack block ' + (toys.stack + 1) + ' / 6'
    case 'book':
      return toys.page ? 'Put book back' : 'Turn the page'
    case 'box':
      return 'Make a ' + projects[toys.box].title.toLowerCase()
    case 'craft':
      return projects[p.idea].steps[toys.step] || 'Hang it up'
  }
}

export function trainAngle(toys, time) {
  return (toys?.angle ?? 0) + (time - (toys?.start ?? 0)) * (toys?.speed ?? 1) * 0.98
}

// The twins stand on clear floor when a seated / miniature pose ends.
const positions = {
  train: [2.28, 2.25],
  blocks: [-3.02, 2.54],
  tent: [-4.6, -0.24],
  book: [-1.21, -0.23],
  box: [-1.21, -0.23],
  craft: [-1.21, -0.23],
  tidy: [0, 2.4],
}
export function playWith(p, action, choice, time) {
  if (action === 'think') {
    if (p.activity) return
    p.idea = ((p.idea ?? -1) + 1) % projects.length
    p.thinking = time + 7
    p.twin.happy = 1.2
    return action
  }
  if (!p.playroom && action !== 'craft') return
  if (action === 'next') {
    if (!playPrompt(p)) return
    const toys = p.toys
    switch (p.activity) {
      case 'train':
        toys.angle = trainAngle(toys, time) % (2 * Math.PI)
        toys.start = time
        toys.speed = (toys.speed + 1) % 3
        return toys.speed ? 'whistle' : 'stop'
      case 'blocks':
        toys.stack = (toys.stack + 1) % 7
        toys.stackedAt = time
        return toys.stack ? 'stack' : 'tumble'
      case 'book':
        if (!toys.page) {
          toys.page = 1
          toys.turnedAt = time
          return 'page'
        }
        delete toys.book
        p.activity = ''
        return 'shelve'
      case 'box':
        return playWith(p, 'craft', toys.box, time)
      case 'craft':
        if (toys.step < 2) {
          toys.step++
          return toys.step === 2 ? 'made' : 'decorate'
        }
        toys.gallery |= 1 << p.idea
        toys.hungUntil = time + 3.2
        delete p.thinking
        delete toys.box
        p.activity = ''
        return 'hang'
      case 'tent':
        p.activity = ''
        return 'leaveTent'
    }
  }
  if (!Object.hasOwn(positions, action)) return
  if (action === 'book' && !stories[choice]) return
  if (action === 'box' && !boxes[choice]) return
  if (action === 'craft' && !projects[choice]) return
  const [x, z] = positions[action]
  Object.assign(p, {
    inside: true,
    playroom: true,
    x,
    z,
    angle: 0,
    speed: 0,
    y: 0,
    vy: 0,
    dx: 0,
    dz: 0,
    activity: action,
    finish: 0,
  })
  const toys = (p.toys ??= {})
  delete p.thinking
  delete p.until.next
  delete toys.hungUntil
  if (action === 'train') {
    toys.angle = trainAngle(toys, time)
    toys.start = time
    toys.speed = 1
  } else if (action === 'blocks') {
    toys.stack ??= 0
  } else if (action === 'tidy') {
    p.activity = ''
    p.toys = { gallery: toys.gallery }
  } else if (action === 'book') {
    delete toys.box
    toys.book = choice
    toys.page = 0
  } else if (action === 'box' || action === 'craft') {
    delete toys.book
    toys.box = choice % 2
    p.idea = choice
    p.thinking = time + 3
    toys.step = 0
  }
  return action
}
