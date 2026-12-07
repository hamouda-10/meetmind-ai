import { createFileRoute } from "@tanstack/react-router";
import { Video, GraduationCap, Sparkles, Clock } from "lucide-react";
import { lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { WelcomeCard } from "@/components/dashboard/welcome-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { RecentMeetings } from "@/components/dashboard/recent-meetings";
import { RecentLectures } from "@/components/dashboard/recent-lectures";
import { UpcomingList } from "@/components/dashboard/upcoming-list";
import { AIInsights } from "@/components/dashboard/ai-insights";
import { ActivityWidget } from "@/components/dashboard/activity";
import { TasksWidget } from "@/components/dashboard/tasks-widget";
import { NotificationsWidget } from "@/components/dashboard/notifications-widget";
import { CalendarWidget } from "@/components/dashboard/calendar-widget";
import { api, DashboardMetrics } from "@/lib/api-client";
import { useTranslation } from "@/lib/i18n";

// Lazy-load recharts-based components to keep initial bundle fast
const WeeklyAnalytics = lazy(() =>
  import("@/components/dashboard/analytics-charts").then((m) => ({ default: m.WeeklyAnalytics })),
);
const MeetingAnalytics = lazy(() =>
  import("@/components/dashboard/analytics-charts").then((m) => ({ default: m.MeetingAnalytics })),
);
const LectureAnalytics = lazy(() =>
  import("@/components/dashboard/analytics-charts").then((m) => ({ default: m.LectureAnalytics })),
);

function ChartSkeleton({ height = "h-56" }: { height?: string }) {
  return (
    <div
      className={`w-full ${height} animate-pulse rounded-2xl border border-border bg-card p-5`}
    />
  );
}

export const Route = createFileRoute("/")({
  component: DashboardPage,
});

function DashboardPage() {
  const { t } = useTranslation();

  const { data: metrics } = useQuery<DashboardMetrics>({
    queryKey: ["dashboardMetrics"],
    queryFn: () => api.getDashboardMetrics(),
  });

  const totalMeetings = metrics?.totalMeetings ?? 0;
  const totalLectures = metrics?.totalLectures ?? 0;
  const totalActions = (metrics?.completedTasks ?? 0) + (metrics?.pendingTasks ?? 0);
  const totalAudioHours = metrics?.totalAudioHours ?? 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      <WelcomeCard />

      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label={t("meetingsThisWeek")}
          value={String(totalMeetings)}
          delta={{ value: totalMeetings > 0 ? `+${totalMeetings}` : "0", direction: "up" }}
          icon={Video}
          tone="primary"
        />
        <StatCard
          label={t("lecturesRecorded")}
          value={String(totalLectures)}
          delta={{ value: totalLectures > 0 ? `+${totalLectures}` : "0", direction: "up" }}
          icon={GraduationCap}
          tone="cyan"
        />
        <StatCard
          label={t("aiActionsExtracted")}
          value={String(totalActions)}
          delta={{ value: totalActions > 0 ? `+${totalActions}` : "0", direction: "up" }}
          icon={Sparkles}
          tone="deep"
        />
        <StatCard
          label={t("hoursSaved")}
          value={`${totalAudioHours}h`}
          delta={{ value: totalAudioHours > 0 ? `+${totalAudioHours}h` : "0h", direction: "up" }}
          icon={Clock}
          tone="soft"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <RecentMeetings />
          <RecentLectures />
        </div>
        <div className="min-w-0 space-y-4">
          <AIInsights />
          <NotificationsWidget />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Suspense fallback={<ChartSkeleton height="h-64" />}>
            <WeeklyAnalytics />
          </Suspense>
        </div>
        <div className="min-w-0">
          <TasksWidget />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0">
          <Suspense fallback={<ChartSkeleton height="h-56" />}>
            <MeetingAnalytics />
          </Suspense>
        </div>
        <div className="min-w-0">
          <Suspense fallback={<ChartSkeleton height="h-56" />}>
            <LectureAnalytics />
          </Suspense>
        </div>
        <div className="min-w-0 md:col-span-2 lg:col-span-1">
          <ActivityWidget />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <CalendarWidget />
        </div>
        <div className="min-w-0">
          <UpcomingList />
        </div>
      </div>
    </div>
  );
}
