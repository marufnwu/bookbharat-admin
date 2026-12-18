import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, Settings, TrendingUp } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '../../components';
import WorkspaceLayout from './WorkspaceLayout';

const everyday = [
  ['Connections', 'Connect Google, AI and alert channels.', '/seo-agent/integrations'],
  ['Settings', 'Choose how the agent runs, its budget and daily limits.', '/seo-agent/settings'],
  ['Operator guide', 'Plain-language instructions and troubleshooting.', '/seo-agent/docs'],
] as const;

const advancedGroups = [
  {
    title: 'Health and troubleshooting',
    icon: ClipboardList,
    links: [
      ['System health', 'Check data imports, runs and connection health.', '/seo-agent/advanced/dashboard'],
      ['All issues', 'Inspect every reported error and its evidence.', '/seo-agent/issues'],
      ['Google Shopping issues', 'Review listing and advertising restrictions.', '/seo-agent/merchant'],
      ['Change proposals', 'Review technical and specialist changes.', '/seo-agent/proposals'],
      ['Change history', 'Review or roll back published changes.', '/seo-agent/changes'],
    ],
  },
  {
    title: 'AI recommendations and pilot tests',
    icon: TrendingUp,
    links: [
      ['AI recommendations', 'See what the AI recommends and why.', '/seo-agent/strategy'],
      ['Check AI recommendations', 'Help judge whether AI recommendations are right.', '/seo-agent/strategy-review'],
      ['Pilot tests and safety limits', 'Manage test groups and publishing safety checks.', '/seo-agent/cohorts'],
    ],
  },
] as const;

export default function Advanced() {
  return (
    <WorkspaceLayout
      title="Settings & tools"
      description="Everyday setup and help. Technical tools stay under Advanced so they only appear when you need them."
    >
      <Card variant="bordered" className="overflow-hidden">
        <CardHeader className="flex items-center gap-2 px-4">
          <Settings className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <CardTitle as="h2" className="text-sm">Everyday</CardTitle>
        </CardHeader>
        <ul className="divide-y divide-gray-100">
          {everyday.map(([name, description, url]) => (
            <li key={url}>
              <Link
                to={url}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-gray-900">{name}</span>
                  <span className="mt-1 block text-xs text-gray-500">{description}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <details className="rounded-xl border border-gray-200 bg-white">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-gray-700 hover:text-gray-900">
          Advanced tools for technical troubleshooting
        </summary>
        <div className="grid items-start gap-4 border-t border-gray-100 p-4 lg:grid-cols-2">
          {advancedGroups.map(({ title, icon: Icon, links }) => (
            <div key={title} className="overflow-hidden rounded-lg border border-gray-200">
              <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50 px-4 py-2.5">
                <Icon className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-gray-800">{title}</h2>
              </div>
              <ul className="divide-y divide-gray-100">
                {links.map(([name, description, url]) => (
                  <li key={url}>
                    <Link
                      to={url}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-gray-900">{name}</span>
                        <span className="mt-1 block text-xs text-gray-500">{description}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </WorkspaceLayout>
  );
}
