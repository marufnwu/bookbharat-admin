import React from 'react';
import { storefrontSearchPreview } from '../../utils/storefrontSearchPreview';

export default function SeoPreviewPanel({ formData, embedded }: { embedded?: boolean; formData: Parameters<typeof storefrontSearchPreview>[0] }) {
  const preview = storefrontSearchPreview(formData);
  return (
    <section className={`min-w-0 bg-gray-50 p-4 sm:p-5 ${embedded ? '' : 'rounded-lg border border-gray-200'}`} aria-label="Meta preview">
      <h2 className="text-sm font-semibold text-gray-900">Meta preview</h2>
      <p className="mt-1 text-xs text-gray-600">Estimated appearance. Google may choose different wording.</p>
      <div className="mt-4 break-words">
        <p className="text-xs text-gray-600">bookbharat.com{preview.path}</p>
        <p className="mt-1 text-lg font-medium text-blue-800">{preview.title}</p>
        <p className="mt-1 text-sm text-gray-700">{preview.description || 'Add a book description to preview it here.'}</p>
      </div>
    </section>
  );
}
