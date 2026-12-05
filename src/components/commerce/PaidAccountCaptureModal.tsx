import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Crown, Lock, Mail, Phone, ShieldCheck, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { CommercialPlan, formatPlanPrice } from '../../core/commerce/plans';
import { entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import { compressProfilePhotoFile } from '../common/imageCompress';
import { getSavedUserLocation } from '../../core/geo/mobileLocationService';

/**
 * Global Mandatory Account & Data Protection Gate for Paid Plans:
 * - Mounted once in App.tsx.
 * - Guests browse free features (with ads) with zero friction.
 * - Whenever ANY paid plan / print pack / VIP pass is initiated via
 *   `entitlementService.purchasePlan()`, this gate ensures the user links their
 *   Name + Google Email or Phone (+ optional Photo/City/DOB) first so purchases
 *   and receipts are never lost!
 */
export const PaidAccountCaptureModal: React.FC = () => {
  const { language } = useI18n();
  const state = useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [pendingPlan, setPendingPlan] = useState<CommercialPlan | null>(null);
  const resolverRef = React.useRef<((ok: boolean) => void) | null>(null);

  const savedLoc = getSavedUserLocation();
  const defaultCityName = savedLoc
    ? language === 'or'
      ? savedLoc.nameOr
      : language === 'hi'
      ? savedLoc.nameHi
      : savedLoc.nameEn
    : '';
  const [provider, setProvider] = useState<'google' | 'phone'>('google');
  const [displayName, setDisplayName] = useState('');
  const [contact, setContact] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [homeCity, setHomeCity] = useState('');
  const [birthDob, setBirthDob] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    entitlementService.registerAccountCaptureHandler((plan: CommercialPlan) => {
      return new Promise<boolean>((resolve) => {
        const current = entitlementService.getState().account;
        setProvider(current.provider === 'phone' ? 'phone' : 'google');
        setDisplayName(current.isGuest && current.displayName === 'Guest' ? '' : current.displayName);
        setContact(current.provider === 'phone' ? current.phone || '' : current.email || '');
        setPhotoDataUrl(current.photoDataUrl || '');
        setHomeCity(current.homeCity || defaultCityName);
        setBirthDob(current.birthDob || '');
        setErrorMsg('');
        resolverRef.current = resolve;
        setPendingPlan(plan);
      });
    });

    return () => {
      entitlementService.registerAccountCaptureHandler(null);
      if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
      }
    };
  }, [defaultCityName]);

  const finish = (ok: boolean) => {
    const res = resolverRef.current;
    resolverRef.current = null;
    setPendingPlan(null);
    res?.(ok);
  };

  useEffect(() => {
    if (!pendingPlan || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingPlan]);

  if (!pendingPlan || typeof document === 'undefined') return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressProfilePhotoFile(file, 240, 160_000);
    if (compressed) setPhotoDataUrl(compressed);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    const cleanContact = contact.trim();

    if (cleanName.length < 2) {
      setErrorMsg(
        L(
          'ଦୟାକରି ଆପଣଙ୍କ ସମ୍ପୂର୍ଣ୍ଣ ନାମ ଲେଖନ୍ତୁ (ଅତି କମରେ ୨ ଅକ୍ଷର)।',
          'कृपया अपना पूरा नाम लिखें (कम से कम २ अक्षर)।',
          'Please enter your full name (at least 2 characters).'
        )
      );
      return;
    }

    if (provider === 'google' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContact)) {
      setErrorMsg(
        L(
          'ଦୟାକରି ବୈଧ Google Gmail ଠିକଣା ଲେଖନ୍ତୁ।',
          'कृपया सही Google ईमेल (Gmail) पता दर्ज करें।',
          'Please enter a valid Google Email address.'
        )
      );
      return;
    }

    if (provider === 'phone' && cleanContact.replace(/\D/g, '').length < 10) {
      setErrorMsg(
        L(
          'ଦୟାକରି ୧୦-ଅଙ୍କ ବିଶିଷ୍ଟ ମୋବାଇଲ୍ ନମ୍ବର ଲେଖନ୍ତୁ।',
          'कृपया १० अंकों का सही मोबाइल नंबर दर्ज करें।',
          'Please enter a valid 10-digit mobile number.'
        )
      );
      return;
    }

    entitlementService.signInAccount({
      provider,
      displayName: cleanName,
      email: provider === 'google' ? cleanContact : undefined,
      phone: provider === 'phone' ? cleanContact : undefined,
      photoDataUrl: photoDataUrl || undefined,
      homeCity: homeCity.trim() || undefined,
      homeState: savedLoc?.stateEn || state.account.homeState,
      birthDob: birthDob.trim() || undefined,
    });
    finish(true);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-testid="paid-account-capture-modal"
      className="fixed inset-0 z-[130000] flex items-center justify-center p-3 sm:p-4 bg-black/88 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) finish(false);
      }}
    >
      <div className="w-full max-w-md rounded-3xl border-2 border-amber-400/60 bg-gradient-to-b from-[#131938] via-[#090e21] to-[#040610] p-5 shadow-2xl space-y-4 my-auto">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/45 text-amber-300">
              <Crown className="w-3 h-3" />
              <span>{pendingPlan.title[language]} • {formatPlanPrice(pendingPlan, state.currency)}</span>
            </span>
            <h3 className="text-base sm:text-lg font-black text-white leading-snug">
              {L(
                'ପ୍ଲାନ୍ ସୁରକ୍ଷିତ ରଖିବା ପାଇଁ ଆକାଉଣ୍ଟ ତଥ୍ୟ ଦିଅନ୍ତୁ',
                'पेड प्लान सुरक्षित रखने हेतु खाता विवरण दें',
                'Complete Account Details Before Checkout'
              )}
            </h3>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {L(
                'ଆପଣଙ୍କ କ୍ରୟ, ରସିଦ ଓ VIP ସୁବିଧାକୁ ସବୁଦିନ ପାଇଁ ଆପଣଙ୍କ ନାମ ସହ ଯୋଡ଼ି ରଖିବାକୁ ଏହି ତଥ୍ୟ ଆବଶ୍ୟକ।',
                'आपकी खरीदारी, रसीद और प्लान को हमेशा के लिए आपके खाते से सुरक्षित जोड़ने हेतु विवरण आवश्यक है।',
                'Linking your details ensures your paid unlock, receipts & credits stay safely attached to your account.'
              )}
            </p>
          </div>

          <button
            type="button"
            data-testid="paid-capture-cancel-btn"
            aria-label="Cancel checkout"
            onClick={() => finish(false)}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Profile Photo + Name Row */}
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/35 p-3">
            <label
              htmlFor="paid-capture-photo"
              title={L('ପ୍ରୋଫାଇଲ୍ ଫଟୋ ଯୋଡ଼ନ୍ତୁ', 'प्रोफ़ाइल फ़ोटो लगाएँ', 'Add Profile Photo')}
              className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-amber-400 to-rose-400 p-0.5 cursor-pointer shrink-0"
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-slate-950 flex items-center justify-center">
                {photoDataUrl ? (
                  <img src={photoDataUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <Camera className="w-5 h-5 text-amber-300" />
                )}
              </div>
              <input
                id="paid-capture-photo"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handlePhotoUpload(e)}
              />
            </label>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="text-[10.5px] font-bold text-amber-200">
                {L('ପୂର୍ଣ୍ଣ ନାମ * (ବାଧ୍ୟତାମୂଳକ)', 'पूरा नाम * (अनिवार्य)', 'Full Name * (Required)')}
              </div>
              <input
                type="text"
                data-testid="paid-capture-name-input"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setErrorMsg('');
                }}
                placeholder={L('ଆପଣଙ୍କ ନାମ ଲେଖନ୍ତୁ', 'अपना शुभ नाम लिखें', 'Enter your full name')}
                className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-amber-400 px-3 py-1.5 text-xs text-white outline-none"
              />
            </div>
          </div>

          {/* Google Email vs Phone Method Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/45 border border-white/10">
            <button
              type="button"
              data-testid="paid-capture-method-google"
              onClick={() => {
                setProvider('google');
                setErrorMsg('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                provider === 'google' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Google (Gmail)</span>
            </button>
            <button
              type="button"
              data-testid="paid-capture-method-phone"
              onClick={() => {
                setProvider('phone');
                setErrorMsg('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                provider === 'phone' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Phone (+91)</span>
            </button>
          </div>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-300 mb-1">
              {provider === 'google'
                ? L('Google ଇମେଲ୍ * (ରସିଦ ଓ ରିଷ୍ଟୋର୍ ପାଇଁ)', 'Google ईमेल * (रसीद व बैकअप हेतु)', 'Google Email * (For Receipt & Restore)')
                : L('ମୋବାଇଲ୍ ନମ୍ବର * (WhatsApp/OTP ସୁରକ୍ଷା)', 'मोबाइल नंबर * (खाता व रसीद सुरक्षा)', 'Mobile Number * (For Account & Receipt)')}
            </label>
            <input
              type={provider === 'google' ? 'email' : 'tel'}
              data-testid="paid-capture-contact-input"
              value={contact}
              onChange={(e) => {
                setContact(e.target.value);
                setErrorMsg('');
              }}
              placeholder={provider === 'google' ? 'example@gmail.com' : '+91 98XXXXXXXX'}
              className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-amber-400 px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                {L('ସହର / ରାଜ୍ୟ (ବୈକଳ୍ପିକ)', 'शहर / राज्य (वैकल्पिक)', 'Home City (optional)')}
              </label>
              <input
                type="text"
                data-testid="paid-capture-city-input"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                placeholder={L('ଯଥା: ପୁରୀ / ଭୁବନେଶ୍ୱର', 'जैसे: पुरी / जयपुर', 'City Name')}
                className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-1.5 text-xs text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                {L('ଜନ୍ମ ତାରିଖ (ବୈକଳ୍ପିକ)', 'जन्म तिथि (वैकल्पिक)', 'Birth Date (optional)')}
              </label>
              <input
                type="date"
                data-testid="paid-capture-dob-input"
                value={birthDob}
                onChange={(e) => setBirthDob(e.target.value)}
                className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-1.5 text-xs text-white outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[11px] font-bold text-rose-200">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            data-testid="paid-capture-submit-btn"
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg hover:brightness-105 cursor-pointer flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            <span>
              {L(
                `ତଥ୍ୟ ସେଭ୍ କରି ପେମେଣ୍ଟ (${formatPlanPrice(pendingPlan, state.currency)}) କରନ୍ତୁ →`,
                `डेटा सेव कर पेमेंट (${formatPlanPrice(pendingPlan, state.currency)}) पर जाएँ →`,
                `Save Profile & Pay ${formatPlanPrice(pendingPlan, state.currency)} →`
              )}
            </span>
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[10px] text-emerald-300 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              {L(
                '୩-ଲାଇନ୍ ମେନୁରେ ଆପଣଙ୍କ ଫଟୋ, ପ୍ଲାନ୍ ଓ ରସିଦ ସବୁବେଳେ ଦେଖାଯିବ',
                '३-लाइन मेनू में आपकी फ़ोटो, प्लान व रसीद हमेशा सुरक्षित दिखेंगी',
                'Your Photo, Plan Status & Receipts appear cleanly in the 3-Line Menu'
              )}
            </span>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
