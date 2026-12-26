export const hats = ['Bat’s Gut', 'Crown', 'Party hat']
export const accessories = ['None', 'Glasses', 'Bow tie', 'Daisy']

export function nickname(text) {
  if (typeof text !== 'string') return ''
  const clean = text
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N} ’'-]/gu, '')
    .replace(/ +/g, ' ')
    .trim()
  return Array.from(clean).slice(0, 16).join('').trim()
}
export const defaultName = (id) => 'Butty ' + id
export function homeLabel(p) {
  const name = p.displayName || defaultName(p.id)
  return name === defaultName(p.id) ? name : name + ' · ' + p.id
}
