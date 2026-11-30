import React from 'react';
import { Sparkles } from 'lucide-react';
import SeoAdvisoryPanel from './SeoAdvisoryPanel';
import SeoFieldRecommendation from './SeoFieldRecommendation';
import SeoPreviewPanel from './SeoPreviewPanel';
import type { DraftField } from './AiSeoSidebar';
import KeywordChips from './KeywordChips';
import type { SeoReport } from '../../utils/seoAdvisories';

type PreviewInput = React.ComponentProps<typeof SeoPreviewPanel>['formData'];

export default function ProductSearchEditor({
  product, report, onChange, onGoToField, onDraft, duplicateCoverage,
}: {
  product: PreviewInput & { focus_keyword?: string; meta_keywords?: string; canonical_url?: string };
  report: SeoReport;
  onChange: (field: 'meta_title' | 'meta_description' | 'focus_keyword' | 'meta_keywords', value: string) => void;
  onGoToField: (field: string) => void;
  onDraft: (field?: DraftField) => void;
  duplicateCoverage: boolean;
}) {
  const inputClass = 'mt-1.5 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500';
  const catalogueFindings = report.findings.filter(finding =>
    !['meta_title', 'meta_description'].includes(finding.fieldId)
  );
  const priorityCount = catalogueFindings.filter(finding => finding.severity !== 'info').length;

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-lg border border-gray-200">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 sm:px-5">
          <h2 id="search-copy-heading" className="text-sm font-semibold text-gray-900 sm:text-base">Meta details</h2>
          <button type="button" onClick={() => onDraft()} className="inline-flex items-center gap-1.5 rounded px-1 py-1 text-sm font-medium text-primary-700 hover:underline focus-visible:ring-2">
            <Sparkles aria-hidden="true" className="h-4 w-4" /> Draft with AI
          </button>
        </div>
        <div className="grid divide-y divide-gray-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <section className="min-w-0 space-y-5 p-4 sm:p-5" aria-labelledby="search-copy-heading">
            <div>
              <label htmlFor="search-meta-title" className="text-sm font-medium">Meta title</label>
              <input id="search-meta-title" name="meta_title" aria-describedby="seo-field-help-meta_title" maxLength={255} value={product.meta_title || ''}
                onChange={e => onChange('meta_title', e.target.value)} className={inputClass} />
              <SeoFieldRecommendation field="meta_title" report={report} onDraft={() => onDraft('meta_title')} />
            </div>
            <div>
              <label htmlFor="search-meta-description" className="text-sm font-medium">Meta description</label>
              <textarea id="search-meta-description" name="meta_description" aria-describedby="seo-field-help-meta_description" maxLength={500} rows={3} value={product.meta_description || ''}
                onChange={e => onChange('meta_description', e.target.value)} className={inputClass} />
              <SeoFieldRecommendation field="meta_description" report={report} onDraft={() => onDraft('meta_description')} />
            </div>
          </section>
          <SeoPreviewPanel formData={product} embedded />
        </div>
      </div>
      <details className="border-b border-gray-200 pb-3" open={priorityCount > 0}>
        <summary className="cursor-pointer py-1 text-sm font-medium text-gray-800">
          Catalogue checks{priorityCount > 0 && <span className="ml-2 text-xs font-normal text-amber-800">{priorityCount} to review</span>}
        </summary>
        <div className="mt-2">
          <SeoAdvisoryPanel findings={catalogueFindings} onGoToField={onGoToField} duplicateCoverage={duplicateCoverage} compact />
        </div>
      </details>
      <details id="search-advanced" className="pb-2">
        <summary className="cursor-pointer py-1 text-sm font-medium text-gray-700">Advanced catalogue fields</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">Internal focus phrase
            <input name="focus_keyword" maxLength={255} value={product.focus_keyword || ''}
              onChange={e => onChange('focus_keyword', e.target.value)} className={inputClass} />
          </label>
          <div>
            <p className="mb-1 text-sm">Internal keyword list</p>
            <KeywordChips value={product.meta_keywords || ''} onChange={value => onChange('meta_keywords', value)}
              placeholder="Type a keyword and press Enter" />
          </div>
        </div>
        {product.canonical_url && <p className="mt-3 text-sm text-gray-600">The storefront uses this book's own URL. Legacy canonical field: {product.canonical_url}</p>}
      </details>
    </div>
  );
}
