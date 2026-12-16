// 画面用のアイコン（自作・線画SVG。外部素材なし＝表示義務なし）。24×24、色は currentColor。
const P = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
  learn: '<path d="M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5Z"/><path d="M12 6.5v13"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  log: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  headphone: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  radio: '<rect x="3" y="8" width="18" height="12" rx="3"/><path d="m7 8 9-4"/><circle cx="9" cy="14" r="2.6"/><path d="M15 12.5h3M15 15.5h3"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="m9.5 15 2 2 3.5-4"/>',
  chat: '<path d="M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/><path d="M19 9.5a2 2 0 0 1 2 2V17a1 1 0 0 1-1 1h-1v2.5L16 18h-4"/>',
  scene: '<path d="M4 20V9l8-5 8 5v11"/><path d="M3 20h18"/><path d="M9 20v-6h6v6"/><path d="M12 4v2.5"/>',
  cards: '<rect x="3" y="7" width="12" height="13" rx="2"/><path d="M8 7V5.5A1.5 1.5 0 0 1 9.5 4H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-4"/><path d="M6.5 12h5M6.5 15.5h3"/>',
  puzzle: '<path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v6h-5v-2a2 2 0 1 0-4 0v2H4v-6h2a2 2 0 1 0 0-4H4V6h6Z"/>',
  check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/>',
  play: '<path d="M8 5.5v13l11-6.5Z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
  repeat: '<path d="M4 11a7 7 0 0 1 12-4.5L19 9"/><path d="M19 4.5V9h-4.5"/><path d="M20 13a7 7 0 0 1-12 4.5L5 15"/><path d="M5 19.5V15h4.5"/>'
};
export const icon = (name, cls = '') =>
  `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name] || ''}</svg>`;
