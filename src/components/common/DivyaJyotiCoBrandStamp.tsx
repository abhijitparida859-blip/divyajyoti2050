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
  if (!qr) return null;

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
 * Subtle, Royal 5% Prestige Co-Branding Seal placed on Pandit/Acharya & Business Prints.
 * Gives 95% spotlight to the Pandit/Shopkeeper while organically promoting DivyaJyoti on Google Play.
 */
export const DivyaJyotiCoBrandStamp: React.FC<StampProps> = ({
  language,
  theme = 'light',
  compact = false,
}) => {
  const label =
    language === 'or'
      ? compact
        ? 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ଇଞ୍ଜିନ୍ ଦ୍ୱାରା ପ୍ରମାଣିତ • Google Play'
        : 'ଶାସ୍ତ୍ରୀୟ ଗଣନା ପ୍ରମାଣିତ: ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ଇଞ୍ଜିନ୍ • Google Play ରେ ଉପଲବ୍ଧ'
      : language === 'hi'
      ? compact
        ? 'दिव्यज्योति वैदिक इंजन द्वारा प्रमाणित • Google Play'
        : 'शास्त्रीय गणना प्रमाणित: दिव्यज्योति वैदिक इंजन • Google Play पर उपलब्ध'
      : compact
      ? 'Certified by DivyaJyoti Vedic Engine • Google Play'
      : 'Shastric Calculation Certified by DivyaJyoti Vedic Engine • Get App on Google Play';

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
