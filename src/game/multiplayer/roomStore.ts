import { create } from 'zustand';
import type { Resident } from '@/game/residents';

interface RoomStore {
  online: number[];
  members: Resident[];
  setMembers: (members: Resident[]) => void;
  clearRoom: () => void;
}

export const useRoomStore = create<RoomStore>((set) => ({
  online: [],
  members: [],
  setMembers: (members) =>
    set({
      members,
      online: members.map((m) => m.slot),
    }),
  clearRoom: () => set({ online: [], members: [] }),
}));
