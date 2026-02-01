import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Folder, Grid3x3, History, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Sidebar() {
  const isDev = process.env.NODE_ENV === 'development';
  const location = useLocation();

  const navigationItems = [
    {
      name: 'Cache Cleaner',
      path: '/',
      icon: Folder,
      shortName: 'Cache'
    },
    {
      name: 'Applications',
      path: '/applications',
      icon: Grid3x3,
      shortName: 'Apps'
    },
    {
      name: 'History',
      path: '/history',
      icon: History,
      shortName: 'History'
    }
  ];

  return (
    <div className="macos-sidebar flex flex-col h-full w-[220px] flex-shrink-0">
      <div className="titlebar flex flex-col items-start gap-3 px-5 pt-16 pb-6 border-b border-[rgb(var(--macos-border))]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 p-2 shadow-lg flex items-center justify-center">
            <img
              src={isDev ? '/resources/icons/satellite.png' : './icons/satellite.png'}
              alt="Nebula"
              className="w-full h-full object-contain brightness-0 invert"
            />
          </div>
          <div className="flex flex-col">
            <h1 className="text-base font-semibold text-[hsl(var(--macos-text-primary))] tracking-tight leading-none">
              Nebula
            </h1>
            <span className="text-xs text-[hsl(var(--macos-text-tertiary))] leading-none mt-0.5">
              Cleaner
            </span>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <div className="space-y-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150",
                  "hover:bg-black/5 dark:hover:bg-white/5",
                  isActive && "bg-[hsl(var(--macos-accent))] text-white hover:bg-[hsl(var(--macos-accent-hover))]",
                  !isActive && "text-[hsl(var(--macos-text-secondary))]"
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{item.name}</span>
              </NavLink>
            );
          })}
        </div>

        <div className="mt-8 pt-8 border-t border-[rgb(var(--macos-border))]">
          <div className="px-3 py-2 rounded-lg bg-black/5 dark:bg-white/5">
            <div className="flex items-center gap-2 mb-2">
              <Trash2 className="w-3.5 h-3.5 text-[hsl(var(--macos-text-tertiary))]" />
              <span className="text-xs font-medium text-[hsl(var(--macos-text-secondary))]">
                Quick Stats
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-xs text-[hsl(var(--macos-text-tertiary))]">Cache Size</span>
                <span className="text-xs font-semibold text-[hsl(var(--macos-text-primary))]">2.3 GB</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-[hsl(var(--macos-text-tertiary))]">Last Clean</span>
                <span className="text-xs font-semibold text-[hsl(var(--macos-text-primary))]">2 days ago</span>
              </div>
            </div>
          </div>
          <p className="mt-3 px-3 text-[10px] text-[hsl(var(--macos-text-tertiary))]">
            By Mochammad Rafi
          </p>
        </div>
      </nav>
    </div>
  );
}
