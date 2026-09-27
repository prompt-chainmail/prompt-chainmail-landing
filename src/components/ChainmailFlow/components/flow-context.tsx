// @ts-nocheck
import { createContext, useContext } from "react";

export const FlowCtx = createContext(null);

export function useFlow() {
  return useContext(FlowCtx);
}
