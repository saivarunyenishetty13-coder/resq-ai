"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { calculateMetrics } from "@/lib/demo-data";
import {
  applyDemoWorkflowAction,
  createDemoWorkflowState,
  type DemoWorkflowAction,
  type DemoWorkflowState,
} from "@/lib/operations/demo-workflow";
import type { OperationalMetrics } from "@/lib/operations/types";

interface DemoOperationsValue {
  state: DemoWorkflowState;
  metrics: OperationalMetrics;
  runAction: (orderId: string, action: DemoWorkflowAction) => string | null;
}

const DemoOperationsContext = createContext<DemoOperationsValue | null>(null);

export function DemoOperationsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(createDemoWorkflowState);
  const stateRef = useRef(state);
  const metrics = useMemo(() => calculateMetrics({
    requests: state.orders,
    vehicles: state.vehicles,
    resources: state.resources,
  }), [state]);

  const runAction = useCallback((orderId: string, action: DemoWorkflowAction) => {
    try {
      const nextState = applyDemoWorkflowAction(stateRef.current, orderId, action);
      stateRef.current = nextState;
      setState(nextState);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "The simulated workflow action could not be completed.";
    }
  }, []);

  const value = useMemo(() => ({ state, metrics, runAction }), [state, metrics, runAction]);
  return <DemoOperationsContext.Provider value={value}>{children}</DemoOperationsContext.Provider>;
}

export function useDemoOperations(): DemoOperationsValue {
  const value = useContext(DemoOperationsContext);
  if (!value) throw new Error("Demo operations must be used inside DemoOperationsProvider.");
  return value;
}
