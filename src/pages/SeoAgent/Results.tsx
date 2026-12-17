import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { seoAgentApi } from '../../api/seoAgent';
import { Banner, Button, Card, CardHeader, CardContent, CardTitle, LoadingSpinner, StatCard } from '../../components';
import { toast } from '../../utils/toast';
import WorkspaceLayout, { seoButton, WorkspaceError } from './WorkspaceLayout';

export default function Results() {
  const queryClient = useQueryClient();
  const measurement = useQuery({ queryKey: ['seo-manager-measurement'], queryFn: () => seoAgentApi.cohortMeasurement(28) });
  const pilot = useMutation({ mutationFn: () => seoAgentApi.preparePilot() });
  const workspace = useQuery({ queryKey: ['seo-workspace', 'results'], queryFn: () => seoAgentApi.workspace() });
  const report = useQuery({ queryKey: ['seo-agent-weekly-report', 28], queryFn: () => seoAgentApi.weeklyReport(28) });
  const refreshSearch = useMutation({
    mutationFn: seoAgentApi.runSearchSnapshots,
    onSuccess: () => {
      toast.success('Search data refreshed');
      queryClient.invalidateQueries({ queryKey: ['seo-agent-weekly-report'] });
      queryClient.invalidateQueries({ queryKey: ['seo-workspace'] });
      queryClient.invalidateQueries({ queryKey: ['seo-manager-measurement'] });
    },
    onError: (error: any) => toast.error(error?.response?.data?.message || 'Could not refresh search data'),
  });
  return <WorkspaceLayout title="SEO results" description="See Google Search performance, completed fixes, and results from reviewed changes."
    actions={<Link to="/seo-agent/changes" className={seoButton}>Change history</Link>}>
    {workspace.isLoading ? <LoadingSpinner /> : workspace.isError || !workspace.data ? <WorkspaceError retry={() => workspace.refetch()} /> :
      <div className="grid grid-cols-3 gap-2 sm:gap-4" aria-label="Progress on SEO checks">
        <StatCard className="min-w-0 p-3 sm:p-6" title="Resolved" value={workspace.data.results.resolved} />
        <StatCard className="min-w-0 p-3 sm:p-6" title="Pending check" value={workspace.data.results.waiting_verification} />
        <StatCard className="min-w-0 p-3 sm:p-6" title="Needs review" value={workspace.data.results.needs_review} />
      </div>}
    <Card variant="bordered">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle as="h2">Google Search performance</CardTitle>
          <Button variant="outline" size="sm" loading={refreshSearch.isPending} onClick={() => refreshSearch.mutate()}>
            {refreshSearch.isPending ? 'Refreshing search data…' : 'Refresh search data'}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-4 sm:p-5">
      {report.isLoading ? <LoadingSpinner /> : report.isError || !report.data ? <WorkspaceError retry={() => report.refetch()} /> : <>
        <p className="mt-2 text-sm text-gray-500">{report.data.from} to {report.data.to}. Newer Google data may still be incomplete.</p>
        {workspace.data?.results.last_search_date && (
          <p className="mt-1 text-xs text-gray-500">
            Last successful search import: {new Date(workspace.data.results.last_search_date).toLocaleString()}.
          </p>
        )}
        {!report.data.data_quality.has_query_data ? <Banner className="mt-3" tone="neutral" title="Search performance has not been imported for this period" description={`${report.data.data_quality.note || 'Use Refresh search data to import Search Console data.'}${workspace.data?.checks.search?.created_at ? ` Last successful check: ${new Date(workspace.data.checks.search.created_at).toLocaleString()}.` : ' No search data import has succeeded yet.'}`} /> : <dl className="mt-5 grid gap-5 sm:grid-cols-3">
          {[
            ['non_brand_clicks', 'Clicks from non-brand searches'],
            ['non_brand_impressions', 'Appearances in non-brand searches'],
            ['average_position', 'Average search position'],
          ].map(([key, label]) => {
            const metric = report.data!.metrics[key as 'non_brand_clicks' | 'non_brand_impressions' | 'average_position'];
            return <div key={key}><dt className="text-sm text-gray-600">{label}</dt><dd className="mt-1 text-3xl font-semibold text-gray-900">{metric.available && metric.value !== null ? metric.value.toLocaleString(undefined, { maximumFractionDigits: key === 'average_position' ? 2 : 0 }) : 'Not available'}</dd><p className="mt-2 text-xs leading-5 text-gray-500">{metric.previous != null ? `Previous period: ${metric.previous.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : 'No comparable previous period'}{key === 'average_position' ? '. Lower is generally better.' : ''}</p></div>;
          })}
        </dl>}
        <p className="mt-5 text-sm leading-6 text-gray-500">Non-brand searches exclude your store name. Google may omit some queries.</p>
      </>}
      </CardContent>
    </Card>
    <Card variant="bordered">
      <CardHeader><CardTitle as="h2">Impact of reviewed changes</CardTitle></CardHeader>
      <CardContent className="p-4 sm:p-5">
      <p className="mt-2 text-sm leading-6 text-gray-600">Comparison over 28 days. The result stays inconclusive until there is enough traffic and a valid group of unchanged pages.</p>
      {measurement.isLoading ? <LoadingSpinner /> : measurement.isError ? <WorkspaceError retry={() => measurement.refetch()} /> : !measurement.data?.cohorts.length ? <p className="mt-4 text-sm text-gray-600">No changes have a measurement report yet. Approved changes must receive a baseline before results can be assessed.</p> : <div className="mt-4 space-y-3">{measurement.data.cohorts.map((row, index) => <article key={index} className="rounded-lg border p-4"><h3 className="font-medium">{row.change_type.replace(/_/g, ' ')} / {row.page_type.replace(/_/g, ' ')}</h3><p className="mt-2 font-semibold">{({ improved: 'Evidence of higher search click rate', worse: 'Evidence of lower search click rate', neutral: 'No clear difference detected', insufficient_data: 'Inconclusive: more time, traffic or valid controls needed' })[row.verdict_corrected || row.verdict]}</p><p className="mt-2 text-sm text-gray-600">{row.members} measured changes. {row.measurement_note || 'Search click rate compared with unchanged pages.'}</p>
      {row.organic_outcome && <div className="mt-3 text-sm text-gray-600">
        <p className="font-medium">Observed purchases after product views</p>
        <p>{row.organic_outcome.treated.available && row.organic_outcome.treated.orders > 0
          ? `${row.organic_outcome.treated.orders} matching paid orders, ${row.organic_outcome.treated.revenue.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })} in linked merchandise`
          : row.organic_outcome.treated.reason || 'Purchase data is unavailable for this window.'}</p>
        <p>Includes all traffic sources and linked guest orders.</p>
      </div>}</article>)}</div>}
      </CardContent>
    </Card>
    <details className="rounded-xl border border-gray-200 bg-white p-4">
      <summary className="cursor-pointer font-semibold text-gray-900">Prepare a pilot</summary>
      <p className="mt-2 text-sm leading-6 text-gray-600">Create a draft list of up to 20 books for an administrator to review. This does not publish changes.</p>
      <Button variant="outline" className="mt-3" loading={pilot.isPending} onClick={() => pilot.mutate()}>{pilot.isPending ? 'Preparing...' : 'Prepare pilot list'}</Button>
      {pilot.isError && <p className="mt-3 text-sm text-red-700">The pilot could not be prepared. Try again or ask your administrator to check imported search data.</p>}
      {pilot.isSuccess && (pilot.data ? <div className="mt-4"><p className="text-sm font-medium">Draft saved: {pilot.data.name}. No content has been generated or published.</p><ol className="mt-3 space-y-2 text-sm">{pilot.data.members.map(member => <li key={member.entity_id}><Link className="text-primary-700 underline" to={`/products/${member.entity_id}/edit?from=seo`}>{member.product_name || `Product ${member.entity_id}`}</Link></li>)}</ol><Link className={`${seoButton} mt-3`} to="/seo-agent/cohorts">Review pilot scope</Link></div> : <p className="mt-3 text-sm text-amber-800">No eligible books with enough imported search demand yet. Keep fixing product issues and ask your administrator to check search imports.</p>)}
    </details>
  </WorkspaceLayout>;
}
