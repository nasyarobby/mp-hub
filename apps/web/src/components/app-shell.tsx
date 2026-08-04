import { Link, NavLink } from 'react-router-dom';
import {
  FolderIcon,
  UsersIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../lib/auth.js';
import type { ReactNode } from 'react';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b border-black/10 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="text-xl font-semibold tracking-tight">
            MP Hub
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <NavLink to="/" className={navClass}>
              <FolderIcon className="h-4 w-4" />
              Projects
            </NavLink>
            {user?.globalRole === 'admin' && (
              <NavLink to="/admin/users" className={navClass}>
                <UsersIcon className="h-4 w-4" />
                Users
              </NavLink>
            )}
            <span className="text-black/60">{user?.username}</span>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1 rounded-md border border-black/15 px-2 py-1 hover:bg-black/5"
            >
              <ArrowRightOnRectangleIcon className="h-4 w-4" />
              Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

function navClass({ isActive }: { isActive: boolean }): string {
  return [
    'inline-flex items-center gap-1 rounded-md px-2 py-1',
    isActive ? 'bg-black/10 font-medium' : 'hover:bg-black/5',
  ].join(' ');
}
