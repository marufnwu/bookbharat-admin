import React from 'react';
import type { SeoReport } from '../../utils/seoAdvisories';

const fixes: Partial<Record<string, string>> = {
  'title.missing': 'Leave blank to use the book name and author.',
  'title.duplicate': 'This title is reused. Add a verified author, volume, or edition to distinguish it.',
  'title.script_mismatch': 'Keep the book title as printed on the cover. Add a transliteration only if it is useful and accurate.',
  'title.display_truncation': 'Put the book name and distinguishing details first. Remove repeated wording before cutting the actual title.',
  'meta_description.default': 'Leave blank to use the book summary.',
  'description.duplicate': 'This description is reused. Add a verified detail specific to this book.',
  'description.over_house_cap': 'Put the key detail in the first sentence so it appears in the preview. Move extra context to the book description.',
  'description.empty': 'Start with what the book covers, using the physical copy or publisher record. Leave out claims you cannot verify.',
  'short_description.empty': 'Write one or two sentences describing this book. Use the full description for extra details.',
  'isbn.malformed': 'Check the barcode on this edition or the publisher record. Copy the ISBN-13 exactly.',
  'isbn.missing': 'Check the barcode or publisher record before filling this in. Leave it blank if this edition has no ISBN.',
  'images.missing': 'Upload a clear photo of the cover for this edition. Choose it as the primary image if you upload several.',
  'image.alt_missing': 'Describe the visible book cover in a few words, such as the book title and edition. Describe meaningful differences between photos.',
  'slug.invalid': 'Use letters or numbers separated by single hyphens. If this book is already published, arrange a redirect before changing its URL.',
  'canonical.ignored': 'The storefront uses the existing product URL automatically. Check it from the saved product page.',
};

export default function SeoFieldRecommendation({ field, report, onDraft }: { field: string; report: SeoReport; onDraft?: () => void }) {
  const finding = report.findings.find(item => item.fieldId === field && fixes[item.id]);
  const hint = finding ? fixes[finding.id] : undefined;
  const canDraftFix = finding && finding.id !== 'title.missing' && finding.id !== 'meta_description.default';
  return (
    <div id={`seo-field-help-${field}`} className={hint ? 'mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1' : undefined}>
      {hint && <p className={`min-w-0 text-xs leading-5 ${finding && finding.severity !== 'info' ? 'text-amber-800' : 'text-gray-600'}`}>{hint}</p>}
      {canDraftFix && onDraft && (
        <button type="button" className="shrink-0 rounded text-xs font-medium text-primary-700 hover:underline focus-visible:ring-2"
          aria-label={`Draft a fix for ${field.replace(/^meta_/, 'meta ').replace(/_/g, ' ')}`} onClick={onDraft}>
          Draft a fix
        </button>
      )}
    </div>
  );
}
