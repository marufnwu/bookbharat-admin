import React, { useDeferredValue, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ClipboardList, RefreshCw } from 'lucide-react';
import { Banner, Badge, Button, Card, EmptyState, LoadingSpinner, SearchInput, Select, TablePagination } from '../../components';
import { seoAgentApi } from '../../api/seoAgent';
import { toast } from '../../utils/toast';
import type { SeoTaskOwner } from '../../types/seoAgent';
import WorkspaceLayout, { readableDate, seoPrimaryButton, WorkspaceError } from './WorkspaceLayout';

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

  return (
    <WorkspaceLayout title="SEO tasks" description="Fix product details here. Use the team filter for website and Google account issues."
      actions={<Button variant="outline" loading={checking} leftIcon={<RefreshCw size={16} aria-hidden="true" />}
        onClick={() => refresh.mutate(undefined)}>{checking ? 'Checking' : 'Run checks'}</Button>}>
      {data?.pending_reviews ? (
        <Banner tone="info" title={`${data.pending_reviews} ${data.pending_reviews === 1 ? 'draft' : 'drafts'} ready to review`}
          action={<Link className={seoPrimaryButton} to="/seo-agent/review">Review drafts</Link>} />
      ) : null}
      {(status === 'failed' || status === 'incomplete') && <Banner tone="warning" title="Some checks could not finish"
        description="Tasks may be out of date. Ask your administrator to check the Google connections and background worker." />}
      {checking && <p role="status" className="text-sm text-gray-600">{status === 'queued' ? 'Checks are queued.' : 'Checks are running.'} You can keep working.</p>}
      <Card variant="bordered" className="overflow-hidden">
        <div className="grid gap-3 border-b border-gray-200 p-4 sm:grid-cols-[minmax(0,24rem)_minmax(0,16rem)]">
          <SearchInput id="seo-task-search" label="Find a product or task" placeholder="Search by book or task"
            value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />
          <Select label="Assigned to" value={owner} options={owners.map(([key, label]) => ({
            value: key, label: data ? `${label} (${data.counts[key]})` : label,
          }))} onChange={event => { setOwner(event.target.value as SeoTaskOwner); setPage(1); }} />
        </div>
        <div aria-busy={busy}>
          {busy ? <div className="flex justify-center p-8"><LoadingSpinner /></div> :
            query.isError || !data ? <div className="p-4"><WorkspaceError retry={() => query.refetch()} /></div> :
            !data.tasks.length ? <EmptyState icon={<ClipboardList className="h-8 w-8" />} title="No tasks in this view"
              description={search ? 'Try a different product name or task.' : 'Choose another team to see its tasks.'} /> :
            <ul className="divide-y divide-gray-100">
              {data.tasks.map(task => (
                <li key={task.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words font-semibold text-gray-900">{task.title}</h2>
                      {task.priority === 'Needs attention' && <Badge variant="warning" size="sm">Needs attention</Badge>}
                    </div>
                    <p className="mt-1 break-words text-sm text-gray-500">{task.product_name} · {task.source}</p>
                    <p className="mt-2 break-words text-sm text-gray-700">{task.action}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <Link to={task.detail_path} className="rounded px-2 py-2 text-sm font-medium text-primary-700 hover:underline">Details</Link>
                    {task.edit_path && <Link to={task.edit_path} className={seoPrimaryButton}>Open product<ArrowRight size={14} aria-hidden="true" /></Link>}
                    {task.owner !== 'waiting' && <Button size="sm" variant="ghost" disabled={checking}
                      onClick={() => refresh.mutate(task.product_id ?? undefined)}>Recheck</Button>}
                  </div>
                </li>
              ))}
            </ul>}
        </div>
        {!busy && data && <TablePagination page={page} onPageChange={setPage}
          meta={{ current_page: data.page, last_page: data.last_page, total: data.total }} className="rounded-none shadow-none" />}
      </Card>
      {data && <details className="text-sm text-gray-600">
        <summary className="cursor-pointer font-medium">Last check times</summary>
        <dl className="mt-2 space-y-1">
          {([['merchant', 'Google listings'], ['website', 'Website pages'], ['search', 'Search performance']] as const).map(([key, label]) => {
            const check = data.checks[key];
            return <div key={key} className="flex flex-wrap gap-x-2"><dt>{label}</dt><dd>{readableDate(check?.created_at)}{check?.status === 'failure' ? ' (failed)' : check?.status === 'partial' ? ' (partial)' : ''}</dd></div>;
          })}
        </dl>
      </details>}
    </WorkspaceLayout>
  );
}
