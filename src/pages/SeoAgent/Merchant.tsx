import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronLeft, ChevronRight, Download, ExternalLink, RefreshCw, Store } from 'lucide-react';
import { LoadingSpinner } from '../../components';
import { seoAgentApi } from '../../api/seoAgent';
import { toast } from '../../utils/toast';
import type { SeoIssue, SeoIssueGroup } from '../../types/seoAgent';

const modelName = (issue: SeoIssue): string =>
  (issue.evidence_json as Record<string, unknown> | null)?.model_name as string | undefined ||
  (issue.evidence_json as Record<string, unknown> | null)?.title as string | undefined ||
  '';

const destinationLabel = (issue: SeoIssue): string | null => {
  const value = (issue.evidence_json as Record<string, unknown> | null)?.destination;
  return typeof value === 'string' && value ? value.replace(/_/g, ' ') : null;
};

const groups: Array<{ key: string; title: string; description: string }> = [
  {
    key: 'merchant_images',
    title: 'Product images',
    description: 'Undersized images, broken image links, and low-resolution images.',
  },
  {
    key: 'merchant_titles',
    title: 'Product titles',
    description: 'ALL CAPS titles and truncated text.',
  },
  {
    key: 'merchant_content_policy',
    title: 'Discovery ads policy',
    description: 'Image or content policy violations on discovery surfaces.',
  },
  {
    key: 'merchant_content_quality',
    title: 'Content quality',
    description: 'Content quality policy violations.',
  },
  {
    key: 'merchant_destination',
    title: 'Disapproved products',
    description: 'Products not serving on one or more destinations.',
  },
  {
    key: 'merchant_data',
    title: 'Required data',
    description: 'Missing required attributes, landing page errors, and non-product data.',
  },
  {
    key: 'merchant_policy',
    title: 'Policy review',
    description: 'Manual review. Some may be false positives from book titles.',
  },
  {
    key: 'merchant_pending',
    title: 'Pending review',
    description: 'Waiting on Google review. No action needed yet.',
  },
];

const MerchantGroup: React.FC<{
  group?: SeoIssueGroup;
  title: string;
  description: string;
  onRefresh: () => void;
  refreshing: boolean;
}> = ({ group, title, description, onRefresh, refreshing }) => {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<SeoIssue[]>([]);
  const [meta, setMeta] = useState<{ current_page: number; last_page: number; total: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();
  const batchMutation = useMutation({
    mutationFn: () =>
      seoAgentApi.runMerchantBatch(
        group?.group_key === 'merchant_titles' ? 'titles' : 'images',
        100
      ),
    onSuccess: () => {
      toast.success('Batch proposals created. Review them in Proposals.');
      queryClient.invalidateQueries({ queryKey: ['seo-agent-proposals'] });
      queryClient.invalidateQueries({ queryKey: ['seo-agent-dashboard'] });
    },
    onError: (error: any) =>
      toast.error(error?.response?.data?.message || 'Could not create batch proposals'),
  });

  const fetchPage = async (page: number) => {
    setLoading(true);
    try {
      const response = await seoAgentApi.issues({
        page,
        per_page: 10,
        status: 'open',
        group: group?.group_key,
      });
      setPreview(response.data);
      setMeta(response.meta as { current_page: number; last_page: number; total: number });
      setOpen(true);
    } catch {
      toast.error('Could not load issue preview');
    } finally {
      setLoading(false);
    }
  };

  const load = () => {
    if (open) {
      setOpen(false);
      return;
    }
    void fetchPage(1);
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 p-5">
        <div>
          <h2 className="font-semibold text-gray-900">{title}</h2>
          <p className="mt-0.5 text-sm text-gray-500">{description}</p>
          <p className="mt-2 text-sm text-gray-700">
            {group ? (
              <>
                <span className="font-semibold">{group.products}</span> products ·{' '}
                <span className="font-semibold">{group.issues}</span> issues
              </>
            ) : (
              'No open issues'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {group && (
            <button
              type="button"
              onClick={load}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              Preview
            </button>
          )}
          {(group?.group_key === 'merchant_titles' || group?.group_key === 'merchant_images') && (
            <button
              type="button"
              onClick={() => batchMutation.mutate()}
              disabled={batchMutation.isPending}
              className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700 disabled:opacity-50"
            >
              {batchMutation.isPending ? 'Preparing…' : 'Prepare fix batch'}
            </button>
          )}
          <a
            href={seoAgentApi.exportIssuesUrl({ source: 'merchant', group: group?.group_key })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </a>
        </div>
      </div>

      {open && (
        <div className="border-t border-gray-100">
          {loading ? (
            <div className="flex justify-center py-6">
              <LoadingSpinner />
            </div>
          ) : preview.length === 0 ? (
            <p className="px-4 py-5 text-sm text-gray-500">No open issues in this group.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-2 text-xs text-gray-500">
                <span>
                  Showing {preview.length} of {meta?.total ?? group?.issues ?? preview.length} issues
                </span>
                {meta && meta.last_page > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void fetchPage(meta.current_page - 1)}
                      disabled={loading || meta.current_page <= 1}
                      className="inline-flex items-center gap-1 rounded border border-gray-300 px-2 py-1 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Previous
                    </button>
                    <span>
                      Page {meta.current_page} of {meta.last_page}
                    </span>
                    <button
                      type="button"
                      onClick={() => void fetchPage(meta.current_page + 1)}
                      disabled={loading || meta.current_page >= meta.last_page}
                      className="inline-flex items-center gap-1 rounded border border-gray-300 px-2 py-1 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100 text-sm">
                  <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-4 py-2 font-medium">Book</th>
                      <th className="px-4 py-2 font-medium">What Google flagged</th>
                      <th className="px-4 py-2 font-medium">Where it appears</th>
                      <th className="px-4 py-2 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {preview.map((issue) => {
                      const product = issue.product;
                      const detail = (issue.evidence_json as Record<string, unknown> | null)?.detail as string | undefined;
                      const destination = destinationLabel(issue);
                      const dimensions = product?.image_width && product?.image_height
                        ? `${product.image_width} × ${product.image_height} px`
                        : null;
                      return (
                        <tr key={issue.id} className="align-top">
                          <td className="px-4 py-3">
                            <div className="flex items-start gap-3">
                              {product?.image_url ? (
                                <img
                                  src={product.image_url}
                                  alt=""
                                  className="h-14 w-10 shrink-0 rounded border border-gray-200 object-cover"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded border border-dashed border-gray-300 text-[10px] text-gray-400">
                                  No image
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-medium text-gray-900">
                                  {product?.name || modelName(issue) || 'Unknown product'}
                                </p>
                                <p className="mt-0.5 text-xs text-gray-500">
                                  Product #{issue.entity_id ?? '—'}
                                  {product?.is_active === false ? ' · Inactive' : ''}
                                </p>
                                {dimensions && (
                                  <p className="mt-0.5 text-xs text-gray-500">Current image: {dimensions}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="max-w-xs px-4 py-3">
                            <p className="font-medium text-gray-800">{issue.issue_label || issue.type}</p>
                            <p className="mt-0.5 text-xs text-gray-500">{detail || 'No detail provided'}</p>
                            <p className="mt-1 font-mono text-[10px] text-gray-400">{issue.type}</p>
                          </td>
                          <td className="max-w-[10rem] px-4 py-3 text-xs text-gray-600">
                            {destination ? <span className="capitalize">{destination.toLowerCase()}</span> : 'Google Merchant Center'}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {product?.edit_url && (
                              <a
                                href={product.edit_url}
                                className="inline-flex items-center gap-1 font-medium text-primary-700 hover:underline"
                              >
                                Edit product <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

const Merchant: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['seo-agent-issue-groups', 'merchant'],
    queryFn: () => seoAgentApi.issueGroups('merchant'),
  });

  const refreshMutation = useMutation({
    mutationFn: seoAgentApi.runMerchantDiagnostics,
    onSuccess: () => {
      toast.success('Merchant data refreshed');
      queryClient.invalidateQueries({ queryKey: ['seo-agent-issue-groups'] });
      queryClient.invalidateQueries({ queryKey: ['seo-agent-dashboard'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Refresh failed'),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
        <div className="flex items-center gap-2 font-medium">
          <AlertTriangle className="h-5 w-5" />
          Could not load Merchant Center data.
        </div>
        <p className="mt-2 text-sm">{(error as Error)?.message}</p>
      </div>
    );
  }

  const byKey = new Map(data.map((group) => [group.group_key, group]));
  const latestCheck = data.reduce<string | null>((latest, group) => {
    if (!group.last_seen) return latest;
    return !latest || new Date(group.last_seen) > new Date(latest) ? group.last_seen : latest;
  }, null);
  const daysOld = latestCheck
    ? Math.floor((Date.now() - new Date(latestCheck).getTime()) / 86_400_000)
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Store className="h-6 w-6 text-primary-600" />
            <h1 className="text-2xl font-semibold text-gray-900">Google Shopping issues</h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Product eligibility issues. Policy and account issues are manual review, never auto-applied.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refreshMutation.mutate()}
          disabled={refreshMutation.isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${refreshMutation.isPending ? 'animate-spin' : ''}`} />
          {refreshMutation.isPending ? 'Refreshing…' : 'Refresh Merchant data'}
        </button>
      </div>

      {latestCheck && daysOld !== null && daysOld >= 7 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            This data was last checked on {new Date(latestCheck).toLocaleDateString()} ({daysOld} days ago).
            Refresh Merchant data before acting on these counts.
          </p>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {groups.map((group) => (
          <MerchantGroup
            key={group.key}
            title={group.title}
            description={group.description}
            group={byKey.get(group.key)}
            refreshing={refreshMutation.isPending}
            onRefresh={() => refreshMutation.mutate()}
          />
        ))}
      </div>
    </div>
  );
};

export default Merchant;
