import type { ReactNode } from "react";
import { RightSidebar } from "@/components/sidebar/RightSidebar";

/** Main content + sticky right sidebar on lg+. Sidebar hidden on mobile & tablet. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 md:px-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">{children}</div>
      <div className="hidden lg:block">
        <div className="sticky top-24">
          <RightSidebar />
        </div>
      </div>
    </div>
  );
}