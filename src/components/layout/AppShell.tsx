import type { ReactNode } from "react";
import { BottomNav } from "./BottomNav";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[480px] bg-background pb-28 shadow-[0_0_40px_rgba(0,0,0,0.04)] sm:my-0">
      {children}
      <BottomNav />
    </div>
  );
}