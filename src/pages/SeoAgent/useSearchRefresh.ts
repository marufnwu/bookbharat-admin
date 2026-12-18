import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { seoAgentApi } from '../../api/seoAgent';
import { toast } from '../../utils/toast';

/**
 * Starts the background Search Console / GA4 refresh and polls until the
 * queued worker finishes. The snapshot commands can take longer than a normal
 * PHP request's execution limit, so they must never run synchronously in the
 * admin HTTP request.
 */
export function useSearchRefresh() {
  const queryClient = useQueryClient();
  const [polling, setPolling] = useState(false);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['seo-agent-weekly-report'] });
    queryClient.invalidateQueries({ queryKey: ['seo-agent-cohort-measurement'] });
    queryClient.invalidateQueries({ queryKey: ['seo-manager-measurement'] });
    queryClient.invalidateQueries({ queryKey: ['seo-workspace'] });
    queryClient.invalidateQueries({ queryKey: ['seo-agent-gates'] });
  };

  const startMutation = useMutation({
    mutationFn: seoAgentApi.runSearchSnapshots,
    onSuccess: (data) => {
      if (data.status === 'completed') {
        toast.success(data.message || 'Search data refreshed');
        invalidate();
        return;
      }
      if (data.status === 'failed') {
        toast.error(data.message || 'Search data refresh did not finish');
        return;
      }
      toast(data.message || 'Search data refresh started in the background.');
      setPolling(true);
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Could not start search data refresh');
    },
  });

  useEffect(() => {
    if (!polling) return;
    let cancelled = false;
    const timer = window.setInterval(async () => {
      try {
        const data = await seoAgentApi.searchSnapshotStatus();
        if (cancelled) return;
        if (data.status === 'completed') {
          setPolling(false);
          toast.success(data.message || 'Search data refreshed');
          invalidate();
        } else if (data.status === 'failed') {
          setPolling(false);
          toast.error(data.message || 'Search data refresh did not finish');
        } else if (data.status === 'idle') {
          setPolling(false);
        }
      } catch {
        // A transient poll failure should not hide the running state; retry.
      }
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polling]);

  return {
    start: () => startMutation.mutate(),
    isPending: startMutation.isPending || polling,
    polling,
  };
}
