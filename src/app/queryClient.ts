import { QueryClient } from '@tanstack/react-query';

// Shared TanStack Query client for every feature's server-state hooks.
// staleTime avoids refetching a list on every remount while a session is
// active; mutations invalidate the relevant query key explicitly on success
// rather than relying on refetch intervals.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
