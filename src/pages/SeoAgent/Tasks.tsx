import React, { useDeferredValue, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ChevronDown, ClipboardList, RefreshCw } from 'lucide-react';
import { Banner, Badge, Button, Card, EmptyState, LoadingSpinner, SearchInput, Select, TablePagination } from '../../components';
import { seoAgentApi } from '../../api/seoAgent';
import { toast } from '../../utils/toast';
import type { SeoTaskOwner } from '../../types/seoAgent';
import WorkspaceLayout, { readableDate, seoButton, seoPrimaryButton, WorkspaceError } from './WorkspaceLayout';

const owners: [SeoTaskOwner, string][] = [
  ['product', 'Product team'], ['technical', 'Developer'],
  ['merchant', 'Google account manager'], ['waiting', 'Waiting for Google'],
];

export default function Tasks() {
  const [owner, setOwner] = useState<SeoTaskOwner>('product');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const searchTerm = useDeferredValue(search.trim());
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['seo-workspace', owner, searchTerm, page],
    queryFn: () => seoAgentApi.workspace({ owner, search: searchTerm, page }),
    placeholderData: keepPreviousData,
    refetchInterval: state => ['queued', 'running'].includes(state.state.data?.refresh?.status || '') ? 5000 : 30000,
  });
  const refresh = useMutation({
    mutationFn: (productId?: number) => seoAgentApi.refreshWorkspace(productId),
    onSuccess: () => { toast.success('Check requested'); client.invalidateQueries({ queryKey: ['seo-workspace'] }); },
    onError: () => toast.error('Could not start the check. Ask your administrator to check the background worker.'),
  });
  const data = query.data;
  const status = data?.refresh?.status;
  const checking = refresh.isPending || ['queued', 'running'].includes(status || '');
  const busy = query.isLoading || query.isPlaceholderData;
  const firstCheck = owner === 'product' && !status && !data?.checks.website && !data?.checks.merchant;
  const runChecks = () => refresh.mutate(undefined);
  const latestCheck = data
    ? Object.values(data.checks)
        .filter((check): check is { status: string; created_at: string } => !!check?.created_at)
        .map((check) => check.created_at)
        .sort()
        .at(-1) || null
    : null;
  const staleDays = latestCheck
    ? Math.floor((Date.now() - new Date(latestCheck).getTime()) / 86_400_000)
    : null;

  return (
    <WorkspaceLayout title="SEO tasks" description="Open a task, make the fix, then save and recheck.">
      {data?.pending_reviews ? (
        <Banner tone="info" title={`${data.pending_reviews} ${data.pending_reviews === 1 ? 'draft' : 'drafts'} ready to review`}
          action={<Link className={seoButton} to="/seo-agent/review">Review drafts</Link>} />
      ) : null}
      {latestCheck && staleDays !== null && staleDays >= 7 && (
        <Banner
          tone="warning"
          title={`Task data may be out of date (last checked ${staleDays} days ago)`}
          description={`Last successful check: ${readableDate(latestCheck)}. Some issues may already be fixed or new ones may be missing.`}
          action={<Button variant="outline" onClick={runChecks} loading={checking}>Run checks</Button>}
        />
      )}
      {(status === 'failed' || status === 'incomplete') && <Banner tone="warning" title="Some checks could not finish"
        description="Tasks may be out of date. If the check fails again, ask your administrator to check the Google connections and background worker."
        action={<Button variant="outline" onClick={runChecks}>Retry checks</Button>} />}
      {checking && <p role="status" className="text-sm text-gray-600">{status === 'queued' ? 'Checks are queued.' : 'Checks are running.'} You can keep working.</p>}
      <Card variant="bordered" className="overflow-hidden">
        <div className="grid gap-3 border-b border-gray-200 p-4 sm:grid-cols-[minmax(0,24rem)_minmax(0,16rem)]">
          <SearchInput id="seo-task-search" label="Find a task" placeholder="Search by book or issue"
            value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />
          <Select label="Show tasks for" value={owner} options={owners.map(([key, label]) => ({
            value: key, label: data ? `${label} (${data.counts[key]})` : label,
          }))} onChange={event => { setOwner(event.target.value as SeoTaskOwner); setPage(1); }} />
        </div>
        <div aria-busy={busy}>
          {busy ? <div className="flex justify-center p-8"><LoadingSpinner /></div> :
            query.isError || !data ? <div className="p-4"><WorkspaceError retry={() => query.refetch()} /></div> :
            !data.tasks.length ? <EmptyState icon={<ClipboardList className="h-8 w-8" />}
              title={searchTerm ? 'No matching tasks' : firstCheck ? 'Run your first check' : owner === 'product' ? 'No product tasks to fix' : 'No tasks in this view'}
              description={searchTerm ? 'Try another book name or issue.' : firstCheck ? 'Find product details that need attention.' : undefined}
              action={searchTerm ? <Button variant="outline" onClick={() => { setSearch(''); setPage(1); }}>Clear search</Button>
                : firstCheck ? <Button onClick={runChecks} loading={checking}>Run checks</Button> : undefined} /> :
            <ul className="divide-y divide-gray-100">
              {data.tasks.map(task => (
                <li key={task.id} className="grid gap-x-4 gap-y-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words font-semibold text-gray-900">{task.title}</h2>
                      {task.priority === 'Needs attention' && <Badge variant="warning" size="sm">Needs attention</Badge>}
                    </div>
                    <p className="mt-1 break-words text-sm text-gray-500">{task.product_name}</p>
                    <p className="mt-2 break-words text-sm text-gray-700">{task.action}</p>
                  </div>
                  <div className="flex sm:justify-end">
                    {task.edit_path ? (
                      <Link to={task.edit_path} state={{ seoTask: { title: task.title, action: task.action } }}
                        className={seoPrimaryButton}>Fix product<ArrowRight size={14} aria-hidden="true" /></Link>
                    ) : <Link to={task.detail_path} className={seoButton}>View details</Link>}
                  </div>
                  {task.edit_path && (
                    <details className="group min-w-0 text-sm sm:col-span-2">
                      <summary className="inline-flex cursor-pointer items-center gap-1 rounded py-1 font-medium text-gray-600 hover:text-gray-900">
                        <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden="true" />Task details
                      </summary>
                      <div className="mt-2 space-y-2 rounded-lg bg-gray-50 p-3">
                        <p className="break-words text-gray-700">{task.why}</p>
                        <p className="text-xs text-gray-500">{task.source} &middot; {readableDate(task.last_checked)}</p>
                        <div className="flex flex-wrap items-center gap-3">
                          <Link to={task.detail_path} className="rounded py-2 font-medium text-primary-700 hover:underline">View evidence</Link>
                          {task.product_id !== null && <Button size="sm" variant="ghost" disabled={checking}
                            onClick={() => refresh.mutate(task.product_id ?? undefined)}>Recheck</Button>}
                        </div>
                      </div>
                    </details>
                  )}
                </li>
              ))}
            </ul>}
        </div>
        {!busy && data && <TablePagination page={page} onPageChange={setPage}
          meta={{ current_page: data.page, last_page: data.last_page, total: data.total }} className="rounded-none shadow-none" />}
      </Card>
      {data && <details className="text-sm text-gray-600">
        <summary className="cursor-pointer font-medium">Check status</summary>
        <dl className="mb-3 mt-2 space-y-1">
          {([['merchant', 'Google listings'], ['website', 'Website pages'], ['search', 'Search performance']] as const).map(([key, label]) => {
            const check = data.checks[key];
            return <div key={key} className="flex flex-wrap gap-x-2"><dt>{label}</dt><dd>{readableDate(check?.created_at)}{check?.status === 'failure' ? ' (failed)' : check?.status === 'partial' ? ' (partial)' : ''}</dd></div>;
          })}
        </dl>
        <Button variant="outline" size="sm" loading={checking} leftIcon={<RefreshCw size={16} aria-hidden="true" />}
          onClick={runChecks}>{checking ? 'Checking' : 'Run checks'}</Button>
      </details>}
    </WorkspaceLayout>
  );
}
