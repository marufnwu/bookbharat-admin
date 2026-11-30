import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, Settings, TrendingUp } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '../../components';
import WorkspaceLayout from './WorkspaceLayout';

const groups = [
  {
    title: 'Settings and connections', icon: Settings,
    links: [
      ['Connections', 'Connect Google and test account access.', '/seo-agent/integrations'],
      ['Automation settings', 'Set schedules, budgets and publishing rules.', '/seo-agent/settings'],
      ['Operator guide', 'Setup and maintenance instructions.', '/seo-agent/docs'],
    ],
  },
  {
    title: 'Troubleshooting', icon: ClipboardList,
    links: [
      ['Technical dashboard', 'Check runs, data imports and health.', '/seo-agent/advanced/dashboard'],
      ['All issues', 'Inspect reported errors and evidence.', '/seo-agent/issues'],
      ['Google Merchant diagnostics', 'Review listing and advertising restrictions.', '/seo-agent/merchant'],
      ['All proposals', 'Review technical and specialist changes.', '/seo-agent/proposals'],
      ['Change history', 'Review or roll back published changes.', '/seo-agent/changes'],
    ],
  },
  {
    title: 'Research and experiments', icon: TrendingUp,
    links: [
      ['Strategy', 'See the recommendations and supporting evidence.', '/seo-agent/strategy'],
      ['Strategy review', 'Review recommendation quality.', '/seo-agent/strategy-review'],
      ['Experiments and safeguards', 'Manage pilots and rollout rules.', '/seo-agent/cohorts'],
    ],
  },
];

export default function Advanced() {
  return (
    <WorkspaceLayout title="SEO tools" description="Manage integrations, troubleshoot issues, and review experiments.">
      <div className="grid items-start gap-4 lg:grid-cols-3">
        {groups.map(({ title, icon: Icon, links }) => (
          <Card key={title} variant="bordered" className="overflow-hidden">
            <CardHeader className="flex items-center gap-2 px-4">
              <Icon className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              <CardTitle as="h2" className="text-sm">{title}</CardTitle>
            </CardHeader>
            <ul className="divide-y divide-gray-100">
              {links.map(([name, description, url]) => (
                <li key={url}>
                  <Link to={url} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500">
                    <span className="min-w-0"><span className="block text-sm font-medium text-gray-900">{name}</span>
                      <span className="mt-1 block text-xs text-gray-500">{description}</span></span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </WorkspaceLayout>
  );
}
