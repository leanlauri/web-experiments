const shapes = {
  check: '<path d="m5 17 7 7L27 8" stroke-width="5" fill="none"/>',
  globe: '<circle cx="16" cy="16" r="13" fill="#68dfff"/><path d="M3 16h26M16 3C8 10 8 22 16 29M16 3C24 10 24 22 16 29M6 8Q16 14 26 8M6 24Q16 18 26 24" fill="none" stroke-width="1.8"/>',
  bubbles: '<circle cx="12" cy="19" r="10" fill="#6eeaff"/><circle cx="24" cy="8" r="6" fill="#fe99ce"/><circle cx="26" cy="24" r="3" fill="#ffda45"/><path stroke="white" d="M7 17q1-3 4-3M22 7l1-1"/>',
  flag: '<path fill="#fff5ce" d="M6 4q6-3 11 0t11 0v15q-6 3-11 0T6 19z"/><path fill="#fc576e" stroke="none" d="M7 5h6v6H7zm6 6h6v6h-6zm6-5h7v6h-7z"/><path stroke-width="3" d="M6 3v26"/>',
  clock: '<circle cx="16" cy="16" r="13" fill="#ffca4b"/><circle cx="16" cy="16" r="10" fill="#fffce1"/><path d="M16 9v7l5 3" stroke-width="3"/>',
  mrsKey:
    '<path d="M9 14V9a7 7 0 0 1 14 0v5" fill="none" stroke="#d88a26" stroke-width="4"/><rect x="3" y="10" width="26" height="20" rx="5" fill="#ffcf46"/><circle cx="10" cy="17" r="3" fill="#fff"/><circle cx="22" cy="17" r="3" fill="#fff"/><path d="M16 19v2m-4 3q4 4 8 0" fill="none"/><path fill="#fa6285" d="M5 5l4 2 4-2v6L9 9l-4 2Z"/>',
  plane: '<path fill="#fffdf3" d="M4 13h8L7 3h5l9 10h5q8 3 0 6h-5l-9 10H7l5-10H4l-3 3V10Z"/>',
  calendar:
    '<rect fill="#fff8d9" x="3" y="6" width="26" height="23" rx="4"/><path d="M3 13h26M10 3v6M22 3v6M9 18h3m8 0h3m-14 5h3m8 0h3"/>',
  snow: '<path fill="none" stroke="#fff" stroke-width="3" d="M16 2v28M4 9l24 14M4 23 28 9M12 5l4 4 4-4M12 27l4-4 4 4M4 14l5-2-1-5m16 0-1 5 5 2M4 18l5 2-1 5m16 0-1-5 5-2"/>',
  continue:
    '<path d="M5 12a12 12 0 1 1 0 9" fill="none" stroke-width="3.5"/><path d="M2 5v10h10Z" fill="currentColor"/><path fill="#fff8b6" d="M14 10v12l9-6Z"/>',
  rainbow:
    '<path fill="#ff749c" d="M2 23v-5a14 14 0 0 1 28 0v5Z"/><path fill="#ffde54" d="M6 23v-5a10 10 0 0 1 20 0v5Z"/><path fill="#6fdafa" d="M10 23v-5a6 6 0 0 1 12 0v5Z"/><path fill="white" d="M4 27c-5 0-4-7 0-7 1-5 8-4 8 0 5 1 4 7 0 7Zm16 0c-4 0-5-6 0-7 0-4 7-5 8 0 4 0 5 7 0 7Z"/>',
  slingshot:
    '<path d="M5 5q0 11 8 13v10q3 3 6 0V18q8-2 8-13l-5-1q-1 9-6 9T10 4Z" fill="#efaa55"/><path d="m7 6 9 2 9-2" fill="none"/><rect x="12" y="5" width="8" height="6" rx="2" fill="#ff686b"/>',
  palette:
    '<path fill="#ffc870" d="M29 15C29 8 24 3 16 3 8 3 2 9 2 17c0 8 7 12 13 12 7 0-3-7 4-9 5-1 10 2 10-5Z"/><circle cx="9" cy="13" r="2.8" fill="#ff6381"/><circle cx="17" cy="9" r="2.8" fill="#77de92"/><circle cx="24" cy="13" r="2.5" fill="#46baff"/><circle cx="9" cy="21" r="2.3" fill="white"/>',
  music:
    '<path fill="#ad91ff" d="M11 23V7l16-4v18h-3V10l-10 3v10Z"/><ellipse cx="9" cy="24" rx="5" ry="4" fill="#fa84b4"/><ellipse cx="22" cy="21" rx="5" ry="4" fill="#67d6ed"/>',
  duck: '<path fill="#ffdb4f" d="M3 16q5 3 10 0a8 8 0 1 1 13 0c4 7-4 13-13 12S2 21 3 16Z"/><path fill="#ff9844" d="m25 11 6 2-6 3"/><circle cx="21" cy="10" r="1.5" fill="#46233f"/><path fill="#ffac46" d="M8 19q12-4 10 3-8 5-10-3Z"/>',
  apple:
    '<path fill="#ff5f66" d="M16 10C2 4 0 21 9 28c3 2 5-1 7-1s5 3 8 0c8-9 5-22-8-17Z"/><path d="M16 11 14 3"/><path fill="#88da4f" d="M16 8Q18 0 26 3q-2 7-10 5Z"/><path stroke="white" d="M9 14q-2 2-1 5"/>',
  cup: '<path fill="#fb95b6" d="M6 10h20l-3 19H9Z"/><path d="m16 16 4-13h6M5 10h22" fill="none"/><path fill="#fff6a2" d="M16 18c-4-4-8 1 0 6 8-5 4-10 0-6Z"/>',
  swing:
    '<path d="M3 4h26M8 4 6 23m18-19 2 19" fill="none"/><rect x="3" y="21" width="26" height="6" rx="3" fill="#ffbb5a"/><path fill="#ff91b5" d="M16 11c-5-5-9 2 0 7 9-5 5-12 0-7Z"/>',
  bell: '<circle cx="16" cy="25" r="4" fill="#ed9847"/><path d="M16 2v3m-9 9C7 3 25 3 25 14q0 6 4 9H3q4-3 4-9Z" fill="#ffd447"/><path d="m3 12 1-4m24 0 1 4"/>',
  school:
    '<path fill="#ffe59a" d="M3 16h26v13H3z"/><path d="M14 10V2h8l-1 3 1 2h-8" fill="#6fe5c4"/><path d="M1 17 16 7l15 10H1Z" fill="#ff655e"/><path d="M12 29v-5a4 4 0 0 1 8 0v5Z" fill="#f58947"/><path d="M7 21v3m18-3v3"/>',
  expand: '<path d="M5 13V5h8m6 0h8v8m0 6v8h-8m-6 0H5v-8" stroke-width="3" fill="none"/>',
  shrink: '<path d="M5 13h8V5m6 0v8h8m0 6h-8v8m-6 0v-8H5" stroke-width="3" fill="none"/>',
  butterfly:
    '<path d="M16 14C8-3-5 5 6 17c-6 10 5 14 10 4 5 10 16 6 10-4C37 5 24-3 16 14Z" fill="#b690fa"/><path d="M16 23V12l-4-5m4 5 4-5"/><g fill="#ffdd70" stroke="none"><circle cx="9" cy="12" r="3"/><circle cx="23" cy="12" r="3"/></g>',
  star: '<path d="m16 2 4 9 10 1-7.5 7 2 10L16 24l-9 5 2-10-7-7 10-1Z" fill="#ffce47"/>',
  blocks:
    '<rect x="2" y="16" width="14" height="13" rx="2" fill="#ff83ad"/><rect x="16" y="16" width="14" height="13" rx="2" fill="#77decb"/><rect x="9" y="3" width="14" height="13" rx="2" fill="#ffd94b"/><path d="M7 23h3m12 0h3m-10-13h2"/>',
  train:
    '<path d="M3 22V6h12v8h5V8h5v6q5 1 4 8Z" fill="#ff7896"/><path d="M1 6h16M8 11h2"/><g fill="#ffd755"><circle cx="9" cy="24" r="5"/><circle cx="23" cy="24" r="4"/></g>',
  tent: '<path d="m16 6 14 21H2Z" fill="#ffa1bb"/><path d="m16 15 6 12H10Z" fill="#754277"/><path d="m13 2 4 6m2-6-4 6"/>',
  book: '<path d="M16 8Q10 4 2 6v19q8-2 14 2 6-4 14-2V6Q22 4 16 8Z" fill="#fff6dc"/><path d="M16 8v18M6 12h6m-6 5h4m10-5h6m-6 5h4"/>',
  box: '<rect x="4" y="10" width="24" height="18" rx="3" fill="#f2bc64"/><rect x="2" y="5" width="28" height="8" rx="2" fill="#ffdf91"/><path d="M13 18h6"/>',
  moon: '<path fill="#ffe998" d="M22 25A13 13 0 0 1 11 3a13.6 13.6 0 1 0 18 19 13 13 0 0 1-7 3Z"/><path fill="#fff5c3" d="m22 3 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>',
  sun: '<path stroke="#d97d36" stroke-width="3" d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2"/><circle cx="16" cy="16" r="8" fill="#ffd648" stroke="#dd762e" stroke-width="2"/>',
  trees:
    '<path fill="#b46b47" d="M7 14h5v15H7zM20 14h5v15h-5z"/><path fill="#b4e56b" d="M9 5 1 17h3l-3 6h17l-4-6h3Z"/><path fill="#57cc8a" d="M22 2 14 15h3l-4 7h18l-4-7h3Z"/>',
  pond: '<ellipse cx="16" cy="23" rx="14" ry="6" fill="#6ee9fc"/><path d="M4 13h8v5H4z" fill="#ff8035"/><path d="M18 15a6 6 0 1 0-9 1q-3 9 9 8 9 0 10-11-6 4-10 2" fill="#ffdb42"/><circle cx="12" cy="11" r="1"/>',
  mushroom:
    '<path fill="#fff3cd" d="M11 13h10l2 12q-1 6-7 5-6 1-7-5Z"/><path d="M2 15C3-1 29-1 30 15q0 3-14 3T2 15Z" fill="#ff5c6e"/><g stroke="none" fill="#fff5c9"><circle cx="8" cy="12" r="2"/><circle cx="16" cy="7" r="3"/><circle cx="24" cy="12" r="2"/></g>',
  blossom:
    '<path d="M11 9C10-1 22-1 21 9 32 6 34 18 24 19 31 28 20 34 16 24 12 34 1 28 8 19-2 18 0 6 11 9Z" fill="#ff85c2"/><circle cx="16" cy="16" r="5" fill="#ffdc40"/>',
  crown:
    '<path fill="#ffd348" d="M5 26 2 7l8 7 6-10 6 10 8-7-3 19Z"/><path d="M5 22h22"/><circle fill="#ef6594" cx="16" cy="16" r="3"/>',
  party:
    '<path d="M4 28 16 5l12 23Z" fill="#ff75ad"/><path d="m8 20 13-5 3 6-16 5Z" fill="#90f7dd"/><circle cx="16" cy="5" r="3.5" fill="#ffd94b"/>',
  ball: '<circle cx="16" cy="16" r="13" fill="#ff7fa1"/><path d="M4 13Q13 23 29 12L29 18Q16 28 4 19Z" fill="#ffdd56"/><ellipse cx="11" cy="9" rx="3" ry="2" stroke="none"/>',
  heart: '<path d="M16 28C-12 10 10-2 16 9 23-2 44 10 16 28Z" fill="#ff6496"/>',
  taco: '<path d="M5 22Q1 14 8 13Q6 6 14 9Q18 1 23 10Q32 8 27 20" fill="#7ddc63"/><path d="M2 25A14 14 0 0 1 30 25Z" fill="#ffcf4f"/><path d="M9 21h1m8-5h1m3 5h1"/>',
  pancakes:
    '<g fill="#ffb24c"><rect x="3" y="18" width="26" height="9" rx="5"/><rect x="3" y="12" width="26" height="9" rx="5"/><rect x="3" y="6" width="26" height="9" rx="5"/></g><rect x="11" y="3" width="11" height="6" rx="2" fill="#fff486"/>',
  berry:
    '<path d="M16 30Q-9 9 16 7Q41 9 16 30Z" fill="#ff526d"/><path d="M16 7Q6 0 6 6L11 9 6 13 16 10 26 13 21 9 26 6Q26 0 16 7Z" fill="#83d969"/><path stroke="white" d="M11 16v1m9-1v1m-4 4v1"/>',
  cupcake:
    '<path d="M6 17H26L23 29H9Z" fill="#ba87ee"/><path d="M5 17Q1 11 9 10Q7 5 16 6Q25 5 23 10Q31 11 27 17Z" fill="#ffacbe"/><circle cx="16" cy="5" r="3.3" fill="#f45381"/>',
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
