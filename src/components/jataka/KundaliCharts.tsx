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
      {/* 1. East Indian / Odia Panjika Crossed-Box Format */}
      {chartStyle === 'east' && (
        <div className="relative w-full max-w-[336px] sm:max-w-[384px] aspect-square border-2 border-dj-accent/90 bg-dj-surface rounded-3xl shadow-2xl p-2 flex items-center justify-center overflow-hidden">
          <svg className="absolute inset-0 w-full h-full stroke-dj-accent/50 stroke-[1.5]" viewBox="0 0 400 400">
            <rect x="0" y="0" width="400" height="400" fill="none" />
            <line x1="0" y1="0" x2="400" y2="400" />
            <line x1="400" y1="0" x2="0" y2="400" />
            <polygon points="200,0 400,200 200,400 0,200" fill="none" />
            <polygon points="200,100 300,200 200,300 100,200" fill="none" strokeDasharray="3 3" />
          </svg>

          {/* House 1 (Lagna - Top Center) */}
          <div className="absolute top-4 inset-x-0 mx-auto text-center w-24">
            <span className="text-[9px] text-dj-accent font-bold">{formatNumber(1)} ({t('ascendant')})</span>
            <div className="text-[11px] text-dj-accent font-bold leading-tight mt-0.5">
              {houses[0]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}
            </div>
          </div>

          {/* House 12 (Top Left) */}
          <div className="absolute top-[5%] left-[6%] text-center w-[20%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(12)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[11]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 2 (Top Right) */}
          <div className="absolute top-[5%] right-[6%] text-center w-[20%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(2)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[1]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 11 (Upper Left) */}
          <div className="absolute top-[19%] left-[1.5%] text-center w-[19%] leading-tight bg-dj-surface/65 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(11)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[10]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 3 (Upper Right) */}
          <div className="absolute top-[19%] right-[1.5%] text-center w-[19%] leading-tight bg-dj-surface/65 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(3)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[2]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 10 (Left Center) */}
          <div className="absolute top-1/2 -translate-y-1/2 left-[8%] text-center w-[24%] leading-[1.15] bg-dj-surface/75 rounded-lg px-0.5 py-0.5">
            <span className="text-[9px] text-dj-accent font-bold block">
              {formatNumber(10)} ({language === 'or' ? 'କର୍ମ' : language === 'hi' ? 'कर्म' : 'Karma'})
            </span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[9]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 4 (Right Center) */}
          <div className="absolute top-1/2 -translate-y-1/2 right-[8%] text-center w-[24%] leading-[1.15] bg-dj-surface/75 rounded-lg px-0.5 py-0.5">
            <span className="text-[9px] text-dj-accent font-bold block">
              {formatNumber(4)} ({language === 'or' ? 'ସୁଖ' : language === 'hi' ? 'सुख' : 'Sukha'})
            </span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[3]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 9 (Lower Left) */}
          <div className="absolute bottom-[18%] left-[1.5%] text-center w-[19%] leading-tight bg-dj-surface/65 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">
              {formatNumber(9)} ({language === 'or' ? 'ଭାଗ୍ୟ' : language === 'hi' ? 'भाग्य' : 'Bhagya'})
            </span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[8]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 5 (Lower Right) */}
          <div className="absolute bottom-[18%] right-[1.5%] text-center w-[19%] leading-tight bg-dj-surface/65 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">
              {formatNumber(5)} ({language === 'or' ? 'ପୁତ୍ର' : language === 'hi' ? 'पुत्र' : 'Putra'})
            </span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[4]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 8 (Bottom Left) */}
          <div className="absolute bottom-[5%] left-[6%] text-center w-[20%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(8)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[7]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 6 (Bottom Right) */}
          <div className="absolute bottom-[5%] right-[6%] text-center w-[20%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(6)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[5]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* House 7 (Bottom Center) */}
          <div className="absolute bottom-4 inset-x-0 mx-auto text-center w-24">
            <span className="text-[9px] text-dj-accent font-bold">
              {formatNumber(7)} ({language === 'or' ? 'କଳତ୍ର' : language === 'hi' ? 'कलत्र' : 'Kalatra'})
            </span>
            <div className="text-[11px] text-dj-accent font-bold leading-tight mt-0.5">
              {houses[6]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}
            </div>
          </div>

          {/* Center Brand */}
          <div className="text-center z-10 pointer-events-none">
            <span className="text-xl">☸️</span>
            <div className="text-[10px] text-dj-accent font-bold font-serif">
              {language === 'or' ? 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ କୁଣ୍ଡଳୀ' : language === 'hi' ? 'दिव्यज्योति वैदिक कुण्डली' : 'DivyaJyoti Vedic Kundali'}
            </div>
          </div>
        </div>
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
              {formatNumber(1)} • {language === 'or' ? 'ରା' : language === 'hi' ? 'रा' : 'R'}{formatNumber((houses[0]?.signIndex ?? 0) + 1)}
            </span>
            <div className="text-[11px] sm:text-xs font-bold text-dj-accent">{houses[0]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H2 — Top-left upper triangle centroid */}
          <div className="absolute top-[4.5%] left-[14%] text-center w-[24%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(2)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[1]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H12 — Top-right upper triangle centroid */}
          <div className="absolute top-[4.5%] right-[14%] text-center w-[24%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(12)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[11]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H3 — Upper-left side triangle */}
          <div className="absolute top-[22%] left-[1.5%] text-center w-[18%] leading-tight bg-dj-surface/60 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(3)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[2]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H4 — Left center diamond */}
          <div className="absolute top-1/2 -translate-y-1/2 left-[14%] text-center w-[24%] leading-tight">
            <span className="text-[10px] text-dj-accent font-bold">{formatNumber(4)}</span>
            <div className="text-[11px] sm:text-xs font-bold text-dj-accent">{houses[3]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H5 — Lower-left side triangle */}
          <div className="absolute bottom-[22%] left-[1.5%] text-center w-[18%] leading-tight bg-dj-surface/60 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(5)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[4]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H6 — Bottom-left lower triangle centroid */}
          <div className="absolute bottom-[4.5%] left-[14%] text-center w-[24%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(6)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[5]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H7 — Bottom center diamond */}
          <div className="absolute bottom-[16%] inset-x-0 mx-auto text-center w-[32%] leading-tight">
            <span className="text-[10px] text-dj-accent font-bold">{formatNumber(7)}</span>
            <div className="text-[11px] sm:text-xs font-bold text-dj-accent">{houses[6]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H8 — Bottom-right lower triangle centroid */}
          <div className="absolute bottom-[4.5%] right-[14%] text-center w-[24%] leading-tight">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(8)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[7]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H9 — Lower-right side triangle */}
          <div className="absolute bottom-[22%] right-[1.5%] text-center w-[18%] leading-tight bg-dj-surface/60 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(9)}</span>
            <div className="text-[9.5px] sm:text-[10px] text-dj-accent font-bold">{houses[8]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H10 — Right center diamond */}
          <div className="absolute top-1/2 -translate-y-1/2 right-[14%] text-center w-[24%] leading-tight">
            <span className="text-[10px] text-dj-accent font-bold">{formatNumber(10)}</span>
            <div className="text-[11px] sm:text-xs font-bold text-dj-accent">{houses[9]?.planets.map(p => getPlanetLabel(p)).join(' ') || '—'}</div>
          </div>

          {/* H11 — Upper-right side triangle */}
          <div className="absolute top-[22%] right-[1.5%] text-center w-[18%] leading-tight bg-dj-surface/60 rounded px-0.5">
            <span className="text-[9px] text-dj-muted font-bold">{formatNumber(11)}</span>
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
