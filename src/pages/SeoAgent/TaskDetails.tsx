import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ExternalLink, Store } from 'lucide-react';
import BookEvidenceEditor from './BookEvidenceEditor';
import { seoAgentApi } from '../../api/seoAgent';
import { Card, CopyButton, LoadingSpinner } from '../../components';
import WorkspaceLayout, { seoButton, readableDate, WorkspaceError } from './WorkspaceLayout';

const destinationLabels: Record<string, string> = {
  DEMAND_GEN_ADS_DISCOVER_SURFACE: 'Google Demand Gen (Discover and ads)',
  DEMAND_GEN_ADS: 'Google Demand Gen ads',
  FREE_LISTINGS: 'Google Shopping free listings',
  SHOPPING_ADS: 'Google Shopping ads',
};

const formatDestination = (value: string): string =>
  destinationLabels[value] || value.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());

const countryName = (code: string): string => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
};

export default function TaskDetails() {
  const { id } = useParams();
  const query = useQuery({
    queryKey: ['seo-task-detail', id],
    queryFn: () => seoAgentApi.issues({ issue_id: Number(id) }),
  });
  const issue = query.data?.data[0];
  const evidence = (issue?.evidence_json || {}) as Record<string, unknown>;
  const guidance = issue?.guidance;
  const product = issue?.product;
  const destinations = guidance?.destinations?.length
    ? guidance.destinations
    : (typeof evidence.destination === 'string' && evidence.destination ? [evidence.destination] : []);
  const detail = String(evidence.detail || evidence.message || '');
  const countryMatch = detail.match(/Disapproved in:\s*([A-Z]{2})\b/i);
  const countryCode = countryMatch?.[1]?.toUpperCase() || null;
  const reported = countryCode
    ? `Not approved in ${countryName(countryCode)} (${countryCode}).`
    : detail || 'The scheduled check recorded this issue.';

  return (
    <WorkspaceLayout
      title="Task details"
      description="What Google reported, why it matters and the next step for this book."
      actions={<Link to="/seo-agent" className={seoButton}>Back to tasks</Link>}
    >
      {query.isLoading ? (
        <LoadingSpinner />
      ) : query.isError ? (
        <WorkspaceError retry={() => query.refetch()} />
      ) : !issue ? (
        <p>This task could not be found.</p>
      ) : (
        <Card variant="bordered" className="p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {guidance?.owner_label || 'SEO task'}
                {destinations.length > 0 && ` · ${destinations.map(formatDestination).join(', ')}`}
              </p>
              <h2 className="mt-1 break-words text-lg font-semibold text-gray-900">
                {product?.name || String(evidence.title || 'Reported website or product check')}
              </h2>
              <p className="mt-1 text-sm text-gray-500">Last checked: {readableDate(issue.last_seen)}</p>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
              {issue.status === 'fixed' ? 'Resolved' : issue.status === 'deferred' ? 'Waiting for information' : 'Needs attention'}
            </span>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h3 className="text-sm font-semibold text-gray-900">What this means</h3>
              <p className="mt-1 text-sm leading-6 text-gray-700">
                {guidance?.why || 'A scheduled check found something that needs a person to review it.'}
              </p>
              <h3 className="mt-4 text-sm font-semibold text-gray-900">What to do next</h3>
              <p className="mt-1 text-sm leading-6 text-gray-700">
                {guidance?.action || 'Open the product and check the details, or ask the responsible team for help.'}
              </p>
              <p className="mt-3 text-xs text-gray-500">
                A person should handle this. Nothing is changed automatically.
              </p>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-gray-900">What Google reported</h3>
              <p className="mt-1 text-sm leading-6 text-gray-700">{reported}</p>
              {destinations.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Where it appears</p>
                  <p className="mt-0.5 text-sm text-gray-700">{destinations.map(formatDestination).join(', ')}</p>
                </div>
              )}
              {countryCode && (
                <div className="mt-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Country</p>
                  <p className="mt-0.5 text-sm text-gray-700">{countryName(countryCode)} ({countryCode})</p>
                </div>
              )}
              {detail && !countryCode && <p className="mt-3 text-xs text-gray-500">{detail}</p>}
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-gray-200 p-4">
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-gray-500" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-gray-900">Book</h3>
            </div>
            {product ? (
              <div className="mt-3 flex flex-wrap items-start gap-4">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt=""
                    className="h-24 w-16 shrink-0 rounded border border-gray-200 object-cover"
                    loading="lazy"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-medium text-gray-900">{product.name}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    Product #{product.id}
                    {product.image_width && product.image_height
                      ? ` · Cover: ${product.image_width} × ${product.image_height} px`
                      : ''}
                    {!product.is_active ? ' · Inactive' : ''}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Link className={seoButton} to={product.edit_url}>Open product</Link>
                    {product.url && (
                      <a
                        href={product.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline"
                      >
                        View on storefront <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">
                    This task refers to product #{issue.entity_id ?? 'not recorded'}, which is not in the current catalogue.
                  </p>
                  <p className="mt-1 text-xs">
                    Ask the administrator to verify the product list and Google data source. This task cannot edit a product that is not linked.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <CopyButton
              value={[
                `Issue ${issue.id}`,
                product?.name || guidelineTitle(guidance, evidence),
                guidance?.title,
                guidance?.action,
                reported,
              ].filter(Boolean).join('\n')}
              label="Copy issue details"
              variant="inline"
            />
          </div>

          {product && <BookEvidenceEditor productId={product.id} />}

          <details className="mt-6 border-t border-gray-100 pt-4 text-sm">
            <summary className="cursor-pointer font-medium text-gray-600">
              Technical details for the developer or account manager
            </summary>
            <p className="mt-3 break-words text-gray-600">Reference: {issue.id} · {issue.type}</p>
            <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-all rounded bg-gray-50 p-3 text-xs text-gray-700">
              {JSON.stringify(evidence, null, 2)}
            </pre>
          </details>
        </Card>
      )}
    </WorkspaceLayout>
  );
}

function guidelineTitle(
  guidance: { title?: string } | null | undefined,
  evidence: Record<string, unknown>,
): string {
  return String(guidance?.title || evidence.title || 'Reported issue');
}
