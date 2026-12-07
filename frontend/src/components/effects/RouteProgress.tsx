import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

const LINGER_MS = 280;

/** Thin bar across the top during client route transitions. */
export function RouteProgress() {
  const pending = useRouterState({ select: (state) => state.status === "pending" });
  const href = useRouterState({ select: (state) => state.location.href });
  const [visible, setVisible] = useState(false);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      if (!pending) return;
    }
    setVisible(true);
    if (pending) return;
    const timer = setTimeout(() => setVisible(false), LINGER_MS);
    return () => clearTimeout(timer);
  }, [pending, href]);

  return (
    <div
      aria-hidden="true"
      data-testid="route-progress"
      data-visible={visible}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] overflow-hidden opacity-0 transition-opacity duration-200 data-[visible=true]:opacity-100"
    >
      {visible ? <div className="animate-indeterminate h-full w-2/5 bg-primary" /> : null}
    </div>
  );
}
