import { create } from 'zustand';

interface EnquiryStoreState {
  prefillMessage: string;
  prefillSource: string | null;
  prefillNonce: number;
  setPrefill: (message: string, source: string) => void;
  clearPrefill: () => void;
}

export const useEnquiryStore = create<EnquiryStoreState>((set) => ({
  prefillMessage: '',
  prefillSource: null,
  prefillNonce: 0,

  setPrefill: (message, source) =>
    set((state) => ({
      prefillMessage: message,
      prefillSource: source,
      prefillNonce: state.prefillNonce + 1,
    })),

  clearPrefill: () =>
    set({
      prefillMessage: '',
      prefillSource: null,
    }),
}));
