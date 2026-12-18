import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Banner, Button } from '../../components';

const baseLink = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600';
export const seoButton = `${baseLink} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50`;
export const seoPrimaryButton = `${baseLink} bg-primary-600 text-white hover:bg-primary-700`;
export const readableDate = (value?: string | null) => value && Number.isFinite(Date.parse(value))
  ? new Date(value).toLocaleString() : 'Not checked yet';

export default function WorkspaceLayout({ title, description, actions, children }: {
  title: string; description: string; actions?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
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
    <Link to="/seo-agent/advanced" className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:underline">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Settings & tools
    </Link>
    <Outlet />
  </div>;
}

export function WorkspaceError({ retry }: { retry: () => void }) {
  return <Banner tone="danger" title="We could not load this information."
    action={<Button variant="outline" size="sm" onClick={retry}>Try again</Button>} />;
}
