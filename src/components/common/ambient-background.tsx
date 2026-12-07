import { memo } from "react";
import { useUIStore } from "@/stores/ui-store";

/**
 * AmbientBackground
 * Lightweight pure white & subtle cyan backdrop — zero heavy images, zero continuous GPU animations.
 */
export const AmbientBackground = memo(function AmbientBackground() {
  const resolvedTheme = useUIStore((s) => s.resolvedTheme);

  if (resolvedTheme === "black-white") {
    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-background"
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-background"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 900px 420px at 14% 0%, rgba(229, 243, 249, 0.78) 0%, transparent 62%), radial-gradient(ellipse 720px 380px at 88% 4%, rgba(213, 236, 246, 0.72) 0%, transparent 58%)",
        }}
      />
    </div>
  );
});
