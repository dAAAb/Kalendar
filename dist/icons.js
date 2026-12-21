const drawings = {
  play:'<path d="M6 4a1 1 0 0 1 1.5-.88l13.25 8a1.02 1.02 0 0 1 0 1.76l-13.25 8A1 1 0 0 1 6 20Z" fill="currentColor" stroke="none"/>',
  today: '<rect x="3" y="5" width="18" height="16.5" rx="4"/><path d="M7.5 3v4M16.5 3v4M3 10h18"/><path d="m9.5 15.6 1.7 1.6 3.5-3.6"/>',
  cast: '<circle cx="9" cy="8" r="3.7"/><path d="M2 20v-1.5C2 15.8 4.3 14 7 14h4c2.7 0 5 1.8 5 4.5V20zM16 4.6c4.2.1 4.4 6.4.2 6.8M18.6 14.5C21 15.2 22 17 22 20h-2"/>',
  pack: '<g transform="rotate(11 14 12)"><rect x="7.8" y="3.1" width="13" height="17.2" rx="2.2"/><path d="m14.3 7.6 1.5 2.6 2.1 1.5-2.1 1.4-1.5 2.8-1.5-2.8-2.2-1.4 2.2-1.5z" stroke-width="1.35" fill="currentColor"/></g><path d="m4.5 6-1.2.4Q1.7 6.8 2 8.8L4.4 21l1.8-.3"/>',
  quiz: '<circle cx="12" cy="9.5" r="7"/><path d="m6.8 14.5-2 6.7 4.1-1 2.4 2 1.1-5.6M17.2 14.5l2 6.7-4.1-1-2.4 2"/><path d="m12 6 .86 2.2 2.34.2-1.8 1.6.5 2.3-1.9-1.2-1.9 1.2.45-2.3-1.75-1.6 2.34-.2z" stroke-width="1" fill="currentColor"/>',
  collection: '<path d="M4 5.2A2.2 2.2 0 0 1 6.2 3h11.6A2.2 2.2 0 0 1 20 5.2v15.3a.8.8 0 0 1-1.2.7L12 17.5l-6.8 3.7a.8.8 0 0 1-1.2-.7z"/><path d="m12 6.8 1.1 2.3 2.6.4-1.9 1.8.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.9-1.8 2.6-.4z" fill="currentColor" stroke-width="1.2"/>',
  spectacles: '<circle cx="6.1" cy="14.5" r="4.2"/><circle cx="17.9" cy="14.5" r="4.2"/><path d="M10.3 14c.7-1 2.7-1 3.4 0m-11.5-.5L4 6q.5-2 2.6-1.4m15.2 8.9L20 6q-.5-2-2.6-1.4"/>',
  book: '<path d="M12 6C9 3.6 5.5 3.5 2 4.2v15c3.5-.7 7-.6 10 1.6 3-2.2 6.5-2.3 10-1.6v-15C18.5 3.5 15 3.6 12 6Zm0 0v14.3" fill="currentColor" stroke-width="1.5"/><path d="M12 6v13.6M5 8.5l3.5.6M5 12.4l3.5.6M15.5 9.1l3.5-.6M15.5 13l3.5-.6" stroke="white" stroke-width="1.6"/>',
  swords: '<path d="M3 3h4l11 12-3 3L3 7zM21 3h-4l-4 4m8-4v4l-4.6 4.4m-9 1.6L6 15l3 3 2.3-2.4m-7.8-2L11 21m2 0 7.5-7.5M3 21l4.3-4.3m9.4 0L21 21"/>',
  next:'<path d="m9 5 7 7-7 7" stroke-width="3"/>',
  prev:'<path d="m15 5-7 7 7 7" stroke-width="3"/>',
  down:'<path d="m6 9 6 6 6-6" stroke-width="3"/>',
  replay:'<path d="M3.5 9a8.8 8.8 0 1 1-.2 5.4M3.5 3.5V9H9"/>',
  mute:'<path d="M2 9h4.5l5-4.4v14.8l-5-4.5H2zM16 9l6 6m0-6-6 6"/>',
  sound:'<path d="M2 9h4.5l5-4.4v14.8l-5-4.5H2zM16 8.5a5.2 5.2 0 0 1 0 7m3.2-10.3a10 10 0 0 1 0 13.6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6" stroke-width="2.8"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.8"/>',
  lock:'<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V6.8a5 5 0 1 1 10 0V10m-5 5v2.5"/>',
  star:'<path d="m12 2 3 6.5 7 1-5.1 5 .9 7-5.8-3.4-6 3.4 1-7-5-5 7-1z" fill="currentColor" stroke-width="1.4"/>',
  pin:'<path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  sun:'<circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6m12.8 12.8L20 20M4 20l1.6-1.6M18.4 5.6 20 4"/>'
};

export const icon = name => `<svg class="icon i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">${drawings[name]}</svg>`;

export const shine = (cls='') => `<svg aria-hidden="true" class="shine ${cls}" viewBox="0 0 32 40" fill="currentColor"><path d="M15.2 1q.8-1.7 1.6 0C20 14 20 15 31 19q2 1 0 2C20 25 20 26 16.8 39q-.8 1.7-1.6 0C12 26 12 25 1 21q-2-1 0-2C12 15 12 14 15.2 1Z"/></svg>`;
