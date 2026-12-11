import { create } from 'zustand';

interface AnnounceStoreState {
  message: string;
  seq: number;
  announce: (message: string) => void;
}

/** Text for the board's hidden live region: screen readers read it out (spec 003). */
export const useAnnounceStore = create<AnnounceStoreState>((set) => ({
  message: '',
  seq: 0,
  announce: (message) => set((s) => ({ message, seq: s.seq + 1 })),
}));
