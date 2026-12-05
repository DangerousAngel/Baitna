import { create } from 'zustand';

export type MenuState = 'none' | 'pause' | 'settings' | 'controls';
export type Quality = 'low' | 'high';

export interface GameSettings {
  sensitivity: number;
  zoomSpeed: number;
  quality: Quality;
}

interface GameStore {
  menu: MenuState;
  prompt: string | null;
  notice: string | null;
  currentFloor: 1 | 2;
  settings: GameSettings;
  setMenu: (menu: MenuState) => void;
  setPrompt: (prompt: string | null) => void;
  setNotice: (notice: string | null) => void;
  setCurrentFloor: (floor: 1 | 2) => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  menu: 'none',
  prompt: null,
  notice: null,
  currentFloor: 1,
  settings: { sensitivity: 1, zoomSpeed: 1, quality: 'high' },
  setMenu: (menu) => set({ menu }),
  setPrompt: (prompt) => set({ prompt }),
  setNotice: (notice) => set({ notice }),
  setCurrentFloor: (currentFloor) => set({ currentFloor }),
  updateSettings: (patch) => set((state) => ({ settings: { ...state.settings, ...patch } })),
}));
