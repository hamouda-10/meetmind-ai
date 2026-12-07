import { Bell } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useUIStore } from "@/stores/ui-store";

export function NotificationsButton() {
  const setOpen = useUIStore((s) => s.setNotificationsOpen);
  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.getNotifications(),
  });
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <button
      type="button"
      className="relative hidden min-[360px]:flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary cursor-pointer"
      aria-label="Notifications"
      onClick={() => setOpen(true)}
    >
      <Bell className="h-4 w-4" />
      {unread > 0 && (
        <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-white" />
      )}
    </button>
  );
}
