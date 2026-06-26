// Color palettes. Two are free; the rest unlock with a Print Pass.
// Each theme defines the two people's hues (a, b), a background, and blend.

export const THEMES = [
  {
    id: 'midnight',
    name: 'Midnight',
    free: true,
    bgGradient: ['#0b1026', '#05070f'],
    vignette: 'rgba(0,0,0,0.55)',
    a: '#7ad7ff',
    b: '#ff8fc7',
    blend: 'lighter',
    alpha: 0.42,
  },
  {
    id: 'gold',
    name: 'Goldleaf',
    free: true,
    bg: '#0f0d0a',
    bgGradient: ['#1a140c', '#080604'],
    vignette: 'rgba(0,0,0,0.5)',
    a: '#ffd27a',
    b: '#ff7a59',
    blend: 'lighter',
    alpha: 0.4,
  },
  {
    id: 'aurora',
    name: 'Aurora',
    free: false,
    bgGradient: ['#04130f', '#02060a'],
    vignette: 'rgba(0,0,0,0.55)',
    a: '#5cffb1',
    b: '#7a9bff',
    blend: 'lighter',
    alpha: 0.4,
  },
  {
    id: 'rose',
    name: 'Rosé',
    free: false,
    bgGradient: ['#fdeef0', '#f6dde3'],
    vignette: 'rgba(120,60,80,0.12)',
    a: '#d6336c',
    b: '#7048e8',
    blend: 'multiply',
    alpha: 0.5,
  },
  {
    id: 'ink',
    name: 'Sumi Ink',
    free: false,
    bg: '#f7f4ec',
    vignette: 'rgba(40,40,40,0.08)',
    a: '#1a1a1a',
    b: '#3a3a3a',
    blend: 'multiply',
    alpha: 0.55,
  },
  {
    id: 'ember',
    name: 'Ember',
    free: false,
    bgGradient: ['#1a0606', '#0a0202'],
    vignette: 'rgba(0,0,0,0.5)',
    a: '#ff5a3c',
    b: '#ffd166',
    blend: 'lighter',
    alpha: 0.4,
  },
];

export function getTheme(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}
