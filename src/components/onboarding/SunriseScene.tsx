// The river at sunrise from the welcome screen, for the language and place steps. The look (class
// djw…) lives in index.html, because the welcome screen needs it before the app's code is there.
import React from 'react';

const RAYS = 'M0 0L-380 -8 -375 -59zM0 0L-365 -105 -352 -144zM0 0L-323 -201 -309 -221zM0 0L-217 -312 -197 -325zM0 0L-153 -348 -122 -360zM0 0L-69 -374 -35 -378zM0 0L8 -380 55 -376zM0 0L111 -363 134 -356zM0 0L197 -325 218 -311zM0 0L282 -255 313 -216zM0 0L344 -161 352 -143zM0 0L369 -90 378 -38z';
const BIRDS = 'M25 10q4-3 7 2q3-5 7-2M42 19q3-3 6 2q3-5 6-2M57 15q2-3 5 1q2-4 5-1M10 21q3-3 6 2q3-5 6-2M71 23q2-3 4 1q2-4 4-1';
/** Light on the water: two groups that glitter in turn. [path, line width, opacity] */
const GLINTS: ReadonlyArray<ReadonlyArray<readonly [string, number, number]>> = [
  [
    ['M114 18h7M89 52h12M108 67h6M97 84h13M116 77h17M102 27h16M106 91h15M104 94h13M105 26h7M105 47h12M106 27h10M114 33h5M86 85h9M92 99h21M98 16h13M124 94h13M97 84h15', 1.2, 0.9],
    ['M78 184h27M99 148h13M98 176h17M75 116h19M93 136h16M107 148h16M82 147h8M88 104h17M52 137h11M136 148h18M99 182h14M127 149h17M94 126h17M140 191h27M99 184h25M71 177h18M97 105h22', 1.9, 0.6],
    ['M110 249h23M133 229h18M69 246h22M78 198h14M50 212h28M61 271h33M127 219h11M74 197h9M96 267h28M118 228h11M86 210h16M95 263h23M94 226h19M104 235h15M128 205h14M72 253h32M111 197h25', 2.6, 0.35],
  ],
  [
    ['M111 96h8M100 84h18M96 69h15M121 60h8M88 46h19M117 95h15M107 47h6M108 49h10M113 41h12M101 27h5M109 36h18M117 69h8M106 90h21M80 77h18M131 39h7M97 77h17M89 49h18', 1.2, 0.9],
    ['M93 148h24M132 134h16M66 154h26M87 169h15M105 166h12M96 186h16M152 191h25M71 148h19M101 130h11M132 149h9M85 178h24M119 186h10M137 162h14M108 122h17M95 181h14M114 120h20M92 103h13', 1.9, 0.6],
    ['M89 211h32M88 197h26M102 197h13M146 212h26M187 232h14M122 198h17M100 253h19M88 198h19M90 268h31M23 277h31M108 240h18M138 205h20M130 278h22M132 244h14M96 286h23M134 197h22M110 208h13', 2.6, 0.35],
  ],
];

/** 'lang': the Sun has just left the water. 'place': it stands higher. */
export const SunriseScene: React.FC<{ part: 'lang' | 'place' }> = ({ part }) => (
  <div aria-hidden="true" data-testid="sunrise-scene" data-part={part} className="djw" style={{ '--hz': '70%' } as React.CSSProperties}>
    <img className="djw-cloud" src="/textures/welcome/cloud.webp" alt="" />
    <div className="djw-sun">
      <i className="g" />
      <svg viewBox="-380 -380 760 760">
        <defs>
          <radialGradient id="djw-ray-step" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="380">
            <stop stopColor="#fff3c8" stopOpacity=".42" />
            <stop offset=".45" stopColor="#fff3c8" stopOpacity=".16" />
            <stop offset="1" stopColor="#fff3c8" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path fill="url(#djw-ray-step)" d={RAYS} />
      </svg>
      <i className="d" />
    </div>
    <div className="djw-water" />
    <img className="djw-land" src="/textures/welcome/ghat.webp" alt="" width={780} height={600} />
    <svg className="djw-glint" viewBox="0 0 220 300" fill="none" stroke="#fff4cf" strokeLinecap="round">
      {GLINTS.map((group, i) => (
        <g key={i}>
          {group.map(([d, w, o]) => (
            <path key={d} d={d} strokeWidth={w} opacity={o} />
          ))}
        </g>
      ))}
    </svg>
    <svg className="djw-birds" viewBox="0 0 96 34" fill="none" stroke="#6a3f74" strokeWidth="1.5" strokeLinecap="round">
      <path d={BIRDS} />
    </svg>
  </div>
);
