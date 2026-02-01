import React from 'react';
import { Button } from './ui/button';
import { CheckCircle2, ArrowLeft } from 'lucide-react';
import Icon3D from './Icon3D';

export default function Success({ onBack, deletedSize, image3dUrl }) {
  return (
    <div className="w-full max-w-5xl mx-auto py-12">
      <div className="macos-card p-10 text-center bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 dark:from-green-900/20 dark:via-emerald-900/20 dark:to-teal-900/20 border-[hsl(var(--macos-green))]">
        <div className="flex flex-col items-center gap-6 max-w-md mx-auto">
          {image3dUrl ? (
            <div className="inline-block" style={{ perspective: '280px' }}>
              <div
                className="w-24 h-24 rounded-2xl overflow-hidden flex items-center justify-center bg-gradient-to-br from-emerald-500 via-green-600 to-teal-700"
                style={{
                  transform: 'rotateY(10deg) rotateX(-4deg)',
                  transformStyle: 'preserve-3d',
                  boxShadow: '0 14px 28px -10px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.25)',
                }}
              >
                <img src={image3dUrl} alt="" className="w-full h-full object-cover" />
              </div>
            </div>
          ) : (
            <Icon3D variant="green" size="3xl">
              <CheckCircle2 strokeWidth={2.5} />
            </Icon3D>
          )}

          <div className="space-y-2">
            <h2 className="text-3xl font-semibold text-[hsl(var(--macos-text-primary))] tracking-tight">
              All Done!
            </h2>
            <p className="text-sm text-[hsl(var(--macos-text-secondary))]">
              Done. That space is free on your disk now.
            </p>
          </div>

          <div
            className="w-full macos-card p-5 bg-white/80 dark:bg-black/20 backdrop-blur-sm rounded-xl"
            style={{
              transform: 'translateZ(0)',
              boxShadow: '0 4px 14px -4px rgba(0,0,0,0.12)',
            }}
          >
            <p className="text-xs font-medium text-[hsl(var(--macos-text-secondary))] mb-0.5 uppercase tracking-wide">
              Storage freed
            </p>
            <p className="text-3xl font-bold text-[hsl(var(--macos-green))]">
              {deletedSize}
            </p>
          </div>

          <div className="space-y-2 w-full">
            <Button
              onClick={onBack}
              size="lg"
              className="w-full macos-button-primary text-base py-5"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Cache Cleaner
            </Button>
            <p className="text-xs text-[hsl(var(--macos-text-tertiary))]">
              Run another scan whenever you want to free more space.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
