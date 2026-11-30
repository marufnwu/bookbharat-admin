import React, { useState } from 'react';
import Modal from '../Modal';
import { aiTasksApi } from '../../api/aiTasks';
import { stripHtml } from '../../utils/storefrontSearchPreview';
import type { SeoOptimizationOutput } from '../../types/ai';

const fields = [
  { key: 'meta_title', output: 'improved_meta_title', label: 'Meta title', max: 255 },
  { key: 'meta_description', output: 'improved_meta_description', label: 'Meta description', max: 500 },
  { key: 'short_description', output: 'improved_short_description', label: 'Short book summary', max: 500 },
  { key: 'description', output: 'improved_description', label: 'Book description', max: Infinity },
] as const;

export type DraftField = typeof fields[number]['key'];
type DraftInput = Partial<Record<DraftField | 'name' | 'author' | 'language' | 'format' | 'isbn', string>>;

export default function AiSeoSidebar({ isOpen, onClose, formData, categoryName = '', onApplyField, requestedField }: {
  isOpen: boolean;
  onClose: () => void;
  formData: DraftInput;
  categoryName?: string;
  requestedField?: DraftField;
  onApplyField: (field: DraftField, value: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<SeoOptimizationOutput | null>(null);
  const [error, setError] = useState('');
  const [checked, setChecked] = useState<Partial<Record<DraftField, boolean>>>({});
  const [applied, setApplied] = useState<Partial<Record<DraftField, boolean>>>({});
  const source = stripHtml(formData.short_description) || stripHtml(formData.description);

  async function generate() {
    setLoading(true);
    setDraft(null);
    setError('');
    setChecked({});
    setApplied({});
    try {
      const result = await aiTasksApi.seoOptimize({
        name: formData.name || '',
        author: formData.author || '',
        category: categoryName,
        language: formData.language || 'English',
        format: formData.format || '',
        isbn: formData.isbn || '',
        description: stripHtml(formData.description),
        short_description: stripHtml(formData.short_description),
        meta_title: formData.meta_title || '',
        meta_description: formData.meta_description || '',
        meta_keywords: '',
        focus_keyword: '',
        slug: '',
        mode: 'single',
        requested_field: requestedField,
      });
      if (result.success && result.data) setDraft(result.data);
      else setError('Drafts could not be prepared. Try again.');
    } catch {
      setError('Drafts could not be prepared. Try again.');
    } finally {
      setLoading(false);
    }
  }

  const requestedLabel = fields.find(field => field.key === requestedField)?.label.toLowerCase();
  const suggestions = fields.flatMap(field => {
    if (requestedField && field.key !== requestedField) return [];
    const original = stripHtml(formData[field.key]);
    const proposed = stripHtml(draft?.[field.output]);
    const isBookCopy = field.key === 'short_description' || field.key === 'description';
    return proposed && (proposed !== original || applied[field.key]) && (!isBookCopy || source)
      ? [{ ...field, original, proposed }] : [];
  });

  return (
    <Modal open={isOpen} onClose={onClose} title={requestedLabel ? `Draft a ${requestedLabel}` : 'Draft wording with AI'} size="lg"
      description="Check each draft against the book or publisher. Add only the wording you want to use.">
      <div className="space-y-4">
        {!source && <p className="text-sm text-gray-600">Enter a verified summary in the product form to get drafts for the book description.</p>}
        {error && <p role="alert" className="text-sm text-error-700">{error}</p>}
        {draft && !suggestions.length && <p className="text-sm text-gray-600">No new wording was returned for these fields.</p>}
        {suggestions.map(({ key, label, original, proposed, max }) => (
          <section key={key} className="space-y-3 border-b border-gray-200 pb-4" aria-label={label}>
            {!requestedField && <h3 className="font-semibold text-gray-900">{label}</h3>}
            <dl className="grid divide-y divide-gray-200 overflow-hidden rounded-md bg-gray-50 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              {[['Current', original || 'Empty'], ['Suggested', proposed]].map(([heading, value]) => (
                <div key={heading} className="min-w-0 p-3">
                  <dt className="text-xs font-medium text-gray-600">{heading}</dt>
                  <dd className="mt-1 whitespace-pre-wrap break-words text-sm">{value}</dd>
                </div>
              ))}
            </dl>
            {proposed.length > max
              ? <p className="text-sm text-error-700">This draft exceeds the field limit of {max} characters.</p>
              : <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-1" checked={!!checked[key]} disabled={!!applied[key]}
                    onChange={event => setChecked(current => ({ ...current, [key]: event.target.checked }))} />
                  I checked this wording against the book or publisher.
                </label>}
            <button type="button" disabled={!checked[key] || !!applied[key] || proposed.length > max}
              onClick={() => {
                // The rich-text editor expects HTML. Encode the reviewed text before inserting it.
                const escaped = proposed.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                onApplyField(key, key === 'description' ? `<p>${escaped}</p>` : proposed);
                setApplied(current => ({ ...current, [key]: true }));
              }}
              className="rounded-md bg-primary-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
              {applied[key] ? 'Added to form' : `Use this ${label.toLowerCase()}`}
            </button>
          </section>
        ))}
        <button type="button" onClick={generate} disabled={loading || !formData.name?.trim()}
          className={draft
            ? 'rounded px-1 py-2 text-sm font-medium text-primary-700 hover:underline disabled:opacity-50'
            : 'rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50'}>
          {loading ? 'Preparing drafts...' : draft ? 'Generate new drafts' : 'Generate drafts'}
        </button>
        {!formData.name?.trim() && <p className="text-sm text-gray-600">Enter a book name first.</p>}
      </div>
    </Modal>
  );
}
