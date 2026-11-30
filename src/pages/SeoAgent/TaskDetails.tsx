import BookEvidenceEditor from './BookEvidenceEditor';
import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { seoAgentApi } from '../../api/seoAgent';
import { Card, CopyButton, LoadingSpinner } from '../../components';
import WorkspaceLayout, { seoButton, readableDate, WorkspaceError } from './WorkspaceLayout';

export default function TaskDetails() {
  const { id } = useParams();
  const query = useQuery({ queryKey: ['seo-task-detail', id], queryFn: () => seoAgentApi.issues({ issue_id: Number(id) }) });
  const issue = query.data?.data[0];
  const evidence = issue?.evidence_json || {};
  return <WorkspaceLayout title="Task details" description="Review the issue and open the product or share the details with the responsible team."
    actions={<Link to="/seo-agent" className={seoButton}>Back to tasks</Link>}>
    {query.isLoading ? <LoadingSpinner /> : query.isError ? <WorkspaceError retry={() => query.refetch()} /> : !issue ? <p>This task could not be found.</p> : <Card variant="bordered" className="p-4 sm:p-5">
      <h2 className="break-words text-lg font-semibold text-gray-900">{String(evidence.title || 'Reported website or product check')}</h2>
      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{String(evidence.detail || evidence.message || 'The scheduled website check recorded this issue. Ask the administrator if the technical details below are unclear.')}</p>
      <dl className="mt-5 space-y-3 text-sm text-gray-600"><div><dt className="font-medium text-gray-800">Last observed</dt><dd>{readableDate(issue.last_seen)}</dd></div><div><dt className="font-medium text-gray-800">Status</dt><dd>{issue.status === 'fixed' ? 'Resolved by a check' : issue.status === 'deferred' ? 'Waiting for review or more information' : 'Needs attention'}</dd></div>{evidence.attribute ? <div><dt className="font-medium text-gray-800">Book detail to check</dt><dd>{String(evidence.attribute)}</dd></div> : null}</dl>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {issue.entity_type === 'product' && !!issue.entity_id && <Link className={seoButton} to={`/products/${issue.entity_id}/edit?from=seo`}>Open product</Link>}
        <CopyButton value={[`Issue ${issue.id}`, evidence.title, issue.url, evidence.detail || evidence.message].filter(Boolean).join('\n')}
          label="Copy issue details" variant="inline" />
      </div>
      {issue.entity_type === 'product' && !!issue.entity_id && <BookEvidenceEditor productId={issue.entity_id} />}
      <details className="mt-6 border-t border-gray-100 pt-4 text-sm"><summary className="cursor-pointer font-medium text-gray-600">Technical information for the developer or account manager</summary><p className="mt-3 break-words text-gray-600">Reference: {issue.id} · {issue.type}</p><pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-all rounded bg-gray-50 p-3 text-xs text-gray-700">{JSON.stringify(evidence, null, 2)}</pre></details>
    </Card>}
  </WorkspaceLayout>;
}
