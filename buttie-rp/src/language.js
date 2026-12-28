import { messages } from './translations.js'

export const languages = { en: 'English', fi: 'Suomi', el: 'Ελληνικά', pig: 'Pig Latin' }
export const languageKey = 'buttie-language'
export let language = 'en'
export const speechLanguage = () => (language === 'pig' ? 'en' : language)

const names = new Set(
  'Buttie Butty Butko Butmin Butsley Zip William Ferrandina Snorlax Bear Bao Bun Angry Rainbow Olivia Auronen Mrs Key Do Re Mi Sol'.split(
    ' ',
  ),
)
export function pigLatin(text) {
  return text.replace(/[A-Za-z]+(?:[’'][A-Za-z]+)*/g, (word) => {
    if (names.has(word) || /^[A-Z0-9]+$/.test(word)) return word
    const lower = word.toLowerCase()
    const start = lower.match(/^(?:qu|[^aeiouy]|^y)*/)[0]
    if (start.length === lower.length) return word
    const result = lower.slice(start.length) + (start || 'w') + 'ay'
    return word[0] === lower[0] ? result : result[0].toUpperCase() + result.slice(1)
  })
}

// English is also the source of the templates. {0} keeps a player name, code
// or score verbatim. {+0} translates a nested label such as an activity.
const slot = /\{\+?(\d+)\}/g
const patterns = []
const plain = new Map()
for (const row of messages) {
  const [key] = row
  if (!key.includes('{')) {
    plain.set(key, row)
    continue
  }
  const fragments = key.split(/\{\+?\d+\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  patterns.push([new RegExp('^' + fragments.join('(.+?)') + '$'), row])
}

// Prefer specific phrases over broad ones such as "You {0}".
const fixedLength = (row) => row[0].replace(slot, '').length
patterns.sort((a, b) => fixedLength(b[1]) - fixedLength(a[1]))
export function translate(text, lang) {
  if (!text || lang === 'en' || !/[a-zA-Z]/.test(text)) return text
  const render = ([source, fi, el, pig]) =>
    lang === 'fi' ? fi : lang === 'el' ? el : (pig ?? pigLatin(source))
  if (plain.has(text)) return render(plain.get(text))
  if (text.includes('\n'))
    return text
      .split('\n')
      .map((s) => translate(s, lang))
      .join('\n')
  if (text.includes(' · '))
    return text
      .split(' · ')
      .map((s) => translate(s, lang))
      .join(' · ')
  for (const [pattern, row] of patterns) {
    const match = pattern.exec(text)
    if (match)
      return render(row).replace(slot, (_, index) => {
        const value = match[Number(index) + 1]
        return row[0].includes('{+' + index + '}') ? translate(value, lang) : value
      })
  }
  return lang === 'pig' ? pigLatin(text) : text
}

// Most HUD strings repeat on each frame. Keep a small per-language cache.
const cache = new Map()
export function t(text) {
  if (language === 'en' || !text) return text
  if (cache.has(text)) return cache.get(text)
  if (cache.size > 512) cache.clear()
  const translated = translate(text, language)
  cache.set(text, translated)
  return translated
}

export function setLanguage(code) {
  language = Object.hasOwn(languages, code) ? code : 'en'
  cache.clear()
  document.documentElement.lang = language === 'pig' ? 'en-x-piglatin' : language
  document.documentElement.dataset.locale = language
  localStorage.setItem(languageKey, language)
  window.dispatchEvent(new Event('buttie-language'))
}

// Capture only the text of the original page or of a freshly built dialog.
// Never translate input values, dataset keys, player labels or stored grades.
export function labelsFor(root) {
  const entries = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement.closest('svg,kbd,[translate=no]')) continue
    const source = node.data.trim()
    if (source) entries.push([node, '', source, node.data])
  }
  for (const node of root.querySelectorAll('[aria-label],[placeholder],[title]')) {
    if (node.closest('[translate=no]')) continue
    for (const attr of ['aria-label', 'placeholder', 'title']) {
      const source = node.getAttribute(attr)
      if (source) entries.push([node, attr, source])
    }
  }
  return () => {
    for (const [node, attr, source, original] of entries) {
      if (attr) node.setAttribute(attr, t(source))
      else node.data = original.replace(source, () => t(source))
    }
  }
}
