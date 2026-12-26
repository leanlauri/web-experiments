const shapes = {
  plush:
    '<path fill="#ff91c9" d="M1 22C1 12 6 3 16 3s15 9 15 19c0 6-10 9-15 5-5 4-15 1-15-5Z"/><path fill="#ba87ee" stroke="none" d="M5 23C5 13 10 7 16 7s11 6 11 16c0 4-8 5-11 2-3 3-11 2-11-2Z"/><path fill="#80dfff" stroke="none" d="M9 24c0-7 2-13 7-13s7 6 7 13c-2 2-4 2-7 0-3 2-5 2-7 0Z"/><path d="M12 17v1m8-1v1m-5.5 1q1.5 2 3 0" fill="none" stroke-width="1.8"/>',
  stink:
    '<path fill="none" d="M8 26C1 18 15 16 8 8m8 15c-7-8 7-10 0-19m8 22c-7-8 7-10 0-18" stroke-width="3"/><circle cx="4" cy="8" r="2" fill="#ffffbf" stroke-width="1.4"/><circle cx="27" cy="5" r="2.6" fill="#faffde" stroke-width="1.4"/>',
  house:
    '<path fill="#fff5ce" d="M5 14h22v15H5Z"/><path fill="#ff7a91" d="M2 14 16 2l14 12-3 3-11-9-11 9Z"/><path fill="#c47f49" d="M12 29v-7a4 4 0 0 1 8 0v7Z"/>',
  play: '<path d="M7 6Q7 1 12 4L29 14Q32 16 28 19L11 29Q7 31 7 26Z"/>',
  lock: '<path d="M8 13V9a8 8 0 0 1 16 0v5h-5V9a3 3 0 0 0-6 0v4Z"/><rect x="4" y="12" width="24" height="18" rx="5"/><path fill="#46233f" stroke="none" d="M14.4 22a3.1 3.1 0 1 1 3.2 0l.6 3.5h-4.4Z"/>',
  pad: '<path d="M16 7C8 4 5 6 3 13-2 30 4 30 10 23Q11 22 13 22h6q2 0 3 1c6 7 12 7 7-10Q26 3 16 7Z"/><path d="M7 14.5h7m-3.5-3.5v7" stroke-width="2.8"/><circle cx="21" cy="16" r="1" fill="#46233f"/><circle cx="25" cy="12" r="1" fill="#46233f"/>',
  sound:
    '<path d="M4 12h5l7-6v20l-7-6H4Z" fill="currentColor"/><path d="M21 11q5 5 0 10M25 6q9 10 0 20" fill="none" stroke-width="3.1"/>',
  mute: '<path d="M4 12h5l7-6v20l-7-6H4Z" fill="currentColor"/><path d="m22 13 7 7m0-7-7 7" stroke-width="3.2"/>',
  help: '<path d="M10 10Q11 5 17 5C25 5 25 13 19 15Q16 16 16 19" fill="none" stroke-width="4.8"/><circle cx="16" cy="25" r="1.8" fill="currentColor"/>',
  close: '<path d="M8 8l16 16M8 24 24 8" stroke-width="4"/>',
  pause: '<path d="M10 7v18M22 7v18" stroke-width="6"/>',
  bat: '<path fill="#9460cf" d="M12 14Q4 7 1 13q3 1 2 6 4-2 5 3l7-3m5-5q8-7 11-1-3 1-2 6-4-2-5 3l-7-3"/><path fill="#655191" d="M10 14 9 6l6 4h3l5-4-1 8c9 17-21 17-12 0Z"/><ellipse cx="16" cy="22" rx="5" ry="3" stroke="none" fill="#ffb2de"/><path d="M13 15v.1m6-.1v.1" stroke="white" stroke-width="2.8"/>',
  fart: '<path d="M3 17q8-2 9-7C14 3 25 4 24 12c10 2 6 14-1 12-4 7-12 4-12-2Z"/><path d="M3 10h4M3 24h3"/>',
  poop: '<path fill="#be8057" d="M7 28c-6 0-7-7-2-9q-3-6 4-7 8-2 5-9 10 1 9 10 7 1 4 7c5 3 3 8-2 8Z"/><path d="M11 18v1m10-1v1" stroke-width="3"/><path d="M14 21q2 3 4 0" fill="none"/>',
  jump: '<path d="M3 16 16 3 29 16h-7v9H10v-9Z"/><path d="M10 30h12"/>',
}
export const icon = (name) => '<svg viewBox="0 0 32 32" aria-hidden="true">' + shapes[name] + '</svg>'
export function addIcons(parent) {
  parent
    .querySelectorAll('[data-icon]')
    .forEach((button) => button.insertAdjacentHTML('afterbegin', icon(button.dataset.icon)))
}
