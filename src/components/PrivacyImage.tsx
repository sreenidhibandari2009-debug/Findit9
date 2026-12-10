import React, { useState } from 'react';
import { Package, Shield } from 'lucide-react';
import { PrivacyRegion } from '../types';

interface PrivacyImageProps {
  src?: string;
  alt: string;
  privacyShieldActive: boolean;
  redactedRegions?: PrivacyRegion[];
  className?: string;
  badgeText?: string;
}

export const PrivacyImage: React.FC<PrivacyImageProps> = ({
  src,
  alt,
  privacyShieldActive,
  redactedRegions = [],
  className = 'w-full h-48',
  badgeText = 'Privacy Shield active',
}) => {
  const [errored, setErrored] = useState(false);

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 ${className}`}
    >
      {src && !errored ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setErrored(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-slate-400 dark:text-slate-500 bg-gradient-to-br from-slate-100 to-slate-200/70 dark:from-slate-900 dark:to-slate-800">
          <Package className="w-8 h-8" aria-hidden="true" />
          <span className="text-xs font-medium text-center line-clamp-2">{alt}</span>
        </div>
      )}

      {privacyShieldActive && (
        <div
          title={
            redactedRegions.length > 0
              ? `Redacted regions: ${redactedRegions.map((r) => r.label).join(', ')}`
              : 'Personal info shielded before storage'
          }
          className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/85 text-white text-xs backdrop-blur-sm border border-white/10"
        >
          <span className="inline-flex items-center gap-1.5 font-medium truncate">
            <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span className="truncate">{badgeText}</span>
          </span>
          {redactedRegions.length > 0 && (
            <span className="font-mono tabular-nums text-[11px] text-sky-300 shrink-0">
              {redactedRegions.length} blurred
            </span>
          )}
        </div>
      )}
    </div>
  );
};
