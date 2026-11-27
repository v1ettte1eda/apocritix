import { createContext, useContext } from "react";
import type { StructureId } from "./data/anatomy";

export interface ExplorerState {
  selected: StructureId | null;
  hovered: StructureId | null;
  cutaway: boolean;
  labels: boolean;
  autoRotate: boolean;
  /** Increments on "Reset view" so the camera returns home. */
  resetToken: number;
  /** Cup-to-disc ratio drawn on the model: reference 0.30, or a clinician-entered sample value. */
  cdr: number;
  select: (id: StructureId | null) => void;
  hover: (id: StructureId | null) => void;
  setAutoRotate: (on: boolean) => void;
}

export const ExplorerContext = createContext<ExplorerState | null>(null);

export function useExplorer() {
  const ctx = useContext(ExplorerContext);
  if (!ctx) throw new Error("useExplorer must be used inside ExplorerContext");
  return ctx;
}
