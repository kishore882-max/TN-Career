import { useState } from 'react';
import { Building2, User } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  variant?: 'avatar' | 'banner';
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  variant = 'avatar',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-slate-100 text-slate-500 border border-slate-200 ${className}`}
      >
        {variant === 'banner' ? (
          <div className="flex flex-col items-center gap-2 p-6 text-center">
            <Building2 className="h-6 w-6 text-slate-400" />
            {fallbackLabel && (
              <span className="text-xs font-medium text-slate-600">{fallbackLabel}</span>
            )}
          </div>
        ) : (
          <User className="h-5 w-5 text-slate-400" />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
