// The user's own round picture in a gold ring: the photo, else the chosen sign, else the first letter
// of the name. Every sign is a picture the app already carries, never an emoji.
import React from 'react';
import { UserRound } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import type { UserAccount } from '../../core/commerce/entitlementService';
import { firstLetter } from '../../core/social/firstLetter';
import { shrineOf } from '../home/sky/shrinePicture';

export const PROFILE_SIGNS = ['diya', 'om', 'lotus', 'surya', 'shrine'] as const;
export type ProfileSign = (typeof PROFILE_SIGNS)[number];

export const SIGN_NAME: Record<ProfileSign, Record<Language, string>> = {
  diya: { or: 'ଦୀପ', hi: 'दीया', en: 'Lamp' },
  om: { or: 'ଓଁ', hi: 'ॐ', en: 'Om' },
  lotus: { or: 'ପଦ୍ମ', hi: 'कमल', en: 'Lotus' },
  surya: { or: 'ସୂର୍ଯ୍ୟ', hi: 'सूर्य', en: 'Sun' },
  shrine: { or: 'ମୋ ରାଜ୍ୟର ମନ୍ଦିର', hi: 'मेरे राज्य का मंदिर', en: 'Shrine of my state' },
};

/** A saved sign; the older "chakra" is the Sun now. */
export function signOf(id: string | undefined): ProfileSign | null {
  if (id === 'chakra') return 'surya';
  return (PROFILE_SIGNS as readonly string[]).includes(id || '') ? (id as ProfileSign) : null;
}

export const isUnnamed = (a: Pick<UserAccount, 'isGuest' | 'displayName'>): boolean => a.isGuest && a.displayName === 'Guest';

const back = (url: string, size: string, position: string): React.CSSProperties => ({ backgroundImage: `url(${url})`, backgroundSize: size, backgroundPosition: position, backgroundRepeat: 'no-repeat' });

/** One sign, filling its parent. */
export const SignPicture: React.FC<{ sign: ProfileSign; language: Language; stateEn: string }> = ({ sign, language, stateEn }) => {
  if (sign === 'om') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        <text x="50" y="68" textAnchor="middle" fontSize="54" fontWeight="700" fill="#ffd98a" style={{ fontFamily: language === 'or' ? "'Noto Sans Oriya',sans-serif" : "'Rozha One','Noto Serif Devanagari',serif" }}>
          {language === 'or' ? 'ଓଁ' : 'ॐ'}
        </text>
      </svg>
    );
  }
  if (sign === 'shrine') {
    const shrine = shrineOf(stateEn);
    return shrine ? <img src={shrine.href} alt="" className="h-full w-full object-contain object-bottom p-[8%] pb-0" /> : null;
  }
  const style = sign === 'diya' ? back('/textures/mala/diya.webp', '205%', '50% 66%') : sign === 'lotus' ? back('/textures/mala/flowers.webp', '800% 200%', '14.2857% 0') : back('/textures/graha/surya.webp', '66%', 'center');
  return <span aria-hidden="true" className={`block ${sign === 'lotus' ? 'm-[12%] h-[76%] w-[76%]' : 'h-full w-full'}`} style={style} />;
};

interface Props {
  language: Language;
  name: string;
  photo?: string;
  sign: ProfileSign | null;
  stateEn: string;
  /** Any CSS length. */
  size: string;
}

export const ProfileFace: React.FC<Props> = ({ language, name, photo, sign, stateEn, size }) => {
  const shown = sign === 'shrine' && !shrineOf(stateEn) ? null : sign;
  return (
    <span className="dj-gold-ring block shrink-0" style={{ width: size, height: size }}>
      <span className="dj-face-ground grid h-full w-full place-items-center overflow-hidden rounded-full">
        {photo ? (
          <img src={photo} alt="" className="h-full w-full object-cover" />
        ) : shown ? (
          <SignPicture sign={shown} language={language} stateEn={stateEn} />
        ) : name ? (
          <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
            <text x="50" y="65" textAnchor="middle" fontSize="44" fontWeight="700" fill="#ffd98a">{firstLetter(name)}</text>
          </svg>
        ) : (
          <UserRound className="h-1/2 w-1/2 text-[#ffd98a]" aria-hidden="true" />
        )}
      </span>
    </span>
  );
};
