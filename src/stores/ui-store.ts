import { create } from "zustand";

type Theme = "light" | "dark" | "system";

interface UiState {
  sidebarOpen: boolean;
  bottomSheetOpen: boolean;
  searchOpen: boolean;
  theme: Theme;

  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  toggleBottomSheet: () => void;
  setBottomSheetOpen: (open: boolean) => void;

  toggleSearch: () => void;
  setSearchOpen: (open: boolean) => void;

  setTheme: (theme: Theme) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: false,
  bottomSheetOpen: false,
  searchOpen: false,
  theme: "system",

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  toggleBottomSheet: () => set((s) => ({ bottomSheetOpen: !s.bottomSheetOpen })),
  setBottomSheetOpen: (open) => set({ bottomSheetOpen: open }),

  toggleSearch: () => set((s) => ({ searchOpen: !s.searchOpen })),
  setSearchOpen: (open) => set({ searchOpen: open }),

  setTheme: (theme) => set({ theme }),
}));
