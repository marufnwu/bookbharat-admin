import BookEvidenceEditor from './BookEvidenceEditor';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ChevronDown } from 'lucide-react';
import { seoAgentApi } from '../../api/seoAgent';
import { Button, Card, EmptyState, LoadingSpinner, Modal, TablePagination } from '../../components';
import { toast } from '../../utils/toast';
import type { SeoProposal } from '../../types/seoAgent';
import WorkspaceLayout, { seoButton, seoPrimaryButton, WorkspaceError } from './WorkspaceLayout';
import { reviewFields, previewText } from './reviewFields';

export default function Review() {
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [selected, setSelected] = useState<SeoProposal | null>(null);
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve');
  const [feedbackReason, setFeedbackReason] = useState('wrong_fact');
  const [note, setNote] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['seo-agent-proposals', 'manager', page],
    queryFn: () => seoAgentApi.proposals({ status: 'pending', per_page: 10, page }) });
  const save = useMutation({
    mutationFn: async ({ id, action, reviewNote }: { id: number; action: 'approve' | 'reject'; reviewNote: string }) => {
      if (action === 'approve') await seoAgentApi.approveProposal(id, reviewNote);
      else await seoAgentApi.rejectProposal(id, reviewNote, feedbackReason);
    },
    onSuccess: (_, variables) => {
      toast.success(variables.action === 'approve' ? 'Change saved. Search results may take time to update.' : 'Suggestion rejected. The product was not changed.');
      const productId = selected?.entity_id;
      setSelected(null);
      setExpanded(null);
      ['seo-agent-proposals', 'seo-workspace', 'seo-agent-dashboard', 'seo-agent-changes'].forEach(key => client.invalidateQueries({ queryKey: [key] }));
      if (variables.action === 'approve' && productId) seoAgentApi.refreshWorkspace(productId)
        .then(() => client.invalidateQueries({ queryKey: ['seo-workspace'] }))
        .catch(() => toast.error('The change was saved, but the recheck could not start. Open the product task details and select Recheck.'));
    },
    onError: (error: any) => toast.error(error?.response?.data?.message || 'This change could not be saved. Your existing product is unchanged.'),
  });
  const open = (proposal: SeoProposal, action: 'approve' | 'reject') => { setSelected(proposal); setDecision(action); setNote(''); setConfirmed(false); setFeedbackReason('wrong_fact'); };
  return <WorkspaceLayout title="Review drafts" description="Compare the saved and suggested wording, then verify the book facts before publishing.">
    {query.isLoading ? <LoadingSpinner /> : query.isError || !query.data ? <WorkspaceError retry={() => query.refetch()} /> : <>
      <Card variant="bordered" className="overflow-hidden">
        <div className="border-b border-gray-100 px-4 py-3 text-sm font-medium text-gray-700">
          {query.data.meta.total} {query.data.meta.total === 1 ? 'draft' : 'drafts'} to review
        </div>
        {!query.data.data.length && <EmptyState icon={<CheckCircle2 className="h-8 w-8" />}
          title="Nothing waiting for your review" action={<Link to="/seo-agent" className={seoButton}>Back to tasks</Link>} />}
        <div className="divide-y divide-gray-100">{query.data.data.map(proposal => {
          const fields = reviewFields(proposal);
          const isExpanded = expanded === proposal.id;
          const name = proposal.product_name || `Product ${proposal.entity_id}`;
          return <article key={proposal.id}>
            <h2>
              <button type="button" className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
                aria-expanded={isExpanded} aria-controls={`seo-draft-${proposal.id}`}
                onClick={() => setExpanded(isExpanded ? null : proposal.id)}>
                <span className="min-w-0">
                  <span className="block break-words text-sm font-semibold text-gray-900">{name}</span>
                  <span className="mt-1 block text-xs text-gray-500">
                    {proposal.internal_link ? 'Related book link' : fields ? fields.map(field => field.label).join(', ') : 'Needs technical review'}
                  </span>
                </span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-gray-500 ${isExpanded ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </h2>
            <div id={`seo-draft-${proposal.id}`} hidden={!isExpanded} className="border-t border-gray-100 px-4 pb-4">
              {isExpanded && <>
          {proposal.product_facts && Object.keys(proposal.product_facts).length > 0 && <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-gray-50 p-4 text-sm">{Object.entries(proposal.product_facts).map(([key, value]) => <div key={key}><dt className="text-xs text-gray-500">{key}</dt><dd className="break-words text-gray-800">{value}</dd></div>)}</dl>}
          {proposal.internal_link && <p className="mt-4 rounded-lg bg-gray-50 p-4 text-sm leading-6">Add a related-book link to <strong>{proposal.internal_link.target_name}</strong>, using the words <strong>{proposal.internal_link.anchor}</strong>. Destination: <span className="break-all">{proposal.internal_link.target_path}</span>. Verify that the connection helps a reader.</p>}
          {fields?.map(field => <section key={field.field} className="mt-5">
            <h3 className="text-sm font-semibold text-gray-900">{field.label}</h3>
            <div className="mt-2 grid divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200 md:grid-cols-2 md:divide-x md:divide-y-0">
              <div className="min-w-0 p-3"><p className="text-xs font-medium text-gray-500">Current</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{previewText(field.current) || 'Not entered'}</p></div>
              <div className="min-w-0 bg-gray-50 p-3"><p className="text-xs font-medium text-primary-800">Suggested</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-gray-900">{previewText(field.proposed)}</p></div>
            </div>
          </section>)}
          {proposal.entity_type === 'product' && <BookEvidenceEditor productId={proposal.entity_id} />}
          <div className="mt-5 flex flex-wrap gap-2">
            {fields && <><Button onClick={() => open(proposal, 'approve')}>Review and publish</Button>
              <Button variant="outline" onClick={() => open(proposal, 'reject')}>Reject suggestion</Button></>}
            {proposal.entity_type === 'product' && <Link className={seoButton} to={`/products/${proposal.entity_id}/edit?from=seo`}>Edit book details</Link>}
            {!fields && <Link className={seoButton} to="/seo-agent/proposals">Open technical review</Link>}
          </div>
              </>}
            </div>
          </article>;
        })}</div>
        <TablePagination page={page} meta={query.data.meta} onPageChange={value => { setExpanded(null); setPage(value); }} className="rounded-none shadow-none" />
      </Card>
    </>}
    <Modal open={!!selected} showCloseButton={false} onClose={() => { if (!save.isPending) setSelected(null); }} title={decision === 'approve' ? 'Publish this change?' : 'Reject this suggestion?'} description={selected?.product_name || 'Product wording review'}>
      <form onSubmit={e => { e.preventDefault(); if (selected && note.trim() && (decision === 'reject' || confirmed)) save.mutate({ id: selected.id, action: decision, reviewNote: note.trim() }); }} className="space-y-4">
        <p className="text-sm leading-6 text-gray-600">{decision === 'approve' ? 'This replaces the displayed product wording. Verify names, language, edition and every factual claim against the book or publisher information.' : 'The current product wording will stay as it is. Explain what should be different in the next suggestion.'}</p>
        {decision === 'approve' && <label className="flex items-start gap-3 text-sm leading-6 text-gray-800"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} className="mt-1 h-4 w-4" />I checked the wording and book facts and want to publish this change.</label>}
        {decision === 'reject' && <label className="block text-sm font-medium">Main reason<select aria-label="Rejection reason" className="mt-2 block w-full rounded-lg border p-3" value={feedbackReason} onChange={e=>setFeedbackReason(e.target.value)}><option value="wrong_fact">Incorrect or unsupported book facts</option><option value="unnatural_wording">Unnatural wording</option><option value="wrong_intent">Does not match what readers need</option><option value="not_useful">Does not improve the existing text</option><option value="other">Other</option></select></label>}
        <div><label htmlFor="seo-review-note" className="mb-2 block text-sm font-medium text-gray-800">{decision === 'approve' ? 'What did you verify?' : 'Why are you rejecting it?'} (required)</label><textarea id="seo-review-note" required maxLength={1000} rows={3} value={note} onChange={e => setNote(e.target.value)} className="w-full rounded-lg border border-gray-300 p-3 text-sm" /></div>
        <div className="flex flex-wrap justify-end gap-2"><button type="button" className={seoButton} disabled={save.isPending} onClick={() => setSelected(null)}>Cancel</button><button className={seoPrimaryButton} disabled={save.isPending || !note.trim() || (decision === 'approve' && !confirmed)}>{save.isPending ? 'Saving…' : decision === 'approve' ? 'Publish change' : 'Reject suggestion'}</button></div>
      </form>
    </Modal>
  </WorkspaceLayout>;
}
