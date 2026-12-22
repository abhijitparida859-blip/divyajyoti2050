import React, { useId } from 'react';
import { useI18n } from '../../localization/i18n';
import { HouseInfo, PlanetName, PlanetPosition, VargaType } from '../../types/jataka';
import { getPlanetShortCode, JatakaLang } from '../../core/jataka/jataka_localization';
import { Kundali3DLazy } from './Kundali3DLazy';

interface Props {
  chartStyle: 'north' | 'south' | 'east' | 'west' | '3d';
  houses: HouseInfo[];
  vargaCode?: VargaType;
  planetsRecord?: Record<PlanetName, PlanetPosition>;
  ascendantDegree?: number;
  compact3D?: boolean;
  onOpenFull3D?: () => void;
}

const ZODIAC_GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

export const KundaliCharts: React.FC<Props> = ({
  chartStyle,
  houses,
  vargaCode = 'D1',
  planetsRecord,
  ascendantDegree = 0,
  compact3D = false,
  onOpenFull3D
}) => {
  const { t, formatNumber, language } = useI18n();
  const hubGradId = `cosmicHub_${useId().replace(/:/g, '_')}`;

  /** Sign number (1 = Mesha … 12 = Meena) of house i + 1: a North Indian chart writes signs, not houses. */
  const signNo = (i: number): string => formatNumber((houses[i]?.signIndex ?? i) + 1);

  const getPlanetLabel = (p: PlanetName): string => {
    const glyph = getPlanetShortCode(p, language as JatakaLang);

    if (planetsRecord && planetsRecord[p] && vargaCode === 'D1') {
      const pos = planetsRecord[p];
      const degStr = `${formatNumber(Math.floor(pos.degreeInSign))}°`;
      const retro = pos.isRetrograde ? 'Ⓡ' : '';
      const combust = pos.isCombust ? '🔥' : '';
      return `${glyph}${degStr}${retro}${combust}`;
    }

    return glyph;
  };

  return (
    <div className="w-full flex flex-col items-center justify-center p-2">
      {/* 1. East Indian (Bengali / Odia) chart: sign-fixed, Mesha in the top-centre cell, signs anticlockwise
          (Wikipedia "Kundali (astrology)"; onlinejyotish.com chart styles). The house of each sign is counted from the Lagna. */}
      {chartStyle === 'east' && (
        <EastIndianChart houses={houses} label={getPlanetLabel} />
      )}

      {/* 2. North Indian Diamond Format */}
      {chartStyle === 'north' && (
        <div className="relative w-full max-w-[336px] sm:max-w-[384px] aspect-square border-2 border-dj-accent/90 bg-dj-surface rounded-3xl shadow-2xl p-2 flex items-center justify-center overflow-hidden">
          <svg className="absolute inset-0 w-full h-full stroke-dj-accent/50 stroke-[1.5]" viewBox="0 0 400 400">
            <line x1="0" y1="0" x2="400" y2="400" />
            <line x1="400" y1="0" x2="0" y2="400" />
            <line x1="200" y1="0" x2="0" y2="200" />
            <line x1="0" y1="200" x2="200" y2="400" />
            <line x1="200" y1="400" x2="400" y2="200" />
            <line x1="400" y1="200" x2="200" y2="0" />
          </svg>

          {/* H1 — Top center diamond */}
          <div className="absolute top-[16%] inset-x-0 mx-auto text-center w-[32%] leading-tight">
            <span className="text-[10px] text-dj-accent font-bold">
              {signNo(0)} • {language === 'or' ? 'ଲଗ୍ନ' : language === 'hi' ? 'लग्न' : 'Lagna'}
            </span>
            <div className="text-[11px] sm:text-xs font-bold text-dj-accent">{houses[0]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H2 — Top-left upper triangle centroid */}
          <div className="absolute top-[4.5%] left-[14%] text-center w-[24%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{signNo(1)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[1]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H12 — Top-right upper triangle centroid */}
          <div className="absolute top-[4.5%] right-[14%] text-center w-[24%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{signNo(11)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[11]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H3 — Upper-left side triangle */}
          <div className="absolute top-[22%] left-[1.5%] text-center w-[18%] leading-tight bg-dj-surface/60 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{signNo(2)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[2]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H4 — Left center diamond */}
          <div className="absolute top-1/2 -translate-y-1/2 left-[14%] text-center w-[24%] leading-tight">
            <span className="text-[10px] text-dj-accent font-bold">{signNo(3)}</span>
            <div className="text-[11px] sm:text-xs font-bold text-dj-accent">{houses[3]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H5 — Lower-left side triangle */}
          <div className="absolute bottom-[22%] left-[1.5%] text-center w-[18%] leading-tight bg-dj-surface/60 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{signNo(4)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[4]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H6 — Bottom-left lower triangle centroid */}
          <div className="absolute bottom-[4.5%] left-[14%] text-center w-[24%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{signNo(5)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[5]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H7 — Bottom center diamond */}
          <div className="absolute bottom-[16%] inset-x-0 mx-auto text-center w-[32%] leading-tight">
            <span className="text-[10px] text-dj-accent font-bold">{signNo(6)}</span>
            <div className="text-[11px] sm:text-xs font-bold text-dj-accent">{houses[6]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H8 — Bottom-right lower triangle centroid */}
          <div className="absolute bottom-[4.5%] right-[14%] text-center w-[24%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{signNo(7)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[7]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H9 — Lower-right side triangle */}
          <div className="absolute bottom-[22%] right-[1.5%] text-center w-[18%] leading-tight bg-dj-surface/60 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{signNo(8)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[8]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H10 — Right center diamond */}
          <div className="absolute top-1/2 -translate-y-1/2 right-[14%] text-center w-[24%] leading-tight">
            <span className="text-[10px] text-dj-accent font-bold">{signNo(9)}</span>
            <div className="text-[11px] sm:text-xs font-bold text-dj-accent">{houses[9]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H11 — Upper-right side triangle */}
          <div className="absolute top-[22%] right-[1.5%] text-center w-[18%] leading-tight bg-dj-surface/60 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{signNo(10)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[10]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>
        </div>
      )}

      {/* 3. South Indian Box Format */}
      {chartStyle === 'south' && (
        <div className="grid grid-cols-4 grid-rows-4 w-full max-w-[336px] sm:max-w-[384px] aspect-square border-2 border-dj-accent/90 bg-dj-surface rounded-3xl shadow-2xl p-1 gap-1">
          {Array.from({ length: 16 }).map((_, i) => {
            const isCenter = [5, 6, 9, 10].includes(i);
            if (isCenter) {
              if (i === 5) {
                return (
                  <div key={i} className="col-span-2 row-span-2 flex flex-col items-center justify-center border border-dj-accent/30 bg-dj-surface-2/60 rounded-2xl text-center">
                    <span className="text-2xl">🕉️</span>
                    <span className="text-xs font-bold text-dj-accent font-serif">
                      {language === 'or' ? 'ଦକ୍ଷିଣ ଭାରତୀୟ' : language === 'hi' ? 'दक्षिण भारतीय' : 'South Indian'}
                    </span>
                  </div>
                );
              }
              return null;
            }

            // Fixed zodiac sign index for south indian layout
            const southSignMap = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5];
            const signIdx = southSignMap[i];
            const houseObj = houses.find(h => h.signIndex === signIdx);
            const isLagna = houseObj?.houseNumber === 1;

            return (
              <div
                key={i}
                className={`border rounded-xl p-1.5 text-[10px] flex flex-col justify-between transition-colors ${
                  isLagna ? 'border-dj-accent bg-dj-accent/15' : 'border-dj-line hover:border-dj-accent/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-dj-muted font-bold">{formatNumber(signIdx + 1)}</span>
                  {isLagna && (
                    <span className="text-[9px] bg-dj-accent text-dj-on-accent px-1 rounded font-bold">
                      {language === 'or' ? 'ଲଗ୍ନ' : language === 'hi' ? 'लग्न' : 'ASC'}
                    </span>
                  )}
                </div>
                <div className="text-dj-accent font-bold text-center leading-tight">
                  {houseObj?.planets.map(p => getPlanetLabel(p)).join(' ') || ''}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Western / West Indian 360° Circular Bhachakra Wheel */}
      {chartStyle === 'west' && (
        <div className="relative w-full max-w-[336px] sm:max-w-[384px] aspect-square border-2 border-dj-accent/90 bg-dj-surface rounded-3xl shadow-2xl p-2 flex items-center justify-center overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 400 400">
            <defs>
              <radialGradient id={hubGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgb(var(--dj-surface-2))" stopOpacity="0.9" />
                <stop offset="100%" stopColor="rgb(var(--dj-surface))" stopOpacity="0.95" />
              </radialGradient>
            </defs>

            {/* Concentric Cosmic Circles */}
            <circle cx="200" cy="200" r="185" fill="none" style={{ stroke: "rgb(var(--dj-accent))" }} strokeWidth="2" strokeOpacity="0.8" />
            <circle cx="200" cy="200" r="150" fill="none" style={{ stroke: "rgb(var(--dj-accent))" }} strokeWidth="1" strokeOpacity="0.4" />
            <circle cx="200" cy="200" r="55" fill={`url(#${hubGradId})`} style={{ stroke: "rgb(var(--dj-accent))" }} strokeWidth="1.5" strokeOpacity="0.7" />

            {/* 12 House Radial Spokes (True counter-clockwise from 180° East Horizon: H1 below East, H10 at MC top) */}
            {Array.from({ length: 12 }).map((_, i) => {
              const angleDeg = 180 - i * 30;
              const angleRad = (angleDeg * Math.PI) / 180;
              const x1 = 200 + 55 * Math.cos(angleRad);
              const y1 = 200 + 55 * Math.sin(angleRad);
              const x2 = 200 + 185 * Math.cos(angleRad);
              const y2 = 200 + 185 * Math.sin(angleRad);

              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  style={{ stroke: i === 0 ? 'rgb(var(--dj-accent))' : 'rgb(var(--dj-muted))' }}
                  strokeWidth={i === 0 ? '2' : '0.8'}
                  strokeOpacity={i === 0 ? '0.9' : '0.4'}
                  strokeDasharray={i === 0 ? undefined : '2 2'}
                />
              );
            })}

            {/* 12 Zodiac Ring Glyphs in Outer Band */}
            {Array.from({ length: 12 }).map((_, i) => {
              const signIdx = ((houses[0]?.signIndex ?? 0) + i) % 12;
              const midAngleDeg = 180 - i * 30 - 15;
              const midRad = (midAngleDeg * Math.PI) / 180;
              const x = 200 + 167 * Math.cos(midRad);
              const y = 200 + 167 * Math.sin(midRad);

              return (
                <text
                  key={i}
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  style={{ fill: "rgb(var(--dj-accent))" }}
                  fontSize="12"
                  fontWeight="bold"
                  className="select-none font-sans"
                >
                  {ZODIAC_GLYPHS[signIdx]}
                </text>
              );
            })}

            {/* House Numbers & Occupant Planets inside the 12 Sectors */}
            {houses.map((h, i) => {
              const midAngle = 180 - i * 30 - 15;
              const midRad = (midAngle * Math.PI) / 180;

              // House number placement (near inner hub)
              const hNumX = 200 + 72 * Math.cos(midRad);
              const hNumY = 200 + 72 * Math.sin(midRad);

              // House planets placement (midway)
              const pX = 200 + 114 * Math.cos(midRad);
              const pY = 200 + 114 * Math.sin(midRad);

              return (
                <g key={i}>
                  {/* House Number */}
                  <text
                    x={hNumX}
                    y={hNumY + 3}
                    textAnchor="middle"
                    style={{ fill: i === 0 ? 'rgb(var(--dj-accent))' : 'rgb(var(--dj-muted))' }}
                    fontSize="9"
                    fontWeight="bold"
                    className="select-none font-mono"
                  >
                    {language === 'or' ? 'ଭ' : language === 'hi' ? 'भा' : 'H'}{formatNumber(h.houseNumber)}
                  </text>

                  {/* Planets text in this sector (wrapped every 2 planets so spokes never collide) */}
                  {h.planets.length > 0 && (() => {
                    const chunks: string[] = [];
                    for (let idx = 0; idx < h.planets.length; idx += 2) {
                      chunks.push(h.planets.slice(idx, idx + 2).map(p => getPlanetLabel(p)).join(' '));
                    }
                    const startY = pY + 3 - ((chunks.length - 1) * 5);
                    return (
                      <text
                        x={pX}
                        y={startY}
                        textAnchor="middle"
                        style={{ fill: "rgb(var(--dj-accent))" }}
                        fontSize={chunks.length > 1 ? '8.5' : '9.5'}
                        fontWeight="bold"
                        className="select-none"
                      >
                        {chunks.map((line, lineIdx) => (
                          <tspan key={lineIdx} x={pX} dy={lineIdx === 0 ? 0 : 10}>
                            {line}
                          </tspan>
                        ))}
                      </text>
                    );
                  })()}
                </g>
              );
            })}

            {/* Ascendant Marker Arrow on the Left Horizon */}
            <g>
              <line x1="10" y1="200" x2="45" y2="200" style={{ stroke: "rgb(var(--dj-accent))" }} strokeWidth="2.5" />
              <polygon points="45,196 55,200 45,204" style={{ fill: "rgb(var(--dj-accent))" }} />
              <text x="32" y="192" style={{ fill: "rgb(var(--dj-accent))" }} fontSize="9" fontWeight="900" textAnchor="middle">
                {language === 'or' ? 'ଲଗ୍ନ' : language === 'hi' ? 'लग्न' : 'ASC'}
              </text>
            </g>

            {/* Center Cosmic Emblem */}
            <circle cx="200" cy="200" r="50" style={{ fill: "rgb(var(--dj-surface))", stroke: "rgb(var(--dj-accent))" }} strokeWidth="1" />
            <text x="200" y="196" textAnchor="middle" fontSize="18" className="select-none">
              ☸️
            </text>
            <text x="200" y="214" textAnchor="middle" style={{ fill: "rgb(var(--dj-accent))" }} fontSize="8" fontWeight="bold" className="font-serif">
              {language === 'or' ? 'ପାଶ୍ଚାତ୍ୟ ଭାଚକ୍ର' : language === 'hi' ? 'पाश्चात्य भचक्र' : 'Western Bhachakra'}
            </text>
          </svg>
        </div>
      )}

      {/* 5. 3D Celestial Bhachakra Orbit View */}
      {chartStyle === '3d' && (
        <div className="w-full">
          <Kundali3DLazy
            planetsRecord={planetsRecord}
            houses={houses}
            ascendantDegree={ascendantDegree}
            vargaCode={vargaCode}
            compact={compact3D}
            onOpenFull3D={onOpenFull3D}
          />
        </div>
      )}
    </div>
  );
};

const EAST_SIGN_SHORT: Record<'or' | 'hi' | 'en', string[]> = {
  or: ['ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା', 'ତୁଳା', 'ବିଛା', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ'],
  hi: ['मेष', 'वृष', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'],
  en: ['Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir', 'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis'],
};

/**
 * Cells of the East Indian chart in a 300 × 300 box, by sign (0 = Mesha). The middle cell of the top row
 * is Mesha and the signs run anticlockwise: the corner cells are cut by a diagonal into two signs each.
 * `poly` is the cell outline, `x`/`y` the point the text is centred on.
 */
export const EAST_INDIAN_CELLS: readonly { poly: string; x: number; y: number }[] = [
  { poly: '100,0 200,0 200,100 100,100', x: 150, y: 50 }, // Mesha
  { poly: '0,0 100,0 100,100', x: 66, y: 32 }, // Vrishabha
  { poly: '0,0 0,100 100,100', x: 34, y: 70 }, // Mithuna
  { poly: '0,100 100,100 100,200 0,200', x: 50, y: 150 }, // Karka
  { poly: '0,200 100,200 0,300', x: 34, y: 230 }, // Simha
  { poly: '100,200 100,300 0,300', x: 66, y: 268 }, // Kanya
  { poly: '100,200 200,200 200,300 100,300', x: 150, y: 250 }, // Tula
  { poly: '200,200 200,300 300,300', x: 234, y: 268 }, // Vrischika
  { poly: '200,200 300,200 300,300', x: 266, y: 230 }, // Dhanu
  { poly: '200,100 300,100 300,200 200,200', x: 250, y: 150 }, // Makara
  { poly: '300,0 300,100 200,100', x: 266, y: 70 }, // Kumbha
  { poly: '200,0 300,0 200,100', x: 234, y: 32 }, // Meena
];

/** East Indian (Bengali / Odia) chart: signs stay in their cells, the Lagna cell is marked. */
export const EastIndianChart: React.FC<{ houses: HouseInfo[]; label: (p: PlanetName) => string }> = ({ houses, label }) => {
  const { formatNumber, language } = useI18n();
  const lang = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
  const lagnaWord = lang === 'or' ? 'ଲଗ୍ନ' : lang === 'hi' ? 'लग्न' : 'Lagna';
  return (
    <div
      data-testid="kundali-east-chart"
      className="relative w-full max-w-[336px] sm:max-w-[384px] aspect-square border-2 border-dj-accent/90 bg-dj-surface rounded-3xl shadow-2xl p-2"
    >
      <svg viewBox="0 0 300 300" className="w-full h-full" role="img" aria-label={lang === 'en' ? 'East Indian chart' : lang === 'hi' ? 'पूर्व भारतीय कुण्डली' : 'ପୂର୍ବ ଭାରତୀୟ କୁଣ୍ଡଳୀ'}>
        {EAST_INDIAN_CELLS.map((cell, signIdx) => {
          const house = houses.find(h => h.signIndex === signIdx);
          const isLagna = house?.houseNumber === 1;
          const names = (house?.planets ?? []).map(label);
          const rows: string[] = [];
          for (let i = 0; i < names.length; i += 2) rows.push(names.slice(i, i + 2).join(' '));
          const small = cell.poly.split(' ').length === 3;
          const fs = small ? (rows.length > 1 ? 9.4 : 10.2) : 11.2;
          const top = cell.y - ((rows.length + 1) * (fs + 2)) / 2 + fs;
          return (
            <g key={signIdx} data-testid={`east-sign-${signIdx}`} data-house={house?.houseNumber ?? ''}>
              <polygon
                points={cell.poly}
                className={isLagna ? 'fill-dj-accent/15 stroke-dj-accent' : 'fill-transparent stroke-dj-accent/50'}
                strokeWidth={isLagna ? 2 : 1.2}
              />
              <text x={cell.x} y={top} textAnchor="middle" fontSize={small ? 8.8 : 9.6} fontWeight={700} className="fill-dj-muted">
                {EAST_SIGN_SHORT[lang][signIdx]}
                {house ? ` · ${formatNumber(house.houseNumber)}` : ''}
                {isLagna ? ` · ${lagnaWord}` : ''}
              </text>
              {rows.map((r, i) => (
                <text key={i} x={cell.x} y={top + (i + 1) * (fs + 2)} textAnchor="middle" fontSize={fs} fontWeight={700} className="fill-dj-accent">
                  {r}
                </text>
              ))}
            </g>
          );
        })}
        <text x={150} y={146} textAnchor="middle" fontSize={10} fontWeight={700} className="fill-dj-accent">
          {lang === 'or' ? 'ଜନ୍ମ କୁଣ୍ଡଳୀ' : lang === 'hi' ? 'जन्म कुण्डली' : 'Birth chart'}
        </text>
        <text x={150} y={161} textAnchor="middle" fontSize={8} className="fill-dj-muted">
          {lang === 'or' ? 'ପୂର୍ବ ଭାରତୀୟ ଶୈଳୀ' : lang === 'hi' ? 'पूर्व भारतीय शैली' : 'East Indian style'}
        </text>
      </svg>
    </div>
  );
};
