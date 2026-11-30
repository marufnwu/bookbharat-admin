import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Banner, Button, Card } from '../../components';

const baseLink = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600';
export const seoButton = `${baseLink} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50`;
export const seoPrimaryButton = `${baseLink} bg-primary-600 text-white hover:bg-primary-700`;
export const readableDate = (value?: string | null) => value && Number.isFinite(Date.parse(value))
  ? new Date(value).toLocaleString() : 'Not checked yet';

const sections = [
  { url: '/seo-agent', label: 'Tasks' },
  { url: '/seo-agent/review', label: 'Drafts' },
  { url: '/seo-agent/results', label: 'Results' },
  { url: '/seo-agent/advanced', label: 'Tools' },
];

function WorkspaceNav() {
  const { pathname } = useLocation();
  const current = sections.some(section => section.url === pathname)
    ? pathname : pathname.startsWith('/seo-agent/tasks/') ? '/seo-agent' : '/seo-agent/advanced';
  return (
    <Card variant="bordered">
      <nav aria-label="SEO Agent sections" className="grid grid-cols-4 overflow-hidden rounded-xl sm:flex">
        {sections.map(({ url, label }) => (
          <Link key={url} to={url} aria-current={current === url ? 'page' : undefined}
            className={`border-b-2 px-2 py-3 text-center text-sm font-medium focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 sm:px-5 ${current === url
              ? 'border-primary-600 bg-primary-50 text-primary-700'
              : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
            {label}
          </Link>
        ))}
      </nav>
    </Card>
  );
}

export default function WorkspaceLayout({ title, description, actions, children }: {
  title: string; description: string; actions?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      <WorkspaceNav />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
          <p className="mt-1 text-sm text-gray-500">{description}</p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function WorkspaceToolLayout() {
  return <div className="space-y-5">
    <WorkspaceNav />
    <Link to="/seo-agent/advanced" className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:underline">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All SEO tools
    </Link>
    <Outlet />
  </div>;
}

export function WorkspaceError({ retry }: { retry: () => void }) {
  return <Banner tone="danger" title="We could not load this information."
    action={<Button variant="outline" size="sm" onClick={retry}>Try again</Button>} />;
}
