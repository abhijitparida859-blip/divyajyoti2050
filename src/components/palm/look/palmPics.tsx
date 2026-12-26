// Little pictures for every choice on the Palm page: a line (river, light or ink), a mount (mountain, hill or
// lake), marks, finger tips, thumb, hand shapes and the figures Brihat Samhita names. All drawn by the app.
import React, { createContext, useContext } from 'react';
import type { AnguliTip, HastaType, ParvatObs, RekhaObs } from '../palmShastra1';
import type { FingerKnots, ThumbFlex } from '../palmReading';

/** Which look draws the pictures; `plain` = wide screens, in the colours of the app theme. */
export type PalmSkin = 'plain' | 'dweep' | 'graha' | 'pothi';
export const PalmSkinContext = createContext<PalmSkin>('plain');

const WAY = 'M4 34C24 30 34 12 54 14S84 26 96 8';
const TREES: [number, number][] = [[12, 10], [78, 34], [30, 38], [88, 26]];

/** How a line looks: clear, faint, broken or not there. */
export const LineStatePic: React.FC<{ state: RekhaObs['visible'] }> = ({ state }) => {
  const skin = useContext(PalmSkinContext);
  const box = { viewBox: '0 0 100 42', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true, className: 'block h-[2.625rem] w-full rounded-[0.625rem]' } as const;
  const line = { d: WAY, fill: 'none', strokeLinecap: 'round' } as const;
  const gap = state === 'broken' ? '38 18 80' : undefined;
  if (skin === 'dweep') {
    return (
      <svg {...box}>
        <rect width="100" height="42" fill="#79a84c" />
        {state !== 'absent' && <path {...line} stroke="#ecd9a0" strokeWidth={state === 'faint' ? 7 : 13} />}
        {state !== 'absent' && <path {...line} stroke={state === 'faint' ? '#58b4e4' : '#2f9fe0'} strokeWidth={state === 'faint' ? 2.6 : 8} strokeDasharray={gap} strokeLinecap={gap ? 'butt' : 'round'} />}
        {state === 'clear' && <path {...line} stroke="#c8f0ff" strokeWidth="1.4" strokeDasharray="7 9" />}
        {TREES.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.4" fill="#3f7434" />
        ))}
      </svg>
    );
  }
  if (skin === 'graha') {
    const w = state === 'faint' ? 1.6 : 3.4;
    return (
      <svg {...box}>
        <rect width="100" height="42" fill="#15133f" />
        {state !== 'absent' && state !== 'faint' && <path {...line} stroke="#ffc94d" strokeWidth="11" opacity="0.28" strokeDasharray={gap} />}
        {state !== 'absent' && <path {...line} stroke="#ffc94d" strokeWidth={w} opacity={state === 'faint' ? 0.6 : 1} strokeDasharray={gap} />}
        {state !== 'absent' && state !== 'faint' && <path {...line} stroke="#fff" strokeWidth="1.2" strokeDasharray={gap} />}
        {TREES.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="0.9" fill="#fff" opacity="0.6" />
        ))}
      </svg>
    );
  }
  const pothi = skin === 'pothi';
  return (
    <svg {...box}>
      <rect width="100" height="42" fill={pothi ? '#fbebc6' : 'rgb(var(--dj-surface-2))'} />
      {pothi && [8, 16, 24, 32, 40].map((y) => <path key={y} d={`M0 ${y}C30 ${y - 7} 60 ${y + 5} 100 ${y - 5}`} fill="none" stroke="#4a1c0c" strokeWidth="0.7" opacity="0.4" />)}
      {state !== 'absent' && <path {...line} stroke={pothi ? '#b3261a' : 'rgb(var(--dj-accent))'} strokeWidth={state === 'faint' ? 1.4 : 4} opacity={state === 'faint' ? 0.75 : 1} strokeDasharray={gap} strokeLinecap={gap ? 'butt' : 'round'} />}
    </svg>
  );
};

const LEVEL_H: Record<ParvatObs['level'], number> = { raised: 26, normal: 15, flat: 3, depressed: -9 };

/** How far a mount stands out. */
export const LevelPic: React.FC<{ level: ParvatObs['level']; on?: boolean }> = ({ level, on }) => {
  const skin = useContext(PalmSkinContext);
  const h = LEVEL_H[level];
  const hill = `M0 28C16 28 20 ${28 - h} 32 ${28 - h}S48 28 64 28`;
  const box = { viewBox: '0 0 64 40', 'aria-hidden': true, className: 'mx-auto block h-10 w-16 max-w-full' } as const;
  if (skin === 'dweep') {
    return (
      <svg {...box}>
        <path d="M0 40V28H64V40Z" fill="#6b9c43" />
        {level === 'raised' && (
          <>
            <path d="M8 29L24 10L30 4L37 10L56 29Z" fill="#8a6148" />
            <path d="M30 4L37 10L44 17L56 29H32Z" fill="#6d4a37" />
            <path d="M22 12L30 4L39 12L35 11L32 15L28 11L25 14Z" fill="#fff" />
          </>
        )}
        {level === 'normal' && <path d="M10 29C20 28 24 14 32 14S46 28 54 29Z" fill="#8a7a4a" />}
        {level === 'flat' && <path d="M8 29C20 24 44 24 56 29Z" fill="#8cb857" />}
        {level === 'depressed' && <ellipse cx="32" cy="32" rx="19" ry="5.5" fill="#2f9fe0" stroke="#ecd9a0" strokeWidth="2.4" />}
        <circle cx="5" cy="30" r="2.6" fill="#3f7434" />
        <circle cx="59" cy="33" r="2.6" fill="#3f7434" />
      </svg>
    );
  }
  if (skin === 'pothi') {
    return (
      <svg {...box}>
        <path d={`${hill}V40H0Z`} fill="#fff3d2" stroke="#4a1c0c" strokeWidth="1.6" />
        {[36, 40, 44, 48, 52].map((x, i) => (
          <path key={x} d={`M${x} ${31 - Math.max(0, h * (1 - i * 0.24))}L${x - 5} 38`} stroke="#4a1c0c" strokeWidth="1" opacity="0.65" />
        ))}
        <path d={hill} fill="none" stroke="#b3261a" strokeWidth="2.6" />
      </svg>
    );
  }
  const fill = skin === 'graha' ? (on ? '#5b3aa8' : '#8a80f0') : 'currentColor';
  return (
    <svg {...box}>
      <path d={`${hill}V40H0Z`} fill={fill} />
    </svg>
  );
};

const LineArt: React.FC<{ box?: string; className?: string; children: React.ReactNode; w?: number }> = ({ box = '0 0 24 24', className = 'h-6 w-6', children, w = 1.8 }) => (
  <svg viewBox={box} className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

/** The eight marks a line or a mount can carry. */
export const MarkPic: React.FC<{ mark: string; className?: string }> = ({ mark, className }) => (
  <LineArt className={className}>
    {mark === 'cross' && <path d="M12 4V20M5 11H19" />}
    {mark === 'star' && <path d="M12 3V21M4.2 7.5L19.8 16.5M19.8 7.5L4.2 16.5" />}
    {mark === 'island' && <path d="M2 12C6 12 7 7 12 7S18 12 22 12M2 12C6 12 7 17 12 17S18 12 22 12" />}
    {mark === 'triangle' && <path d="M12 5L20 19H4Z" />}
    {mark === 'square' && <path d="M5 5H19V19H5Z" />}
    {mark === 'dot' && <circle cx="12" cy="12" r="3.4" fill="currentColor" />}
    {mark === 'chain' && (
      <>
        <ellipse cx="5.6" cy="12" rx="3.6" ry="2.6" />
        <ellipse cx="12" cy="12" rx="3.6" ry="2.6" />
        <ellipse cx="18.4" cy="12" rx="3.6" ry="2.6" />
      </>
    )}
    {mark === 'fork' && <path d="M12 21V12M12 12L5 4M12 12L19 4" />}
  </LineArt>
);

const TIP: Record<AnguliTip, string> = {
  pointed: 'M7 22V11C7 7 10 4 12 2C14 4 17 7 17 11V22',
  conic: 'M7 22V9C7 5 9 2.5 12 2.5S17 5 17 9V22',
  square: 'M7 22V5C7 3.5 8 3 9 3H15C16 3 17 3.5 17 5V22',
  spatulate: 'M8 22V13C8 10 5.5 8 6 5C6.5 2.5 17.5 2.5 18 5C18.5 8 16 10 16 13V22',
  mixed: 'M3 22V12C3 9 5 7 6 6C7 7 9 9 9 12V22M13 22V8C13 5 14.5 4.5 16.5 4.5S20 5 20 8V22',
};
export const TipPic: React.FC<{ tip: AnguliTip }> = ({ tip }) => (
  <LineArt className="h-9 w-9" w={1.5}>
    <path d={TIP[tip]} />
    {tip !== 'mixed' && <path d="M9.6 9.5C9.6 7 10.4 6 12 6S14.4 7 14.4 9.5V11H9.6Z" opacity="0.6" />}
  </LineArt>
);

export const KnotPic: React.FC<{ knots: FingerKnots }> = ({ knots }) => (
  <LineArt className="h-9 w-9" w={1.5}>
    {knots === 'smooth' && <path d="M8 22V6C8 3.5 10 2 12 2S16 3.5 16 6V22M9.5 9H14.5M9.5 15.5H14.5" />}
    {knots === 'knotted' && <path d="M8.5 22V18C6 16.5 6 14.5 8.5 13V11C6.3 9.7 6.3 7.8 8.5 6.6V5C8.5 3 10 2 12 2S15.500 3 15.500 5V6.600C17.700 7.800 17.700 9.700 15.500 11V13C18 14.500 18 16.500 15.500 18V22M9.500 8.800H14.500M9.500 15.500H14.500" />}
    {knots === 'mixed' && <path d="M8.5 22V18C6 16.5 6 14.5 8.5 13V6C8.5 3 10 2 12 2S15.500 3 15.500 6V13C18 14.500 18 16.500 15.500 18V22M9.500 8.800H14.500M9.500 15.500H14.500" />}
  </LineArt>
);

export const ThumbPic: React.FC<{ flex: ThumbFlex }> = ({ flex }) => (
  <LineArt className="h-9 w-9" w={1.5}>
    {flex === 'stiff' && <path d="M8 22V6C8 3.500 9.500 2 12 2S16 3.500 16 6V22M9.500 9H14.500" />}
    {flex === 'medium' && <path d="M6 22L8 11C8.500 6 10.500 2.500 13.500 2.800S17.500 6.500 16 11L15 22M9.500 10L15 11" />}
    {flex === 'flexible' && <path d="M4 22L6 13C7 8 11 3 17 2.500C21 2.200 21.500 5 19 6.500C15.500 8.500 14.500 12 14 22M8 11L14.500 13" />}
  </LineArt>
);

/** Palm and fingers in the proportions of the type. */
export const HandShapePic: React.FC<{ hasta: HastaType }> = ({ hasta }) => {
  const [w, p, f] = hasta === 'jala' ? [12, 14, 17] : hasta === 'vayu' ? [14.5, 14, 16] : hasta === 'prithvi' ? [19, 15, 10] : [16.5, 14.5, 13];
  const x = 17 - w / 2;
  const u = w / 4;
  const top = 38 - p;
  const len = [0.78, 0.95, 1, 0.9];
  return (
    <LineArt box="0 0 36 40" className="h-11 w-10" w={1.4}>
      <path
        d={`M${x} 38V${top}${len
          .map((l, i) => `V${(top - f * l + u / 2).toFixed(1)}A${u / 2} ${u / 2} 0 0 1 ${(x + u * (i + 1)).toFixed(1)} ${(top - f * l + u / 2).toFixed(1)}V${top}`)
          .join('')}V${top + 3}L${x + w + 5} ${top + 1}C${x + w + 8} ${top} ${x + w + 8} ${top + 4} ${x + w + 5} ${top + 6}L${x + w} ${top + 11}V38Z`}
      />
    </LineArt>
  );
};

export const WristPic: React.FC<{ n: number }> = ({ n }) => (
  <LineArt className="h-8 w-8" w={1.6}>
    <path d="M5 2C6 8 6 16 5 22M19 2C18 8 18 16 19 22" opacity="0.55" />
    {Array.from({ length: n }, (_, i) => (
      <path key={i} d={`M7 ${16.5 - i * 3.8}C10 ${18 - i * 3.8} 14 ${18 - i * 3.8} 17 ${16.5 - i * 3.8}`} />
    ))}
  </LineArt>
);

/** Figures the old books name on a hand; books, verses and meanings stand in palmBook.ts. */
export const FIGURE_IDS = ['shankha', 'chakra', 'padma', 'matsya', 'dhwaja', 'chhatra', 'kalasha', 'ankusha', 'vajra', 'khadga', 'dhanush', 'trishula', 'mandira', 'swastika', 'ratha', 'asana', 'dhala', 'vina'] as const;
export type FigureId = (typeof FIGURE_IDS)[number];

const spokes = (cx: number, cy: number, a: number, b: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i * 2 * Math.PI) / n;
    return `M${(cx + a * Math.cos(t)).toFixed(1)} ${(cy + a * Math.sin(t)).toFixed(1)}L${(cx + b * Math.cos(t)).toFixed(1)} ${(cy + b * Math.sin(t)).toFixed(1)}`;
  }).join('');

export const FigurePic: React.FC<{ id: FigureId; className?: string }> = ({ id, className = 'h-20 w-20' }) => (
  <svg viewBox="0 0 92 96" className={`shrink-0 ${className}`} fill="var(--palm-fig, none)" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {id === 'shankha' && (
      <>
        <path d="M38 8C54 10 66 24 64 42C62 58 50 66 42 78C38 84 34 88 30 90C32 80 28 74 24 66C14 52 16 34 26 24C32 18 32 12 38 8Z" />
        <path d="M38 8C44 18 36 24 40 32S28 40 40 48 30 58 42 78M26 24C38 26 50 24 58 20M18 40C34 44 52 40 64 36M20 56C34 60 50 56 60 52" fill="none" />
      </>
    )}
    {id === 'chakra' && (
      <>
        <circle cx="46" cy="48" r="36" />
        <circle cx="46" cy="48" r="29" />
        <circle cx="46" cy="48" r="8" />
        <path d={spokes(46, 48, 8, 29, 12)} fill="none" />
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={46 + 40 * Math.cos((i * Math.PI) / 6)} cy={48 + 40 * Math.sin((i * Math.PI) / 6)} r="3" />
        ))}
      </>
    )}
    {id === 'padma' && (
      <>
        <path d="M46 66C28 66 12 54 8 38C18 36 24 38 29 44M46 66C64 66 80 54 84 38C74 36 68 38 63 44" />
        <path d="M46 66C34 58 24 42 26 24C38 28 42 36 44 44M46 66C58 58 68 42 66 24C54 28 50 36 48 44" />
        <path d="M46 14C58 28 58 48 46 66C34 48 34 28 46 14Z" />
        <path d="M18 72Q46 86 74 72" fill="none" />
      </>
    )}
    {id === 'trishula' && (
      <>
        <path d="M46 90V6M46 6L41 16H51Z" />
        <path d="M46 46C28 46 22 34 24 12M24 12L18 22H28ZM46 46C64 46 70 34 68 12M68 12L64 22H74Z" fill="none" />
        <path d="M38 52H54V58H38Z" />
      </>
    )}
    {id === 'dhala' && (
      <>
        <circle cx="46" cy="48" r="38" />
        <circle cx="46" cy="48" r="30" />
        <circle cx="46" cy="48" r="9" />
        {[45, 135, 225, 315].map((a) => (
          <circle key={a} cx={46 + 20 * Math.cos((a * Math.PI) / 180)} cy={48 + 20 * Math.sin((a * Math.PI) / 180)} r="3.6" />
        ))}
      </>
    )}
    {id === 'vina' && (
      <>
        <path d="M22 78L68 14M27 82L73 18" fill="none" />
        <circle cx="27" cy="72" r="16" />
        <circle cx="66" cy="26" r="10" />
        <path d="M68 14C70 6 80 4 82 12C83 17 78 19 75 17M36 60L42 64M42 51L48 55M48 43L54 47M54 35L60 39" fill="none" />
      </>
    )}
    {id === 'kalasha' && (
      <>
        <path d="M30 36C12 44 10 72 32 84H60C82 72 80 44 62 36Z" />
        <path d="M28 30H64V37H28ZM17 56Q46 64 75 56" />
        <path d="M46 26C34 24 26 18 22 8C34 8 42 14 46 26ZM46 26C58 24 66 18 70 8C58 8 50 14 46 26ZM46 26C40 16 42 8 46 3C50 8 52 16 46 26Z" />
      </>
    )}
    {id === 'asana' && (
      <>
        <path d="M22 48C18 24 30 10 46 6C62 10 74 24 70 48Z" />
        <path d="M14 48H78V60H14ZM20 60L16 88M72 60L76 88M20 74H72" />
        <circle cx="46" cy="28" r="8" />
      </>
    )}
    {id === 'matsya' && (
      <>
        <path d="M8 48C22 26 50 24 68 44L86 30C82 42 82 54 86 66L68 52C50 72 22 70 8 48Z" />
        <circle cx="22" cy="44" r="2.6" />
        <path d="M32 34Q40 48 32 62M42 40Q46 44 42 49M52 40Q56 44 52 49M47 49Q51 53 47 58M38 30Q48 14 58 34M40 66Q46 78 54 62" fill="none" />
      </>
    )}
    {id === 'dhwaja' && (
      <>
        <path d="M20 90V8" />
        <circle cx="20" cy="6" r="3" />
        <path d="M20 14C36 6 48 24 80 16L64 32L80 48C48 56 36 38 20 46Z" />
        <path d="M10 90H30" />
      </>
    )}
    {id === 'chhatra' && (
      <>
        <path d="M8 46C10 24 26 12 46 12S82 24 84 46C78 40 70 40 65 46C60 40 51 40 46 46C41 40 32 40 27 46C22 40 14 40 8 46Z" />
        <path d="M46 12V5M46 46V82C46 92 33 92 33 82M46 12C36 22 28 32 27 46M46 12C56 22 64 32 65 46" fill="none" />
      </>
    )}
    {id === 'ankusha' && (
      <>
        <path d="M40 92V28M46 92V28M40 92H46" fill="none" />
        <path d="M37 28L43 4L49 28Z" />
        <path d="M46 34C66 28 76 42 66 58C68 46 62 40 46 44Z" />
        <path d="M37 60H49M37 76H49" />
      </>
    )}
    {id === 'vajra' && (
      <>
        <path d="M40 42H52V54H40Z" />
        <path d="M46 42C24 36 24 16 46 6C68 16 68 36 46 42ZM46 54C24 60 24 80 46 90C68 80 68 60 46 54Z" />
        <path d="M46 6V42M46 54V90M46 42C38 34 38 18 46 6C54 18 54 34 46 42M46 54C38 62 38 78 46 90C54 78 54 62 46 54" fill="none" />
      </>
    )}
    {id === 'khadga' && (
      <>
        <path d="M40 64V24C40 16 43 10 46 4C49 10 52 16 52 24V64Z" />
        <path d="M46 16V60" fill="none" />
        <path d="M28 64H64V70H28ZM42 70H50V84H42Z" />
        <circle cx="46" cy="88" r="4" />
      </>
    )}
    {id === 'dhanush' && (
      <>
        <path d="M24 6C34 10 36 18 44 26C62 38 62 58 44 70C36 78 34 86 24 90" fill="none" />
        <path d="M28 8C38 12 40 18 47 24C68 38 68 58 47 72C40 78 38 84 28 88" fill="none" />
        <path d="M26 7V89M10 48H80M80 48L70 43M80 48L70 53M10 48L16 43M10 48L16 53" fill="none" />
      </>
    )}
    {id === 'mandira' && (
      <>
        <path d="M30 60C30 40 36 22 46 12C56 22 62 40 62 60Z" />
        <path d="M46 12V4M46 4L56 7L46 10" />
        <path d="M22 60H70V84H22ZM14 84H78V90H14Z" />
        <path d="M40 84V72C40 66 52 66 52 72V84" />
        <path d="M34 44H58M38 30H54M46 14V60" fill="none" />
      </>
    )}
    {id === 'swastika' && (
      <>
        <path d="M46 14V82M12 48H80M46 14H78M80 48V80M46 82H14M12 48V16" fill="none" strokeWidth="5" />
        {([[30, 32], [62, 32], [30, 64], [62, 64]] as const).map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" />
        ))}
      </>
    )}
    {id === 'ratha' && (
      <>
        <path d="M24 38L46 8L68 38ZM28 38V58M64 38V58M46 8V2L56 5L46 8" />
        <path d="M14 58H78L72 70H20Z" />
        <circle cx="28" cy="78" r="12" />
        <circle cx="64" cy="78" r="12" />
        <path d={spokes(28, 78, 0, 12, 6) + spokes(64, 78, 0, 12, 6)} fill="none" />
      </>
    )}
  </svg>
);

/** An icon of its own for each line: the hand with only that line on it. */
export const LineIcon: React.FC<{ path: readonly (readonly [number, number])[]; className?: string }> = ({ path, className = 'h-5 w-5' }) => {
  const at = path.map(([x, y]) => [((x + 0.76) / 1.06) * 18 + 3, ((0.32 - y) / 1.08) * 18 + 3]);
  let d = `M${at[0][0].toFixed(1)} ${at[0][1].toFixed(1)}`;
  for (let i = 1; i < at.length - 1; i++) d += `Q${at[i][0].toFixed(1)} ${at[i][1].toFixed(1)} ${((at[i][0] + at[i + 1][0]) / 2).toFixed(1)} ${((at[i][1] + at[i + 1][1]) / 2).toFixed(1)}`;
  const e = at[at.length - 1];
  d += `L${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
  return (
    <LineArt className={className} w={2.4}>
      <rect x="2" y="2" width="20" height="20" rx="6" strokeWidth="1.2" opacity="0.5" />
      <path d={d} />
    </LineArt>
  );
};
