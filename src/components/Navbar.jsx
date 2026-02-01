import React from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import { Folder, Grid3x3, History } from 'lucide-react';
import Icon3D from './Icon3D';
import { cn } from '@/lib/utils';

export default function Navbar() {
  const isDev = process.env.NODE_ENV === 'development';
  const location = useLocation();
  
  return (
    <nav
      className="titlebar flex-shrink-0 flex justify-between items-center w-full max-w-full pt-10 pb-3 px-3 sm:px-4 bg-[hsl(40,18%,97%)] border-b overflow-x-hidden min-h-[50px]"
    >
      <div className="flex items-center gap-2 min-w-0">
        <img 
          src={isDev ? '/resources/icons/satellite.png' : './icons/satellite.png'} 
          alt="Nebula Logo" 
          className="w-6 h-6 sm:w-8 sm:h-8 flex-shrink-0" 
        />
        <h4 className="text-base sm:text-xl font-bold text-primary break-words">
          Nebula Cleaner
        </h4>
      </div>

      <div className="flex flex-row gap-1 sm:gap-2 flex-shrink-0">
        <Button
          asChild
          variant={location.pathname === '/' ? 'default' : 'ghost'}
          size="sm"
          className="text-xs sm:text-sm transition-all duration-150"
        >
          <RouterLink to="/" className="flex items-center gap-1 sm:gap-2">
            <Icon3D variant="accent" size="sm">
              <Folder strokeWidth={2} />
            </Icon3D>
            <span className="hidden sm:inline">Cache Cleaner</span>
            <span className="sm:hidden">Cache</span>
          </RouterLink>
        </Button>
        <Button
          asChild
          variant={location.pathname === '/applications' ? 'default' : 'ghost'}
          size="sm"
          className="text-xs sm:text-sm transition-all duration-150"
        >
          <RouterLink to="/applications" className="flex items-center gap-1 sm:gap-2">
            <Icon3D variant="accent" size="sm">
              <Grid3x3 strokeWidth={2} />
            </Icon3D>
            <span className="hidden sm:inline">Applications</span>
            <span className="sm:hidden">Apps</span>
          </RouterLink>
        </Button>
        <Button
          asChild
          variant={location.pathname === '/history' ? 'default' : 'ghost'}
          size="sm"
          className="text-xs sm:text-sm transition-all duration-150"
        >
          <RouterLink to="/history" className="flex items-center gap-1 sm:gap-2">
            <Icon3D variant="accent" size="sm">
              <History strokeWidth={2} />
            </Icon3D>
            <span>History</span>
          </RouterLink>
        </Button>
      </div>
    </nav>
  );
}
