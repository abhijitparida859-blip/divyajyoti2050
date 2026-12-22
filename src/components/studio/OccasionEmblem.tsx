import type { ReactNode } from 'react';

/** What an occasion is about, drawn by the app: the picture of a tile then says it without reading. */
export type EmblemKind = 'wedding' | 'birthday' | 'anniversary' | 'griha_pravesh' | 'sanskar_invite' | 'congrats' | 'shraddhanjali' | 'festival';

const GOLD = '#f5b83d';
const DEEP = '#8a3b12';

const ART: Record<EmblemKind, ReactNode> = {
  // Kalash with mango leaves and a coconut
  wedding: (
    <>
      <path d="M20 30c-5 4-7 9-5 15 2 6 8 9 17 9s15-3 17-9c2-6 0-11-5-15z" fill="#d97706" />
      <path d="M18 40c4 3 9 4 14 4s10-1 14-4l1 4c-4 3-9 4-15 4s-11-1-15-4z" fill="#b91c1c" />
      <rect x="21" y="26" width="22" height="5" rx="2" fill={GOLD} />
      <path d="M32 26c-4-6-10-8-15-7 2 5 8 8 15 7zM32 26c4-6 10-8 15-7-2 5-8 8-15 7z" fill="#2f9e44" />
      <path d="M32 26c-4-4-6-9-5-14 5 3 7 8 5 14zM32 26c4-4 6-9 5-14-5 3-7 8-5 14z" fill="#37b24d" />
      <ellipse cx="32" cy="18" rx="6" ry="7" fill="#7c4a21" />
      <path d="M32 9c-1 2-1 3 0 5 1-2 1-3 0-5z" fill="#a9713d" />
      <circle cx="26" cy="37" r="1.4" fill="#fff3bf" />
      <circle cx="32" cy="38" r="1.4" fill="#fff3bf" />
      <circle cx="38" cy="37" r="1.4" fill="#fff3bf" />
    </>
  ),
  birthday: (
    <>
      <rect x="13" y="36" width="38" height="17" rx="4" fill="#c2255c" />
      <path d="M13 40c3 4 6 4 9.500 0 3 4 6 4 9.500 0 3 4 6 4 9.500 0 3 4 6 4 9.500 0v-1a4 4 0 0 0-4-4H17a4 4 0 0 0-4 4z" fill="#fff0f6" />
      <rect x="19" y="25" width="26" height="11" rx="3" fill="#f783ac" />
      <path d="M19 28c2 3 5 3 6.500 0 2 3 5 3 6.500 0 2 3 5 3 6.500 0 2 3 5 3 6.500 0v-1a3 3 0 0 0-3-3H22a3 3 0 0 0-3 3z" fill="#fff" />
      <g>
        <rect x="24" y="16" width="2.600" height="8" fill="#4dabf7" />
        <rect x="30.700" y="16" width="2.600" height="8" fill={GOLD} />
        <rect x="37.400" y="16" width="2.600" height="8" fill="#51cf66" />
        <path d="M25.300 8c-3 4-2 7 0 7s3-3 0-7zM32 8c-3 4-2 7 0 7s3-3 0-7zM38.700 8c-3 4-2 7 0 7s3-3 0-7z" fill="#ff922b" />
      </g>
      <rect x="9" y="53" width="46" height="3" rx="1.500" fill={GOLD} />
    </>
  ),
  anniversary: (
    <>
      <circle cx="25" cy="38" r="12" fill="none" stroke={GOLD} strokeWidth="4.500" />
      <circle cx="39" cy="38" r="12" fill="none" stroke="#e8c27a" strokeWidth="4.500" />
      <path d="M30.500 28.500a12 12 0 0 1 6.500 9.500" fill="none" stroke={GOLD} strokeWidth="4.500" />
      <path d="M25 26l-5-6 2.500-4h5l2.500 4z" fill="#a5d8ff" stroke="#fff" strokeWidth="1" />
      <path d="M45 20c-3-3-7 0-5 4 1 2 5 5 5 5s4-3 5-5c2-4-2-7-5-4z" fill="#e03131" />
    </>
  ),
  griha_pravesh: (
    <>
      <path d="M8 32 32 11l24 21-3 3-21-18-21 18z" fill="#c92a2a" />
      <path d="M15 33 32 18.500 49 33v20H15z" fill="#fff3bf" />
      <rect x="27" y="37" width="10" height="16" rx="1" fill={DEEP} />
      <circle cx="34.500" cy="45" r="1" fill={GOLD} />
      <rect x="18.500" y="37" width="6" height="7" fill="#74c0fc" />
      <rect x="39.500" y="37" width="6" height="7" fill="#74c0fc" />
      <path d="M24 34c3 3 5 3 8 0 3 3 5 3 8 0" fill="none" stroke="#f76707" strokeWidth="2.400" strokeLinecap="round" />
      <circle cx="28" cy="36.500" r="1.500" fill={GOLD} />
      <circle cx="36" cy="36.500" r="1.500" fill={GOLD} />
      <rect x="11" y="53" width="42" height="3" rx="1.500" fill="#2b8a3e" />
    </>
  ),
  // A swinging cradle
  sanskar_invite: (
    <>
      <path d="M12 54 18 12M52 54 46 12M16 14h32" stroke={DEEP} strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M24 15 19 34M40 15l5 19" stroke={GOLD} strokeWidth="1.800" />
      <path d="M16 33h32c0 9-6 14-16 14s-16-5-16-14z" fill="#e64980" />
      <path d="M16 33h32v3.500H16z" fill="#ffdeeb" />
      <circle cx="27" cy="29.500" r="5" fill="#ffd8a8" />
      <path d="M31 33c1-5 5-6 12-4l3 4z" fill="#74c0fc" />
      <path d="M25 30q2 1.600 4 0" stroke={DEEP} strokeWidth="1" fill="none" strokeLinecap="round" />
      <circle cx="32" cy="19" r="2" fill="#fcc419" />
      <circle cx="28" cy="20" r="1.500" fill="#51cf66" />
      <circle cx="36" cy="20" r="1.500" fill="#ff6b6b" />
    </>
  ),
  congrats: (
    <>
      <path d="M20 13h24v11c0 9-5 15-12 15s-12-6-12-15z" fill={GOLD} />
      <path d="M20 16h-8c0 8 3 13 10 13M44 16h8c0 8-3 13-10 13" fill="none" stroke="#e8960c" strokeWidth="3" />
      <path d="M29.500 38h5v7h-5z" fill="#e8960c" />
      <path d="M22 45h20l2 8H20z" fill={DEEP} />
      <path d="m32 17 2.300 4.600 5 .7-3.600 3.600.8 5-4.500-2.300-4.500 2.300.8-5-3.600-3.600 5-.7z" fill="#fff" />
      <path d="m10 9 1.200 2.800L14 13l-2.800 1.200L10 17l-1.200-2.800L6 13l2.800-1.200zM54 33l1.200 2.800L58 37l-2.800 1.200L54 41l-1.200-2.800L50 37l2.800-1.200z" fill="#fff3bf" />
    </>
  ),
  // One lamp and white flowers: quiet
  shraddhanjali: (
    <>
      <path d="M32 9c-7 9-6 17 0 19 6-2 7-10 0-19z" fill="#ffa94d" />
      <path d="M32 16c-3 5-3 9 0 11 3-2 3-6 0-11z" fill="#fff3bf" />
      <path d="M13 31c3 12 10 16 19 16s16-4 19-16c-5 3-11 4-19 4s-14-1-19-4z" fill="#b5651d" />
      <path d="M13 31c5 3 11 4 19 4s14-1 19-4c-4-2-10-3-19-3s-15 1-19 3z" fill="#d9914a" />
      {[14, 26, 38, 50].map((x) => (
        <g key={x} fill="#fff">
          <circle cx={x - 2.4} cy="51" r="2.300" />
          <circle cx={x + 2.4} cy="51" r="2.300" />
          <circle cx={x} cy="48.500" r="2.300" />
          <circle cx={x} cy="53.500" r="2.300" />
          <circle cx={x} cy="51" r="1.500" fill="#fcc419" />
        </g>
      ))}
    </>
  ),
  // A page of the calendar with a flower
  festival: (
    <>
      <rect x="11" y="13" width="42" height="42" rx="6" fill="#fff8e7" />
      <path d="M11 26V19a6 6 0 0 1 6-6h30a6 6 0 0 1 6 6v7z" fill="#e03131" />
      <rect x="20" y="8" width="4" height="10" rx="2" fill={GOLD} />
      <rect x="40" y="8" width="4" height="10" rx="2" fill={GOLD} />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="32" cy="33.500" rx="4" ry="6" fill="#f76707" transform={`rotate(${a} 32 40)`} />
      ))}
      <circle cx="32" cy="40" r="4" fill="#ffd43b" />
    </>
  ),
};

export function OccasionEmblem({ kind, className = '' }: { kind: EmblemKind; className?: string }) {
  return (
    <span aria-hidden="true" className={`flex items-center justify-center rounded-full border-2 border-[#ffe3a3] bg-[#fffaf0] shadow-md ${className}`}>
      <svg viewBox="0 0 64 64" className="h-[78%] w-[78%]" focusable="false">
        {ART[kind]}
      </svg>
    </span>
  );
}
