import type { ReactNode } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Topbar } from "@/components/layout/topbar";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { AmbientBackground } from "@/components/common/ambient-background";
import { PerformanceMonitor } from "@/components/common/performance-monitor";
import { useUIStore } from "@/stores/ui-store";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function Shell({ children }: { children: ReactNode }) {
  const mobileOpen = useUIStore((s) => s.mobileSidebarOpen);
  const setMobileOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const { isRtl } = useTranslation();

  return (
    <div className="relative flex min-h-screen w-full overflow-x-clip bg-background text-foreground selection:bg-primary/15 selection:text-primary">
      <AmbientBackground />

      <PerformanceMonitor />

      <div className="relative z-10 hidden shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <AppSidebar />
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side={isRtl ? "right" : "left"}
          className={cn(
            "w-[260px] max-w-[85vw] bg-sidebar p-0 border-sidebar-border",
            isRtl ? "border-s" : "border-e",
          )}
        >
          <AppSidebar variant="mobile" />
        </SheetContent>
      </Sheet>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-3 py-4 sm:px-4 sm:py-5 md:px-6 md:py-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
