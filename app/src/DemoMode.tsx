import { createContext, useContext, type ReactNode } from "react";

type DemoContextValue = {
  isDemo: boolean;
};

const DemoContext = createContext<DemoContextValue>({ isDemo: false });

export function DemoProvider({ children }: { children: ReactNode }) {
  const isDemo = new URLSearchParams(window.location.search).get("demo") === "true";
  return (
    <DemoContext.Provider value={{ isDemo }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  return useContext(DemoContext);
}
