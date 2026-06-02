import { create } from "zustand";

interface EditorState {
  sidebarOpen: boolean;
  activeTab: "editor" | "tree" | "schema";
  toggleSidebar: () => void;
  setActiveTab: (tab: "editor" | "tree" | "schema") => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  sidebarOpen: true,
  activeTab: "editor",
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setActiveTab: (activeTab) => set({ activeTab }),
}));
