import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Prefetch the route chunk (and its loader) as soon as the user
    // signals intent — hover on desktop, touchstart on mobile. Keeps
    // navigation feeling instant instead of showing a first-load flash.
    defaultPreload: "intent",
    defaultPreloadDelay: 50,
  });

  return router;
};
