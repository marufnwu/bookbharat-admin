import type { SeoProposal } from '../../types/seoAgent';

const labels: Record<string, string> = {
  meta_title: 'Meta title', meta_description: 'Meta description',
  focus_keyword: 'Main search phrase', meta_keywords: 'Keyword list',
  description: 'Book description',
  alt_text: 'Cover image description', feed_title: 'Google product title',
};
export function reviewFields(proposal: SeoProposal): { field: string; label: string; current: string; proposed: string }[] | null {
  if (proposal.entity_type !== 'product' || proposal.risk === 'needs_data') return null;
  if (proposal.type === 'internal_link') return proposal.internal_link?.anchor && proposal.internal_link.target_name ? [] : null;
  const payload = proposal.payload_json || {};
  let fields: Record<string, unknown>;
  if (['seo_fields', 'feed_fields'].includes(proposal.type)) fields = (payload.fields || {}) as Record<string, unknown>;
  else if (proposal.type === 'title') fields = (payload.fields || { meta_title: payload.meta_title ?? payload.title }) as Record<string, unknown>;
  else if (proposal.type === 'meta') fields = (payload.fields || { meta_description: payload.meta_description ?? payload.description }) as Record<string, unknown>;
  else if (proposal.type === 'content') fields = { description: payload.description };
  else if (proposal.type === 'alt_text') fields = { alt_text: payload.text ?? payload.alt_text };
  else return null;
  const entries = Object.entries(fields);
  if (!entries.length || entries.some(([key, value]) => !labels[key] || typeof value !== 'string')) return null;
  return entries.map(([field, value]) => ({ field, label: labels[field],
    current: String(proposal.current_values?.[field] ?? ''), proposed: value as string }));
}

// Plain text preview: never execute proposal HTML in the review screen.
export const previewText = (value: string) => value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
