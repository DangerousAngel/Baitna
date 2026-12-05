export type Gender = 'male' | 'female';

export interface ResidentLook {
  shirt: string;
  pants: string;
  hair: string;
  skin: string;
}

export interface Resident {
  slot: number;
  name: string;
  gender: Gender;
  isAdmin?: boolean;
  tagline?: string;
  look: ResidentLook;
}

export interface HomeSession {
  homeKey: string;
  playerId: string;
  slot: number;
  name: string;
  gender: Gender;
  isAdmin: boolean;
  look: ResidentLook;
}

export const OUTFIT_PRESETS: ReadonlyArray<{ label: string; shirt: string; pants: string }> = [
  { label: 'Crimson', shirt: '#b83b35', pants: '#2e4a63' },
  { label: 'Indigo', shirt: '#3a5a78', pants: '#9c362e' },
  { label: 'Sage', shirt: '#5b7c65', pants: '#593722' },
  { label: 'Gold', shirt: '#c9933b', pants: '#2e4a63' },
  { label: 'Terracotta', shirt: '#b86243', pants: '#3b4148' },
];

export const SKIN_PRESETS: ReadonlyArray<string> = [
  '#f1c7a8',
  '#e0ad89',
  '#c68b63',
  '#8d5a3b',
];
