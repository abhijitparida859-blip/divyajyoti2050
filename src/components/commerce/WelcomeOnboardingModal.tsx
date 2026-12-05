import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Check, Globe, MapPin, ShieldCheck, Sparkles, UserCheck, X } from 'lucide-react';
import { Language, useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { compressProfilePhotoFile } from '../common/imageCompress';
import { DivyaJyotiBrandLogo } from '../common/DivyaJyotiBrandLogo';
import { getSavedUserLocation } from '../../core/geo/mobileLocationService';
import { calculatePanjika } from '../../core/panjika/panjika_engine';

interface WelcomeOnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

const SACRED_AVATARS = [
  { id: 'lotus', emoji: '🪷', label: { or: 'ପଦ୍ମ', hi: 'कमल', en: 'Lotus' } },
  { id: 'om', emoji: '🕉️', label: { or: 'ଓଁ', hi: 'ॐ', en: 'Om' } },
  { id: 'diya', emoji: '🪔', label: { or: 'ଦୀପ', hi: 'दीपक', en: 'Diya' } },
  { id: 'chakra', emoji: '☸️', label: { or: 'ଚକ୍ର', hi: 'चक्र', en: 'Chakra' } },
] as const;

export const WelcomeOnboardingModal: React.FC<WelcomeOnboardingModalProps> = ({ open, onClose }) => {
  const { language, setLanguage, tTithiFromKey } = useI18n();
  const commerce = useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const savedLoc = getSavedUserLocation();
  const savedCityName = savedLoc
    ? language === 'or'
      ? savedLoc.nameOr
      : language === 'hi'
      ? savedLoc.nameHi
      : savedLoc.nameEn
    : '';
  const savedStateName = savedLoc?.stateEn || 'Odisha';
  const cityDisplay = savedCityName ? `${savedCityName}${savedLoc?.stateEn ? `, ${savedLoc.stateEn}` : ''}` : 'Puri, Odisha';
  const livePanjika = calculatePanjika(new Date(), savedLoc?.lat ?? 19.8135, savedLoc?.lon ?? 85.8312);

  const [displayName, setDisplayName] = useState<string>(() =>
    commerce.account.isGuest && commerce.account.displayName === 'Guest' ? '' : commerce.account.displayName
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string>(commerce.account.photoDataUrl || '');
  const [avatarPresetId, setAvatarPresetId] = useState<string>(commerce.account.avatarPresetId || 'lotus');
  const [showQuickSignIn, setShowQuickSignIn] = useState(false);
  const [provider, setProvider] = useState<'google' | 'phone'>('google');
  const [contact, setContact] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    const latest = entitlementService.getState().account;
    setDisplayName(latest.isGuest && latest.displayName === 'Guest' ? '' : latest.displayName);
    setPhotoDataUrl(latest.photoDataUrl || '');
    setAvatarPresetId(latest.avatarPresetId || 'lotus');
    setShowQuickSignIn(false);
    setErrorMsg('');
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        entitlementService.updateUserProfile({ welcomeSeen: true });
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const hr = new Date().getHours();
  const timeGreeting =
    hr < 12
      ? L('ଶୁଭ ସକାଳ', 'सुप्रभात', 'Good Morning')
      : hr < 17
      ? L('ଶୁଭ ମଧ୍ୟାହ୍ନ', 'शुभ दोपहर', 'Good Afternoon')
      : L('ଶୁଭ ସନ୍ଧ୍ୟା', 'शुभ संध्या', 'Good Evening');

  const trimmedName = displayName.trim();
  const activeAvatar = SACRED_AVATARS.find((a) => a.id === avatarPresetId) || SACRED_AVATARS[0];

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressProfilePhotoFile(file, 240, 160_000);
    if (compressed) {
      setPhotoDataUrl(compressed);
      entitlementService.updateUserProfile({ photoDataUrl: compressed });
    }
  };

  const handleGuestContinue = () => {
    entitlementService.updateUserProfile({
      displayName: trimmedName || (commerce.account.isGuest ? 'Guest' : commerce.account.displayName),
      photoDataUrl: photoDataUrl || undefined,
      avatarPresetId,
      homeCity: savedCityName || commerce.account.homeCity || 'Puri',
      homeState: savedStateName || commerce.account.homeState || 'Odisha',
      welcomeSeen: true,
    });
    onClose();
  };

  const handleSignInAndContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = trimmedName;
    const cleanContact = contact.trim();
    if (cleanName.length < 2) {
      setErrorMsg(L('ଦୟାକରି ଆପଣଙ୍କ ନାମ ଲେଖନ୍ତୁ (ଅତି କମରେ ୨ ଅକ୍ଷର)।', 'कृपया अपना पूरा नाम लिखें (कम से कम २ अक्षर)।', 'Please enter your name (at least 2 characters).'));
      return;
    }
    if (provider === 'google' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContact)) {
      setErrorMsg(L('ଦୟାକରି ସଠିକ୍ Gmail ଠିକଣା ଦିଅନ୍ତୁ।', 'कृपया सही Gmail / ईमेल पता लिखें।', 'Please enter a valid Gmail address.'));
      return;
    }
    if (provider === 'phone' && cleanContact.replace(/\D/g, '').length < 10) {
      setErrorMsg(L('ଦୟାକରି ୧୦-ଅଙ୍କ ବିଶିଷ୍ଟ ମୋବାଇଲ୍ ନମ୍ବର ଦିଅନ୍ତୁ।', 'कृपया १० अंकों का मोबाइल नंबर लिखें।', 'Please enter a valid 10-digit mobile number.'));
      return;
    }
    entitlementService.signInAccount({
      provider,
      displayName: cleanName,
      email: provider === 'google' ? cleanContact : undefined,
      phone: provider === 'phone' ? cleanContact : undefined,
      photoDataUrl: photoDataUrl || undefined,
      avatarPresetId,
      homeCity: savedCityName || 'Puri',
      homeState: savedStateName || 'Odisha',
    });
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-testid="welcome-onboarding-modal"
      className="fixed inset-0 z-[10055] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md overflow-y-auto"
    >
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto custom-scrollbar rounded-3xl border-2 border-amber-400/55 bg-gradient-to-b from-[#131836] via-[#0a0f24] to-[#050814] p-5 sm:p-6 shadow-[0_28px_90px_rgba(0,0,0,0.9)] space-y-4 my-auto">
        {/* Close / Skip */}
        <button
          type="button"
          data-testid="welcome-close-btn"
          aria-label="Close welcome screen"
          onClick={handleGuestContinue}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* App Brand & Today's Live Tithi Badge */}
        <div className="flex flex-col items-center text-center gap-2 pt-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-[11px] font-bold text-amber-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{tTithiFromKey(livePanjika.tithi.nameKey)} • {cityDisplay}</span>
          </div>

          {/* Glowing Chakra Profile Photo Ring */}
          <div className="relative mt-1">
            <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-amber-500 via-yellow-200 to-rose-400 shadow-[0_0_28px_rgba(251,191,36,0.45)]">
              <div className="w-full h-full rounded-full overflow-hidden bg-[#0a0f24] flex items-center justify-center border-2 border-[#0a0f24]">
                {photoDataUrl ? (
                  <img
                    src={photoDataUrl}
                    alt={trimmedName || 'User profile'}
                    data-testid="welcome-avatar-img"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-4xl select-none" aria-hidden="true">
                    {activeAvatar.emoji}
                  </span>
                )}
              </div>
            </div>

            <label
              htmlFor="welcome-photo-file"
              title={L('ନିଜ ଫଟୋ ଅପଲୋଡ୍ କରନ୍ତୁ', 'अपनी फ़ोटो लगाएँ', 'Upload Your Photo')}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 border-2 border-[#0a0f24] flex items-center justify-center shadow-lg cursor-pointer hover:scale-105 transition-transform"
            >
              <Camera className="w-4 h-4" />
              <input
                id="welcome-photo-file"
                data-testid="welcome-photo-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handlePhotoPick(e)}
              />
            </label>
          </div>

          {/* Greeting Header */}
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-black font-serif bg-gradient-to-r from-amber-200 via-yellow-100 to-orange-300 bg-clip-text text-transparent">
              🙏 {timeGreeting}, {trimmedName ? `${trimmedName} ` : L('ଭକ୍ତ', 'भक्त', 'Friend')}!
            </h2>
            <p className="text-xs text-slate-300 max-w-md leading-relaxed">
              {L(
                'ଦିବ୍ୟଜ୍ୟୋତିରେ ସ୍ୱାଗତ — ପ୍ରଥମେ ଅତିଥି (Guest) ଭାବରେ ମାଗଣା ପଞ୍ଚାଙ୍ଗ, କ୍ୟାଲେଣ୍ଡର ଓ ଜାତକ ଦେଖନ୍ତୁ। କୌଣସି ପେଡ୍ ପ୍ଲାନ୍ ନେଲେ ଆପଣଙ୍କ ଡାଟା ସୁରକ୍ଷିତ ସେଭ୍ ହେବ।',
                'दिव्यज्योति में स्वागत है — पहले मुफ़्त अतिथि (Guest) रूप में पंचांग, कैलेंडर व कुण्डली देखें। जब भी आप कोई पेड प्लान लेंगे, तब आपका डेटा सुरक्षित सेव होगा।',
                'Welcome to DivyaJyoti — explore Panchang, Vedic Calendar & Kundali free as a Guest. Your account details are collected when you unlock any Paid Plan.'
              )}
            </p>
          </div>
        </div>

        {/* Language Quick Picker + Sacred Avatar Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-black/35 p-3">
          <div className="space-y-1.5">
            <div className="text-[10.5px] font-bold text-amber-300 flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" />
              <span>{L('ଆପ୍ ଭାଷା ବାଛନ୍ତୁ', 'ऐप की भाषा चुनें', 'App Language')}</span>
            </div>
            <div className="flex gap-1.5">
              {([
                { code: 'hi', label: 'हिन्दी' },
                { code: 'or', label: 'ଓଡ଼ିଆ' },
                { code: 'en', label: 'English' },
              ] as const).map((lng) => (
                <button
                  key={lng.code}
                  type="button"
                  onClick={() => setLanguage(lng.code as Language)}
                  className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition-all ${
                    language === lng.code
                      ? 'bg-amber-400 text-slate-950 border-amber-300 font-black'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {lng.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10.5px] font-bold text-amber-300">
              {L('କିମ୍ବା ପବିତ୍ର ପ୍ରତୀକ ବାଛନ୍ତୁ', 'या शुभ प्रतीक चुनें', 'Or Pick Sacred Emblem')}
            </div>
            <div className="flex gap-1.5">
              {SACRED_AVATARS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => {
                    setAvatarPresetId(av.id);
                    setPhotoDataUrl('');
                    entitlementService.updateUserProfile({ avatarPresetId: av.id, photoDataUrl: '' });
                  }}
                  title={av.label[language]}
                  className={`flex-1 py-1 rounded-xl text-base border cursor-pointer transition-all ${
                    !photoDataUrl && avatarPresetId === av.id
                      ? 'bg-amber-400/20 border-amber-300 shadow'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {av.emoji}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Name + Optional Instant Profile Save */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-200">
              {L('ଆପଣଙ୍କ ନାମ (ସ୍ୱାଗତ କାର୍ଡ ଓ ମେନୁ ପାଇଁ)', 'आपका शुभ नाम (वेलकम कार्ड व मेनू हेतु)', 'Your Name (Shown on Welcome & 3-Line Menu)')}
            </label>
            <span className="text-[10px] text-emerald-300 flex items-center gap-1 font-semibold">
              <MapPin className="w-3 h-3" /> {cityDisplay}
            </span>
          </div>
          <input
            type="text"
            data-testid="welcome-name-input"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              setErrorMsg('');
            }}
            placeholder={L('ଯଥା: ଅଭିଜିତ୍ ପରିଡ଼ା (ବୈକଳ୍ପିକ)', 'जैसे: आपका नाम (वैकल्पिक)', 'e.g. Your Name (optional for Guest)')}
            className="w-full rounded-xl bg-black/55 border border-white/15 focus:border-amber-400 px-3.5 py-2.5 text-xs text-white outline-none"
          />

          {/* Primary CTA: Continue Smoothly as Guest */}
          {!showQuickSignIn ? (
            <div className="space-y-2 pt-1">
              <button
                type="button"
                data-testid="welcome-guest-continue-btn"
                onClick={handleGuestContinue}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg hover:brightness-105 cursor-pointer flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>
                  {commerce.account.isGuest
                    ? L('ଅତିଥି (Guest) ଭାବରେ ଆରମ୍ଭ କରନ୍ତୁ →', 'अतिथि (Guest) रूप में शुरू करें →', 'Continue as Guest (Free) →')
                    : L('ପ୍ରୋଫାଇଲ୍ ସେଭ୍ କରି ଆଗକୁ ବଢ଼ନ୍ତୁ →', 'प्रोफ़ाइल सहेज कर आगे बढ़ें →', 'Save Profile & Continue →')}
                </span>
              </button>

              {commerce.account.isGuest ? (
                <button
                  type="button"
                  data-testid="welcome-toggle-signin-btn"
                  onClick={() => setShowQuickSignIn(true)}
                  className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-amber-200 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{L('କିମ୍ବା Google / Mobile ସହ ଏବେ ଆକାଉଣ୍ଟ ଯୋଡ଼ନ୍ତୁ', 'या अभी Google / मोबाइल नंबर से खाता जोड़ें', 'Or Link Google / Phone Account Now (Optional)')}</span>
                </button>
              ) : (
                <div className="text-center text-[11px] font-bold text-emerald-300 flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{L('ଆପଣଙ୍କ ଆକାଉଣ୍ଟ ପୂର୍ବରୁ ସୁରକ୍ଷିତ ଅଛି', 'आपका खाता पहले से सुरक्षित व लिंक्ड है', 'Your verified account is linked & protected')}</span>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSignInAndContinue} className="rounded-2xl border border-emerald-400/35 bg-emerald-950/20 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-emerald-200">
                  {L('ଆକାଉଣ୍ଟ ସଂଯୋଗ କରନ୍ତୁ', 'खाता सुरक्षित जोड़ें', 'Link Google or Mobile')}
                </span>
                <button
                  type="button"
                  onClick={() => setShowQuickSignIn(false)}
                  className="text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer"
                >
                  {L('ଅତିଥି ମୋଡ୍‌କୁ ଫେରନ୍ତୁ', 'Guest मोड पर वापस', 'Back to Guest')}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/45 border border-white/10">
                <button
                  type="button"
                  onClick={() => setProvider('google')}
                  className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${provider === 'google' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-300'}`}
                >
                  Google (Gmail)
                </button>
                <button
                  type="button"
                  onClick={() => setProvider('phone')}
                  className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${provider === 'phone' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-300'}`}
                >
                  Mobile (+91)
                </button>
              </div>
              <input
                type={provider === 'google' ? 'email' : 'tel'}
                value={contact}
                onChange={(e) => {
                  setContact(e.target.value);
                  setErrorMsg('');
                }}
                placeholder={provider === 'google' ? 'yourname@gmail.com' : '+91 98XXXXXXXX'}
                className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
              />
              {errorMsg && <div className="text-[11px] font-bold text-rose-300">{errorMsg}</div>}
              <button
                type="submit"
                data-testid="welcome-signin-submit-btn"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-green-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                {L('ସେଭ୍ କରି ପ୍ରବେଶ କରନ୍ତୁ →', 'खाता सेव कर प्रवेश करें →', 'Save Profile & Enter App →')}
              </button>
            </form>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 pt-1 border-t border-white/10 text-[10px] text-slate-400">
          <DivyaJyotiBrandLogo size="sm" />
          <span>{L('୩-ଲାଇନ୍ ମେନୁରୁ ଯେକୌଣସି ସମୟରେ ଫଟୋ ଓ ତଥ୍ୟ ବଦଳାନ୍ତୁ', '३-लाइन मेनू से कभी भी फ़ोटो व प्रोफ़ाइल बदलें', 'Edit your Photo & Profile anytime in the 3-Line Menu')}</span>
        </div>
      </div>
    </div>,
    document.body
  );
};
