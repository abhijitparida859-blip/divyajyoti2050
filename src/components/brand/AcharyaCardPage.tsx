// The pandit's or marriage bureau's own page at the end of a PDF: photo, name, services, contact,
// QR codes, blessing and signature. Only what the person typed is shown; an empty detail leaves
// no gap. Drawn at 794 x 1123 px (A4) with plain hex colours, like the cover, because a picture
// copied into the PDF cannot read CSS variables.
import React, { useMemo } from 'react';
import type { AcharyaBranding } from '../../core/commerce/entitlementService';
import { brandQrs, cleanServices } from '../../core/commerce/acharyaBrand';
import { generateQrSvgData } from '../../core/qr/offlineQrGenerator';
import { CoverCorner, type CoverPalette } from '../milan/MilanPdfCover';

type Lang = 'or' | 'hi' | 'en';

/** Colours of one design, worked out from the colour the PDF already has. */
function inksOf(p: CoverPalette, design: 'royal' | 'cream' | 'modern') {
  if (design === 'royal') return { page: p.deep, line: p.gold, head: p.gold, ink: p.ink, soft: p.inkSoft, panel: p.panel, mark: p.gold };
  return { page: design === 'cream' ? '#fffaf0' : '#ffffff', line: '#c2912e', head: p.deep2, ink: p.deep, soft: '#5b4636', panel: design === 'cream' ? '#fff3d9' : '#faf5ec', mark: p.deep2 };
}

const ICONS: Record<'phone' | 'mail' | 'web' | 'place', string> = {
  phone: 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z',
  mail: 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1.6 2 7.4 5.6L19.4 7z',
  web: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15 15 0 0 0-1.3-3.4A8 8 0 0 1 18.900 8zM12 4.100c.8 1.200 1.500 2.500 1.900 3.900h-3.800c.4-1.400 1.100-2.700 1.900-3.900zM4.300 14a8 8 0 0 1 0-4h3.400a16 16 0 0 0 0 4zm.800 2h3a15 15 0 0 0 1.300 3.400A8 8 0 0 1 5.100 16zm3-8h-3a8 8 0 0 1 4.300-3.400A15 15 0 0 0 8.100 8zM12 19.900c-.800-1.200-1.500-2.500-1.900-3.900h3.800c-.4 1.400-1.100 2.700-1.900 3.900zM14.300 14H9.700a14 14 0 0 1 0-4h4.600a14 14 0 0 1 0 4zm.300 5.400a15 15 0 0 0 1.300-3.400h3a8 8 0 0 1-4.300 3.400zM16.400 14a16 16 0 0 0 0-4h3.400a8 8 0 0 1 0 4z',
  place: 'M12 2a7 7 0 0 0-7 7c0 5.200 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7zm0 9.500a2.500 2.500 0 1 1 0-5 2.500 2.500 0 0 1 0 5z',
};

/** A lotus, for a page without a photo or logo. */
const Lotus: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
    <g fill={color}>
      <path d="M50 18 C40 34 38 52 50 72 C62 52 60 34 50 18z" />
      <path d="M33 30 C28 46 32 62 48 74 C46 56 42 42 33 30z" fillOpacity="0.85" />
      <path d="M67 30 C72 46 68 62 52 74 C54 56 58 42 67 30z" fillOpacity="0.85" />
      <path d="M16 46 C18 62 28 74 46 78 C40 64 30 52 16 46z" fillOpacity="0.7" />
      <path d="M84 46 C82 62 72 74 54 78 C60 64 70 52 84 46z" fillOpacity="0.7" />
    </g>
    <path d="M22 84 Q50 92 78 84" stroke={color} strokeWidth="2.500" fill="none" strokeLinecap="round" />
  </svg>
);

const Divider: React.FC<{ color: string }> = ({ color }) => (
  <svg width="260" height="16" viewBox="0 0 260 16" aria-hidden="true">
    <path d="M0 8 H108 M152 8 H260" stroke={color} strokeWidth="1.300" />
    <path d="M130 1 L137 8 L130 15 L123 8z M114 8 l4 -4 4 4 -4 4z M138 8 l4 -4 4 4 -4 4z" fill={color} />
  </svg>
);

const QrTile: React.FC<{ value: string; caption: string; shown: string; line: string; ink: string; size: number }> = ({ value, caption, shown, line, ink, size }) => {
  const qr = useMemo(() => generateQrSvgData(value, 3), [value]);
  if (!qr.moduleCount) return null;
  return (
    <div data-testid="acharya-card-qr" style={{ background: '#ffffff', border: `1.5px solid ${line}`, borderRadius: 14, padding: '8px 10px 9px', textAlign: 'center' }}>
      <svg width={size} height={size} viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`} shapeRendering="crispEdges" aria-hidden="true" style={{ display: 'block', margin: '0 auto' }}>
        <path d={qr.pathD} fill="#000000" />
      </svg>
      <div style={{ fontSize: 14, fontWeight: 800, color: ink, marginTop: 3, lineHeight: 1.4 }}>{caption}</div>
      <div style={{ fontSize: shown.length > 24 ? 10 : 12, fontWeight: 600, color: '#475569', maxWidth: size + 26, margin: '0 auto', lineHeight: 1.35, overflowWrap: 'anywhere' }}>{shown}</div>
    </div>
  );
};

export interface AcharyaCardPageProps {
  brand: AcharyaBranding;
  language: Lang;
  palette: CoverPalette;
}

export const AcharyaCardPage: React.FC<AcharyaCardPageProps> = ({ brand, language, palette }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const design = brand.cardDesign || 'royal';
  const c = inksOf(palette, design);
  const modern = design === 'modern';
  const t = (s?: string) => (s || '').trim();
  const services = cleanServices(brand.services);
  const qrs = brandQrs(brand);
  const contacts = (
    [
      ['phone', [t(brand.phone), t(brand.phone2)].filter(Boolean).join('   ·   ')],
      ['mail', t(brand.email)],
      ['web', t(brand.website)],
      ['place', t(brand.address)],
    ] as const
  ).filter(([, v]) => v);
  const person = t(brand.astrologerName);
  const name = t(brand.studioName);
  const photo = brand.photoDataUrl || '';
  const logo = brand.logoDataUrl || '';
  const face = photo || logo;
  const onBand = modern ? palette.ink : c.head;
  // Everything filled in: smaller pictures and codes, message beside the signature, so it still fits the page
  const load = Math.ceil(services.length / 2) + contacts.length + (qrs.length ? 4 : 0) + (t(brand.message) ? 1 + t(brand.message).length / 60 : 0) + (brand.signatureDataUrl ? 2 : 0) + (face ? 2 : 0) + (t(brand.address).length > 60 ? 1 : 0);
  const tight = load > 11;
  // Few details: larger letters, codes and pictures, so the page never looks half empty
  const airy = load < 8;
  const size = (small: number, usual: number, large: number) => (tight ? small : airy ? large : usual);
  const nameSize = (name.length > 34 ? 30 : name.length > 22 ? 36 : 42) + size(0, 0, name.length > 34 ? 4 : 9);
  const faceSize = size(132, 172, 230);
  const logoSize = size(80, 96, 116);

  const heading = (text: string) => (
    <div style={{ fontSize: size(18, 18, 24), fontWeight: 900, color: c.head, textAlign: 'center', marginBottom: tight ? 3 : 8, lineHeight: 1.4 }}>{text}</div>
  );

  return (
    <div
      data-testid="acharya-card-page"
      data-card-design={design}
      style={{
        position: 'relative',
        flex: 1,
        width: '100%',
        boxSizing: 'border-box',
        borderRadius: 10,
        overflow: 'hidden',
        background: design === 'royal' ? `radial-gradient(circle at 50% 22%, ${palette.deep2} 0%, ${palette.deep} 72%)` : c.page,
        color: c.ink,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: tight ? '38px 62px 28px' : '54px 62px 34px',
        fontFamily: language === 'or' ? "'Noto Sans Oriya', sans-serif" : language === 'hi' ? "'Noto Sans Devanagari', sans-serif" : "'Outfit', 'Noto Sans Oriya', sans-serif",
        lineHeight: 1.4,
      }}
    >
      {modern ? (
        <svg width="794" height="300" viewBox="0 0 794 300" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: '100%' }}>
          <path d="M0 0 H794 V222 Q397 318 0 222z" fill={palette.gold} />
          <path d="M0 0 H794 V212 Q397 308 0 212z" fill={palette.deep2} />
          <path d="M0 0 H794 V120 Q397 190 0 120z" fill={palette.deep} fillOpacity="0.35" />
        </svg>
      ) : (
        <>
          <div style={{ position: 'absolute', inset: 8, border: `2.5px solid ${c.line}`, borderRadius: 8, pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', inset: 16, border: `1px solid ${c.line}`, borderRadius: 6, opacity: 0.7, pointerEvents: 'none' }} />
          {(['tl', 'tr', 'bl', 'br'] as const).map((pos) => (
            <CoverCorner key={pos} pos={pos} color={c.line} />
          ))}
        </>
      )}

      {/* Who */}
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
        {modern && <div style={{ fontSize: nameSize, fontWeight: 900, color: onBand, textAlign: 'center', lineHeight: 1.3, minHeight: 100, display: 'flex', alignItems: 'center' }}>{name}</div>}
        {face ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
            {photo && logo && !modern && (
              <img src={logo} alt="" width={logoSize} height={logoSize} style={{ width: logoSize, height: logoSize, borderRadius: 16, background: '#ffffff', border: `2px solid ${c.line}`, display: 'block' }} />
            )}
            <img
              src={face}
              alt=""
              width={faceSize}
              height={faceSize}
              style={{ width: faceSize, height: faceSize, borderRadius: photo ? 9999 : 24, background: '#ffffff', border: `5px solid ${modern ? '#ffffff' : c.line}`, boxSizing: 'border-box', display: 'block' }}
            />
            {/* keeps the photo in the middle when the logo stands on its left */}
            {photo && logo && !modern && <div style={{ width: logoSize, height: 1 }} />}
          </div>
        ) : modern ? (
          <div style={{ width: 150, height: 150, borderRadius: 9999, background: '#ffffff', border: `3px solid ${palette.gold}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Lotus color={palette.deep2} size={104} />
          </div>
        ) : (
          <Lotus color={c.line} size={airy ? 190 : 130} />
        )}
        {!modern && <div style={{ fontSize: nameSize, fontWeight: 900, color: c.head, marginTop: tight ? 8 : 14, textAlign: 'center', lineHeight: 1.3 }}>{name}</div>}
        {person && <div style={{ fontSize: size(25, 25, 33), fontWeight: 800, color: c.ink, marginTop: modern ? 12 : 2, textAlign: 'center' }}>{person}</div>}
        {t(brand.title) && <div style={{ fontSize: size(17, 17, 21), fontWeight: 700, color: c.soft, marginTop: 2, textAlign: 'center' }}>{t(brand.title)}</div>}
        {t(brand.tagline) && <div style={{ fontSize: size(16, 16, 19), fontWeight: 600, color: c.soft, marginTop: 2, textAlign: 'center' }}>{t(brand.tagline)}</div>}
        <div style={{ marginTop: tight ? 4 : 10 }}>
          <Divider color={c.line} />
        </div>
      </div>

      {services.length > 0 && (
        <div data-testid="acharya-card-services" style={{ position: 'relative', width: '100%', boxSizing: 'border-box', background: c.panel, border: `1px solid ${c.line}`, borderRadius: 14, padding: tight ? '9px 24px 11px' : '14px 24px 16px' }}>
          {heading(L('ସେବା', 'सेवाएँ', 'Services'))}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: services.length === 1 ? 'center' : 'flex-start' }}>
            {services.map((s) => (
              <div key={s} style={{ width: services.length === 1 ? 'auto' : '50%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 9, padding: `${size(3, 5, 9)}px 8px ${size(3, 5, 9)}px 6px`, fontSize: size(17, 17, 23), fontWeight: 700, color: c.ink, lineHeight: 1.35 }}>
                <svg width="13" height="13" viewBox="0 0 12 12" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <path d="M6 0 L7.600 4.400 L12 6 L7.600 7.600 L6 12 L4.400 7.600 L0 6 L4.400 4.400z" fill={c.line} />
                </svg>
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {contacts.length > 0 && (
        <div data-testid="acharya-card-contact" style={{ position: 'relative', maxWidth: '100%' }}>
          {contacts.map(([icon, value]) => (
            <div key={icon} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: `${size(3, 5, 8)}px 0` }}>
              <div style={{ width: 34, height: 34, flexShrink: 0, borderRadius: 9999, background: c.mark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={ICONS[icon]} fill={design === 'royal' ? palette.deep : '#ffffff'} />
                </svg>
              </div>
              <div style={{ fontSize: icon === 'phone' ? size(21, 21, 31) : size(17, 17, 21), fontWeight: icon === 'phone' ? 900 : 700, color: c.ink, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{value}</div>
            </div>
          ))}
        </div>
      )}

      {qrs.length > 0 && (
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', gap: 20 }}>
          {qrs.map((q) => (
            <QrTile key={q.id} value={q.value} caption={q.caption[language]} shown={q.shown} line={c.line} ink={palette.deep} size={size(112, 128, qrs.length > 2 ? 150 : 190)} />
          ))}
        </div>
      )}

      {(t(brand.message) || brand.signatureDataUrl) && (
        <div style={{ position: 'relative', width: '100%', display: 'flex', flexDirection: tight ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: tight ? 24 : 10 }}>
          {t(brand.message) && <div data-testid="acharya-card-message" style={{ flex: '0 1 auto', fontSize: size(17, 19, 25), fontWeight: 700, color: c.ink, textAlign: 'center', lineHeight: 1.5 }}>{t(brand.message)}</div>}
          {brand.signatureDataUrl && (
            <div data-testid="acharya-card-sign" style={{ flexShrink: 0, background: '#fffdf6', border: `1px solid ${c.line}`, borderRadius: 12, padding: '8px 22px 6px', textAlign: 'center' }}>
              <img src={brand.signatureDataUrl} alt="" style={{ display: 'block', margin: '0 auto', height: 'auto', width: 'auto', maxHeight: 62, maxWidth: 260 }} />
              <div style={{ fontSize: 13, fontWeight: 700, color: '#5b4636', lineHeight: 1.4 }}>{person || L('ହସ୍ତାକ୍ଷର', 'हस्ताक्षर', 'Signature')}</div>
            </div>
          )}
        </div>
      )}

      <div style={{ position: 'relative', fontSize: 13, color: c.soft, textAlign: 'center' }}>{L('ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍‌ରେ ପ୍ରସ୍ତୁତ', 'दिव्यज्योति ऐप से बनाई गई', 'Made with the DivyaJyoti app')}</div>
    </div>
  );
};
