/**
 * Shared UI Kit tokens for Canvas 2D HUD elements (popups, route tags)
 * so Canvas 2D matches styles/tokens.css.
 */
export const UI_TOKENS = {
  fontFamily: '"Baloo 2", "Segoe UI", sans-serif',
  colors: {
    green: '#4CC417',
    greenDark: '#34960C',
    blue: '#1193F5',
    blueDark: '#0A6BC2',
    red: '#E4432F',
    redDark: '#BA2918',
    yellow: '#FFC233',
    yellowLight: '#FFE066',
    cream: '#F5E6D0',
    creamLight: '#FFF8EC',
    brown: '#8A5A4A',
    brownDeep: '#3D231B',
    white: '#FFFFFF',
  },
};

/**
 * Custom Ramadan SVG icons (self-authored) for HUD & UI Kit components.
 * - ketupat: Skor
 * - hilal: Rekor / Bonus / Suara
 * - lentera: Nyawa / Gerbang
 * - bedug: Waktu
 */
export const RAMADAN_ICONS = {
  ketupat: `
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M18 3.5V7" stroke="#5C392E" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="9.5" y="9.5" width="17" height="17" rx="3.5" transform="rotate(45 18 18)" fill="#4CC417" stroke="#FFFFFF" stroke-width="2.2"/>
      <path d="M12.5 15.5L20.5 23.5M15.5 12.5L23.5 20.5M20.5 12.5L12.5 20.5M23.5 15.5L15.5 23.5" stroke="#FFE066" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M15.5 27.5L13.5 32.5M20.5 27.5L22.5 32.5" stroke="#34960C" stroke-width="2.4" stroke-linecap="round"/>
    </svg>
  `,
  hilal: `
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M21.5 6.5A11.5 11.5 0 1 0 29.5 25.5A9.5 9.5 0 0 1 21.5 6.5Z" fill="#FFE066" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="25.5,9 26.8,12 30,12.3 27.5,14.4 28.3,17.5 25.5,15.8 22.7,17.5 23.5,14.4 21,12.3 24.2,12" fill="#FFFFFF"/>
    </svg>
  `,
  lentera: `
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M18 4V7.5" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M12 10.5H24L26 14H10L12 10.5Z" fill="#E0980B" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="10.5" y="14" width="15" height="13" rx="4.5" fill="#FFC233" stroke="#FFFFFF" stroke-width="2"/>
      <rect x="14" y="16.5" width="8" height="8" rx="2.5" fill="#FFF8EC"/>
      <path d="M12 27H24L21.5 30.5H14.5L12 27Z" fill="#E0980B" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="18" cy="32.5" r="1.5" fill="#FFFFFF"/>
    </svg>
  `,
  bedug: `
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M9 27L13 21M27 27L23 21" stroke="#5C392E" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="18" cy="16" rx="11" ry="8" fill="#E4432F" stroke="#FFFFFF" stroke-width="2"/>
      <ellipse cx="11.5" cy="16" rx="4.2" ry="7.2" fill="#F5E6D0" stroke="#FFFFFF" stroke-width="1.8"/>
      <path d="M16 11.5C18.5 11.5 21 12.2 23 13" stroke="#FFE066" stroke-width="2" stroke-linecap="round"/>
      <circle cx="26.5" cy="10.5" r="2.2" fill="#FFC233" stroke="#FFFFFF" stroke-width="1.5"/>
      <path d="M20 15L25.5 11.2" stroke="#FFE066" stroke-width="2" stroke-linecap="round"/>
    </svg>
  `,
  pause: `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="4.5" width="5" height="15" rx="2.5" fill="#FFFFFF"/>
      <rect x="14" y="4.5" width="5" height="15" rx="2.5" fill="#FFFFFF"/>
    </svg>
  `,
  soundOn: `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 9.5H8L13.5 5V19L8 14.5H4V9.5Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M16.5 8.5C17.8 9.6 18.5 10.8 18.5 12C18.5 13.2 17.8 14.4 16.5 15.5" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M19.2 6.2C21.1 7.8 22 9.8 22 12C22 14.2 21.1 16.2 19.2 17.8" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
    </svg>
  `,
  soundOff: `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 9.5H8L13.5 5V19L8 14.5H4V9.5Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M17 9L21.5 15M21.5 9L17 15" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
    </svg>
  `,
  close: `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round"/>
    </svg>
  `,
};
