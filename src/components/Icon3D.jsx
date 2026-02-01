import React from 'react';

const variants = {
  accent: 'from-[hsl(var(--macos-accent))] via-blue-500 to-indigo-600',
  green: 'from-emerald-500 via-green-600 to-teal-700',
  red: 'from-red-500 via-red-600 to-rose-700',
  yellow: 'from-amber-500 via-yellow-600 to-orange-600',
  blue: 'from-blue-500 via-indigo-600 to-blue-700',
};

const sizes = {
  sm: 'w-8 h-8 [&>svg]:h-3.5 [&>svg]:w-3.5 [&>img]:w-full [&>img]:h-full [&>img]:object-contain [&>img]:rounded-lg',
  md: 'w-10 h-10 [&>svg]:h-5 [&>svg]:w-5 [&>img]:w-full [&>img]:h-full [&>img]:object-contain [&>img]:rounded-lg',
  lg: 'w-12 h-12 [&>svg]:h-6 [&>svg]:w-6 [&>img]:w-full [&>img]:h-full [&>img]:object-contain [&>img]:rounded-lg',
  xl: 'w-16 h-16 [&>svg]:h-8 [&>svg]:w-8 [&>img]:w-full [&>img]:h-full [&>img]:object-contain [&>img]:rounded-lg',
  '2xl': 'w-20 h-20 [&>svg]:h-10 [&>svg]:w-10 [&>img]:w-full [&>img]:h-full [&>img]:object-contain [&>img]:rounded-lg',
  '3xl': 'w-24 h-24 [&>svg]:h-12 [&>svg]:w-12 [&>img]:w-full [&>img]:h-full [&>img]:object-contain [&>img]:rounded-lg',
};

export default function Icon3D({ children, variant = 'accent', size = 'md', className = '', style = {} }) {
  const sizeClass = sizes[size] || sizes.md;
  const gradient = variants[variant] || variants.accent;

  return (
    <div
      className={`inline-block ${className}`}
      style={{ perspective: '280px', ...style }}
    >
      <div
        className={`${sizeClass} rounded-2xl overflow-hidden bg-gradient-to-br ${gradient} flex items-center justify-center transition-transform duration-500 [&>svg]:text-white [&>svg]:drop-shadow-sm [&>svg]:flex-shrink-0`}
        style={{
          transform: 'rotateY(-8deg) rotateX(4deg)',
          transformStyle: 'preserve-3d',
          boxShadow: '0 12px 24px -8px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.2)',
        }}
      >
        {children}
      </div>
    </div>
  );
}
