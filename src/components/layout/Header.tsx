import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Transition } from '@headlessui/react';
import {
  Menu as MenuIcon,
  Search,
  Bell,
  ChevronDown,
  Settings,
  User,
  LogOut,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { NotificationBell } from '../NotificationBell';

interface BreadcrumbItem {
  name: string;
  href?: string;
}

interface HeaderProps {
  onMenuClick: () => void;
  menuOpen?: boolean;
  onToggleSidebar?: () => void;
  sidebarCollapsed?: boolean;
  userName?: string;
  onLogout: () => void;
  /** Opens the ⌘K command palette. */
  onOpenCommandPalette?: () => void;
  className?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onMenuClick,
  menuOpen = false,
  onToggleSidebar,
  sidebarCollapsed = false,
  userName = 'Admin',
  onLogout,
  onOpenCommandPalette,
  className,
}) => {
  const location = useLocation();

  // Generate breadcrumbs from current path
  const breadcrumbs = React.useMemo(() => {
    const pathParts = location.pathname.split('/').filter(Boolean);
    const items: BreadcrumbItem[] = [];

    const seoLabels: Record<string, string> = {
      '/seo-agent': 'SEO Agent',
      '/seo-agent/review': 'Review',
      '/seo-agent/results': 'Results',
      '/seo-agent/advanced': 'Settings & tools',
      '/seo-agent/advanced/dashboard': 'System health',
      '/seo-agent/issues': 'All issues',
      '/seo-agent/merchant': 'Google Shopping issues',
      '/seo-agent/proposals': 'Change proposals',
      '/seo-agent/changes': 'Change history',
      '/seo-agent/strategy': 'AI recommendations',
      '/seo-agent/strategy-review': 'Check AI recommendations',
      '/seo-agent/cohorts': 'Pilot tests and safety limits',
      '/seo-agent/integrations': 'Connections',
      '/seo-agent/settings': 'SEO agent settings',
      '/seo-agent/docs': 'Operator guide',
    };

    pathParts.forEach((part, index) => {
      const path = '/' + pathParts.slice(0, index + 1).join('/');
      const name = seoLabels[path] || part
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      items.push({ name, href: path === '/seo-agent/tasks' ? '/seo-agent' : path });
    });

    return items;
  }, [location.pathname]);

  return (
    <header
      className={cn(
        'h-16 bg-white border-b border-gray-200 flex items-center px-4 lg:px-6 flex-shrink-0',
        className
      )}
    >
      {/* Left section */}
      <div className="flex items-center gap-4 flex-1">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
          className="lg:hidden p-2 -ml-2 text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
        >
          <MenuIcon className="w-6 h-6" />
        </button>

        {/* Desktop sidebar toggle */}
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="hidden lg:flex p-2 -ml-2 text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-5 h-5" />
            ) : (
              <PanelLeftClose className="w-5 h-5" />
            )}
          </button>
        )}

        {/* Breadcrumbs */}
        <nav className="hidden sm:flex items-center text-sm">
          <Link
            to="/dashboard"
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            Home
          </Link>
          {breadcrumbs.map((item, index) => (
            <React.Fragment key={index}>
              <ChevronRight className="w-4 h-4 mx-2 text-gray-400" />
              {item.href && index < breadcrumbs.length - 1 ? (
                <Link
                  to={item.href}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  {item.name}
                </Link>
              ) : (
                <span className="font-medium text-gray-900">{item.name}</span>
              )}
            </React.Fragment>
          ))}
        </nav>

        {/* Mobile page title */}
        <h1 className="sm:hidden text-lg font-semibold text-gray-900 truncate">
          {breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1].name : 'Dashboard'}
        </h1>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2">
        {/* Command palette trigger — clicking or focusing opens ⌘K */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="hidden md:flex items-center gap-2 w-64 h-10 px-3 text-sm bg-gray-50
                     border border-gray-200 rounded-lg text-gray-400
                     hover:bg-white hover:border-gray-300 hover:shadow-sm
                     focus:outline-none focus:ring-2 focus:ring-primary-500/30
                     transition-all duration-200"
          aria-label="Open command palette"
        >
          <Search className="h-4 w-4 flex-shrink-0" />
          <span className="flex-1 text-left">Search or jump to…</span>
          <kbd className="hidden shrink-0 items-center gap-0.5 rounded border border-gray-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-gray-400 lg:flex">
            <span>⌘</span>K
          </kbd>
        </button>

        {/* Command palette trigger - Mobile */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="md:hidden p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
          aria-label="Open command palette"
        >
          <Search className="w-5 h-5" />
        </button>

        {/* Notifications */}
        <NotificationBell />

        {/* Profile dropdown */}
        <Menu as="div" className="relative ml-2">
          <Menu.Button className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-50 transition-colors">
            <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
              <span className="text-sm font-medium text-primary-700">
                {userName.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="hidden lg:block text-left">
              <p className="text-sm font-medium text-gray-900">{userName}</p>
            </div>
            <ChevronDown className="hidden lg:block w-4 h-4 text-gray-400" />
          </Menu.Button>

          <Transition
            enter="transition ease-out duration-100"
            enterFrom="transform opacity-0 scale-95"
            enterTo="transform opacity-100 scale-100"
            leave="transition ease-in duration-75"
            leaveFrom="transform opacity-100 scale-100"
            leaveTo="transform opacity-0 scale-95"
          >
            <Menu.Items className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-2 focus:outline-none z-50">
              <div className="px-3 py-2 border-b border-gray-100 lg:hidden">
                <p className="text-sm font-medium text-gray-900">{userName}</p>
              </div>

              <Menu.Item>
                {({ active }) => (
                  <Link
                    to="/profile"
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 text-sm',
                      active ? 'bg-gray-50 text-gray-900' : 'text-gray-600'
                    )}
                  >
                    <User className="w-4 h-4" />
                    Your Profile
                  </Link>
                )}
              </Menu.Item>

              <Menu.Item>
                {({ active }) => (
                  <Link
                    to="/settings"
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 text-sm',
                      active ? 'bg-gray-50 text-gray-900' : 'text-gray-600'
                    )}
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </Link>
                )}
              </Menu.Item>

              <div className="border-t border-gray-100 my-1"></div>

              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={onLogout}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 text-sm w-full text-left',
                      active ? 'bg-gray-50 text-error-600' : 'text-error-600'
                    )}
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                )}
              </Menu.Item>
            </Menu.Items>
          </Transition>
        </Menu>
      </div>
    </header>
  );
};

export default Header;