import React from 'react';
import { Check, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { SeoReport, SeoSeverity, formatCounts } from '../../utils/seoAdvisories';
import { cn } from '../../utils/cn';

interface SeoChecklistProps {
  report: SeoReport;
  onGoToField?: (fieldId: string) => void;
}

const SEVERITY_ICON: Record<SeoSeverity, React.ReactNode> = {
  high: <AlertTriangle className="h-4 w-4 text-error-600" aria-hidden="true" />,
  medium: <AlertCircle className="h-4 w-4 text-warning-600" aria-hidden="true" />,
  info: <Info className="h-4 w-4 text-gray-500" aria-hidden="true" />,
};

const SEVERITY_ROW: Record<SeoSeverity, string> = {
  high: 'bg-error-50',
  medium: 'bg-warning-50',
  info: 'bg-gray-50',
};

/**
 * Severity-ranked advisory list for the SEO tab.
 *
 * This was a pass/fail checklist driven by the removed /100 scorer. It now
 * renders the same findings as `SeoAdvisoryPanel`, grouped so an editor can
 * work top-down.
 *
 * The previous version also carried `FORMAT_TIPS` offering "for better SEO"
 * advice that no source supports; it has been dropped rather than reworded,
 * because a format note is not a search rule.
 */
const SeoChecklist: React.FC<SeoChecklistProps> = ({ report, onGoToField }) => {
  const { findings, passed, total } = report;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-gray-900">SEO advisories</h4>
        <span className="text-xs text-gray-500" aria-live="polite">
          {formatCounts(report)} · {passed}/{total} passed
        </span>
      </div>

      {findings.length === 0 ? (
        <div className="flex items-start gap-2 rounded-lg bg-success-50 px-3 py-2 text-sm">
          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-success-600" aria-hidden="true" />
          <p className="text-success-800">
            Nothing obvious is missing. This is not a prediction of where the page will rank.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {findings.map((finding) => (
            <div
              key={finding.id}
              className={cn('flex items-start gap-2 rounded-lg px-3 py-2 text-sm', SEVERITY_ROW[finding.severity])}
            >
              <span className="mt-0.5 flex-shrink-0">{SEVERITY_ICON[finding.severity]}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900">{finding.message}</p>
                {finding.detail && <p className="mt-0.5 text-xs text-gray-600">{finding.detail}</p>}
                {onGoToField && (
                  <button
                    type="button"
                    onClick={() => onGoToField(finding.fieldId)}
                    className="mt-1 text-xs font-medium text-primary-600 underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1"
                  >
                    Go to field
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SeoChecklist;
