import React, { useId } from 'react';
import type { SeoFinding } from '../../utils/seoAdvisories';

export default function SeoAdvisoryPanel({ findings, onGoToField, duplicateCoverage, readOnly, compact }: {
  findings: SeoFinding[];
  onGoToField?: (field: string) => void;
  duplicateCoverage?: boolean;
  readOnly?: boolean;
  compact?: boolean;
}) {
  const headingId = useId();
  const priorities = findings.filter(finding => finding.severity !== 'info');
  const optional = findings.filter(finding => finding.severity === 'info');
  const renderFindings = (findings: SeoFinding[]) => (
    <ul className="divide-y divide-gray-100">
      {findings.map(finding => (
        <li key={finding.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-gray-900">{finding.message}</p>
            {finding.detail && <p className="mt-1 text-xs text-gray-600">{finding.detail}</p>}
          </div>
          {onGoToField && <button type="button" onClick={() => onGoToField(finding.fieldId)} aria-label={`Go to field: ${finding.message}`}
            className="rounded px-1 py-0.5 text-sm font-medium text-primary-700 underline focus-visible:ring-2"
          >Go to field</button>}
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-labelledby={headingId} className={compact ? "" : "rounded-lg border border-gray-200 bg-white px-4 py-3"}>
      <h2 id={headingId} className={compact ? "sr-only" : "text-sm font-semibold text-gray-900"}>{readOnly ? 'What needs attention' : 'What to check before saving'}</h2>
      {priorities.length ? renderFindings(priorities) : <p className="mt-2 text-sm text-gray-600">No priority issues found.</p>}
      {!!optional.length && <details className="mt-3 border-t border-gray-100 pt-3">
        <summary className="cursor-pointer text-sm font-medium text-gray-700">Optional improvements ({optional.length})</summary>
        {renderFindings(optional)}
      </details>}
      <p className="mt-3 text-xs text-gray-600">{duplicateCoverage
        ? 'Duplicate checks compare the most recent 500 products or fewer.'
        : 'Duplicate checks are currently unavailable.'}</p>
    </section>
  );
}
