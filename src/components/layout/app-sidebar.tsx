import { memo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronsLeft, Plus } from "lucide-react";
import { Logo } from "@/components/common/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, NAV_GROUPS } from "@/lib/nav-config";
import { useUIStore } from "@/stores/ui-store";
import { useTranslation, type Translations } from "@/lib/i18n";
import { api, Meeting, Lecture, NotificationItem } from "@/lib/api-client";

const groupKeyToI18n: Record<string, keyof Translations> = {
  workspace: "nav_workspace",
  ai: "nav_ai",
  insights: "nav_insights",
  system: "nav_system",
};

const routeToI18n: Record<string, keyof Translations> = {
  "/": "nav_dashboard",
  "/meetings": "nav_meetings",
  "/lectures": "nav_lectures",
  "/calendar": "nav_calendar",
  "/ai-workspace": "nav_ai_workspace",
  "/transcript": "nav_transcripts",
  "/mind-maps": "nav_mind_maps",
  "/flashcards": "nav_flashcards",
  "/quiz": "nav_quiz",
  "/reports": "nav_reports",
  "/analytics": "nav_analytics",
  "/notifications": "nav_notifications",
  "/search": "nav_search",
  "/users": "nav_users",
  "/settings": "nav_settings",
  "/profile": "nav_profile",
  "/admin": "nav_admin",
};

export const AppSidebar = memo(function AppSidebar({
  variant = "desktop",
}: {
  variant?: "desktop" | "mobile";
}) {
  const collapsed = useUIStore((s) => s.sidebarCollapsed) && variant === "desktop";
  const toggle = useUIStore((s) => s.toggleSidebar);
  const setMobileOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const setRecordingDialogOpen = useUIStore((s) => s.setRecordingDialogOpen);
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const { t, isRtl } = useTranslation();

  const { data: meetings = [] } = useQuery<Meeting[]>({
    queryKey: ["meetings"],
    queryFn: () => api.getMeetings(),
  });
  const { data: lectures = [] } = useQuery<Lecture[]>({
    queryKey: ["lectures"],
    queryFn: () => api.getLectures(),
  });
  const { data: notifications = [] } = useQuery<NotificationItem[]>({
    queryKey: ["notifications"],
    queryFn: () => api.getNotifications(),
  });

  const getDynamicBadge = (to: string): number | string | undefined => {
    if (to === "/meetings") {
      return meetings.length > 0 ? meetings.length : undefined;
    }
    if (to === "/lectures") {
      return lectures.length > 0 ? lectures.length : undefined;
    }
    if (to === "/notifications") {
      const unread = notifications.filter((n) => !n.read).length;
      return unread > 0 ? unread : undefined;
    }
    return undefined;
  };

  return (
    <TooltipProvider delayDuration={150}>
      <aside
        className={cn(
          "flex h-full flex-col bg-sidebar",
          isRtl ? "border-s border-sidebar-border" : "border-e border-sidebar-border",
          variant === "desktop" ? (collapsed ? "w-[68px]" : "w-[228px]") : "w-full",
          "transition-[width] duration-200 ease-out",
        )}
      >
        <div
          className={cn(
            "relative flex flex-col items-center justify-center border-b border-sidebar-border pb-3.5 pt-4",
            collapsed ? "px-2" : "px-3",
          )}
        >
          {variant === "desktop" && !collapsed && (
            <button
              type="button"
              onClick={toggle}
              className="absolute top-3.5 end-2.5 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-primary transition-colors cursor-pointer z-10"
              aria-label="Toggle sidebar"
              title="Collapse sidebar"
            >
              <ChevronsLeft className={cn("h-4 w-4", isRtl && "rotate-180")} />
            </button>
          )}
          {variant === "desktop" && collapsed && (
            <button
              type="button"
              onClick={toggle}
              className="mb-1.5 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-primary transition-colors cursor-pointer"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronsLeft className={cn("h-4 w-4", !isRtl && "rotate-180")} />
            </button>
          )}
          <Logo compact={collapsed} />
        </div>

        <div className="px-3 pt-3">
          <Button
            onClick={() => {
              if (variant === "mobile") setMobileOpen(false);
              setRecordingDialogOpen(true);
            }}
            className={cn(
              "w-full h-10 sm:h-9 gap-2 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer text-xs sm:text-sm font-bold shadow-xs",
              collapsed && "px-0",
            )}
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            {!collapsed && (
              <span className="text-xs sm:text-sm font-bold tracking-wide">
                {t("newRecording")}
              </span>
            )}
          </Button>
        </div>

        <ScrollArea className="mt-3 flex-1 px-2">
          <nav className="space-y-4 pb-5">
            {NAV_GROUPS.map((group) => {
              const items = NAV_ITEMS.filter((i) => i.group === group.key);
              const groupLabel = groupKeyToI18n[group.key]
                ? t(groupKeyToI18n[group.key])
                : group.label;
              return (
                <div key={group.key}>
                  {!collapsed && (
                    <div className="px-2.5 pb-1.5 pt-0.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                      {groupLabel}
                    </div>
                  )}
                  <ul className="space-y-0.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const active =
                        item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
                      const itemLabel = routeToI18n[item.to] ? t(routeToI18n[item.to]) : item.label;
                      const badge = getDynamicBadge(item.to);

                      const linkBody = (
                        <Link
                          to={item.to}
                          onClick={() => {
                            if (variant === "mobile") setMobileOpen(false);
                          }}
                          className={cn(
                            "group relative flex min-h-[40px] sm:min-h-[36px] items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13.5px] font-medium text-foreground outline-none transition-colors",
                            "hover:bg-accent hover:text-primary",
                            "focus-visible:ring-2 focus-visible:ring-ring/60",
                            active &&
                              "bg-accent text-primary font-semibold border border-primary/40",
                            collapsed && "justify-center px-0",
                          )}
                        >
                          {active && (
                            <span
                              className="absolute inset-y-1.5 start-0 w-[3px] rounded-full bg-primary"
                              aria-hidden="true"
                            />
                          )}
                          <Icon
                            className={cn(
                              "h-[18px] w-[18px] shrink-0 transition-colors",
                              active
                                ? "text-primary"
                                : "text-muted-foreground group-hover:text-primary",
                            )}
                          />
                          {!collapsed && (
                            <>
                              <span className="truncate">{itemLabel}</span>
                              {badge !== undefined && (
                                <Badge
                                  variant="secondary"
                                  className={cn(
                                    "ms-auto h-5 px-2 rounded-full border border-primary/40 bg-accent text-[10.5px] font-bold text-primary",
                                    typeof badge === "string" &&
                                      "bg-primary text-primary-foreground border-transparent",
                                  )}
                                >
                                  {badge}
                                </Badge>
                              )}
                            </>
                          )}
                        </Link>
                      );
                      return (
                        <li key={item.to}>
                          {collapsed ? (
                            <Tooltip>
                              <TooltipTrigger asChild>{linkBody}</TooltipTrigger>
                              <TooltipContent
                                side={isRtl ? "left" : "right"}
                                className="flex items-center gap-2"
                              >
                                {itemLabel}
                                {badge !== undefined && (
                                  <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                    {badge}
                                  </Badge>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            linkBody
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>
        </ScrollArea>
      </aside>
    </TooltipProvider>
  );
});
