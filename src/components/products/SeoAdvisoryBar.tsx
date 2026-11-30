import React from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { SeoReport } from '../../utils/seoAdvisories';

export default function SeoAdvisoryBar({ report, onViewSeo }: { report: SeoReport; onViewSeo: () => void }) {
  const next = report.findings.find(finding => finding.severity !== 'info');
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
      <div className="flex min-w-0 items-start gap-2">
        <Search aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
        <div>
          <p className="text-sm font-semibold text-gray-900">Meta</p>
          <p className="mt-0.5 text-xs text-gray-600" aria-live="polite">
            {next?.message ?? (report.findings.length ? 'Optional improvements are available.' : 'No issues found in the available checks.')}
          </p>
        </div>
      </div>
      <button type="button" onClick={onViewSeo} className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-primary-500">
        Review meta details <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
