/** Fixed colours from the story bible, and those of Region 1. */
export const COLORS = {
  sky: '#34497A',
  snow: '#EAF1F7',
  tree: '#2F5D50',
  red: '#D9483B',
  elfCoat: '#6B7A6E',
  elfTrousers: '#4B5A50',
  skin: '#EAC19B',
  coat: '#353E50',
  mitten: '#C79A41',
  leather: '#7D533B',
  wood: '#906A4B',
  woodDark: '#6E4F38',
  crate: '#B58E68',
  /** Weathered grey-brown, never red. */
  barn: '#8A7D70',
  barnLight: '#998B7C',
  barnDark: '#5E544B',
  barnHole: '#37322F',
  barnCard: '#B9AC97',
  hay: '#CDAE62',
  /** Lantern Row */
  plaster: '#C9BFAE',
  stone: '#8B8F98',
  stoneDark: '#666B75',
  mail: '#3F5C7A',
  sack: '#B7A27E',
  brass: '#C8963E',
  iron: '#6E7073',
  parcel: '#CA9962',
  label: '#F5F1E8',
  teal: '#1FB5A8',
  tealFaded: '#5F9A93',
  magenta: '#D9489A',
  blue: '#3E8BE8',
  yellow: '#F2D04B',
  navy: '#1D2747',
  cream: '#F4E9CF',
  raccoon: '#7E8189',
  raccoonDark: '#33363F',
  hare: '#9A8470',
  lantern: '#F2A93B',
  lilac: '#B58AE0',
  orange: '#F0803C',
};

/** What changes from region to region. */
export type RegionLook = { sky: string; snow: string; tree: string; moon: string; moonlight: number; above: string; below: string; ambient: number; fog: [near: number, far: number]; /** Colours of the northern lights. */ aurora?: string[] };
export const LOOKS: RegionLook[] = [
  { sky: COLORS.sky, snow: COLORS.snow, tree: COLORS.tree, moon: '#FFF1DC', moonlight: 2.1, above: '#C9D8F5', below: '#8E9CC0', ambient: 1.9, fog: [18, 62] },
  { sky: '#1D2747', snow: '#A9B8D6', tree: '#1F3D3A', moon: '#FFF4E4', moonlight: 1.7, above: '#D6DAE6', below: '#A39C9C', ambient: 1.9, fog: [20, 58] },
  { sky: '#123B3F', snow: '#BFE3D6', tree: '#24524A', moon: '#F2FFE9', moonlight: 1.7, above: '#CFEBDD', below: '#8FA79F', ambient: 1.8, fog: [20, 60], aurora: ['#5FE0A0', '#3FB8A8'] },
];
