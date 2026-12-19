import React, { useMemo } from 'react';
import { brandLogoUrl } from './DivyaJyotiBrandLogo';
import { generateQrSvgData } from '../../core/qr/offlineQrGenerator';

interface QrProps {
  value: string;
  size?: number;
  caption?: string;
  className?: string;
}

export const OfflineQrBadge: React.FC<QrProps> = ({ value, size = 46, caption, className = '' }) => {
  const qr = useMemo(() => (value ? generateQrSvgData(value, 2) : null), [value]);
  if (!qr || qr.moduleCount === 0) return null;

  return (
    <div
      data-testid="offline-qr-badge"
      className={`inline-flex flex-col items-center justify-center rounded-md border border-slate-300 bg-white p-0.5 shrink-0 ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
        shapeRendering="crispEdges"
        aria-label="Scan QR Code"
        style={{ display: 'block', background: '#ffffff' }}
      >
        <rect width={qr.viewBoxSize} height={qr.viewBoxSize} fill="#ffffff" />
        <path d={qr.pathD} fill="#000000" />
      </svg>
      {caption && (
        <span
          style={{
            fontSize: '6px',
            lineHeight: 1.1,
            fontWeight: 800,
            color: '#1e293b',
            marginTop: '1px',
            letterSpacing: '0.02em',
          }}
        >
          {caption}
        </span>
      )}
    </div>
  );
};

interface StampProps {
  language: 'or' | 'hi' | 'en';
  theme?: 'light' | 'dark_bar';
  compact?: boolean;
}

/**
 * Small co-branding seal on Pandit/Acharya and business prints: says the page was made with the app
 * (never that anything is "certified" or "proven").
 */
export const DivyaJyotiCoBrandStamp: React.FC<StampProps> = ({
  language,
  theme = 'light',
  compact = false,
}) => {
  const label =
    language === 'or'
      ? compact
        ? 'ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍‌ରେ ପ୍ରସ୍ତୁତ • Google Play'
        : 'ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍‌ରେ ପ୍ରସ୍ତୁତ • Google Play ରେ ଉପଲବ୍ଧ'
      : language === 'hi'
      ? compact
        ? 'दिव्यज्योति ऐप से बना • Google Play'
        : 'दिव्यज्योति ऐप से बना • Google Play पर उपलब्ध'
      : compact
      ? 'Made with the DivyaJyoti app • Google Play'
      : 'Made with the DivyaJyoti app • Get it on Google Play';

  const isDark = theme === 'dark_bar';

  return (
    <span
      data-testid="divyajyoti-cobrand-stamp"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: isDark ? '1px 6px' : '1px 5px',
        borderRadius: '9999px',
        border: isDark ? '1px solid rgba(253,230,138,0.45)' : '1px solid rgba(180,83,9,0.35)',
        background: isDark ? 'rgba(5,7,56,0.55)' : 'rgba(255,251,235,0.92)',
        color: isDark ? '#fef3c7' : '#78350f',
        fontSize: compact ? '7px' : '7.5px',
        fontWeight: 700,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
      }}
    >
      <img
        src={brandLogoUrl}
        alt="DivyaJyoti"
        width={12}
        height={12}
        style={{
          width: '12px',
          height: '12px',
          borderRadius: '9999px',
          objectFit: 'cover',
          border: '1px solid #f59e0b',
          flexShrink: 0,
        }}
      />
      <span>{label}</span>
    </span>
  );
};
