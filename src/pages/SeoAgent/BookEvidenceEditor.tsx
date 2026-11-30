import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { seoAgentApi } from '../../api/seoAgent';
import { toast } from '../../utils/toast';
import { seoPrimaryButton, WorkspaceError } from './WorkspaceLayout';
export default function BookEvidenceEditor({ productId }: { productId: number }) {
 const client = useQueryClient();
 const query = useQuery({ queryKey: ['seo-book-evidence', productId], queryFn: () => seoAgentApi.bookEvidence(productId) });
 const [source, setSource] = useState('publisher'); const [url, setUrl] = useState('');
 const [excerpt, setExcerpt] = useState(''); const [confirmed, setConfirmed] = useState(false);
 const save = useMutation({ mutationFn: () => seoAgentApi.saveBookEvidence(productId, { source_type: source, source_url: url, source_excerpt: excerpt, confirmed }),
  onSuccess: () => { toast.success('Book source saved for future drafts.'); setExcerpt(''); setConfirmed(false); client.invalidateQueries({queryKey:['seo-book-evidence',productId]}); client.invalidateQueries({queryKey:['seo-agent-proposals']}); },
  onError: (e: any) => toast.error(e?.response?.data?.message || 'The source could not be saved.') });
 return <details className="mt-5 rounded-lg border border-gray-200 p-4"><summary className="cursor-pointer text-sm font-semibold">Book source for accurate AI drafts</summary>
  {query.isError ? <WorkspaceError retry={() => query.refetch()} /> : <p className="mt-3 text-sm text-gray-600">{query.isLoading ? 'Checking saved source...' : query.data?.verified ? 'Verified source saved. Check it again if the edition or book facts change.' : query.data?.reason || 'Add publisher information or facts you checked in the actual book.'}</p>}
  {query.data?.verified && <blockquote className="mt-3 whitespace-pre-wrap break-words border-l-2 pl-3 text-sm text-gray-700">{query.data.source_excerpt}</blockquote>}
  <form className="mt-4 space-y-3" onSubmit={e => {e.preventDefault(); if (confirmed) save.mutate();}}>
   <label className="block text-sm">Source<select aria-label="Book source type" value={source} onChange={e=>setSource(e.target.value)} className="mt-1 block w-full rounded border p-2"><option value="publisher">Publisher information</option><option value="physical_copy">I checked the physical book</option></select></label>
   <label className="block text-sm">Publisher page link (optional)<input type="url" maxLength={1000} value={url} onChange={e=>setUrl(e.target.value)} className="mt-1 block w-full rounded border p-2" /></label>
   <label className="block text-sm">Verified summary or book facts<textarea required minLength={30} maxLength={8000} rows={4} value={excerpt} onChange={e=>setExcerpt(e.target.value)} className="mt-1 block w-full rounded border p-2" /></label>
   <p className="text-xs leading-5 text-gray-500">Paste only relevant facts or a short summary you can use. Links are saved for reference; AI does not browse them. Search keywords are not evidence about the book.</p>
   <label className="flex gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} />I checked this source against this book and edition.</label>
   <button className={seoPrimaryButton} disabled={!confirmed || excerpt.trim().length<30 || save.isPending}>{save.isPending?'Saving...':'Save verified source'}</button>
  </form>
 </details>;
}
