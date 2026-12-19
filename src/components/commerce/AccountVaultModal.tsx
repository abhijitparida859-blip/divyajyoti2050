import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import {
  CommerceModalTab,
  OpenCommerceModalDetail,
  entitlementService,
} from '../../core/commerce/entitlementService';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import {
  COMMERCIAL_PLANS,
  CommercialPlan,
  PlanCategory,
  PlanSku,
  findPlanByPlayProductId,
  formatPlanPrice,
  getAllBillingPlans,
  getPlanBySku,
} from '../../core/commerce/plans';
import {
  detectBillingChannel,
  hasProductionBillingConfigured,
} from '../../core/commerce/billingBridge';
import { DivyaJyotiCoBrandStamp, OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { compressProfilePhotoFile } from '../common/imageCompress';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';
import { getLocalizedNativeName } from '../../localization/nameTransliteration';
import {
  X,
  Crown,
  Users,
  Award,
  UserCheck,
  Check,
  ShieldCheck,
  Search,
  Trash2,
  ExternalLink,
  Gift,
  Sparkles,
  Upload,
  RotateCcw,
  Share2,
  Phone,
  Mail,
  Info,
  Camera,
} from 'lucide-react';

interface Props {
  onNavigateJataka?: () => void;
}

export const AccountVaultModal: React.FC<Props> = ({ onNavigateJataka }) => {
  const { language, formatNumber } = useI18n();
  const state = useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<CommerceModalTab>('plans');
  const [planCategory, setPlanCategory] = useState<PlanCategory>('pro');
  const [focusSku, setFocusSku] = useState<PlanSku | undefined>(undefined);
  const [profileKeyCtx, setProfileKeyCtx] = useState<string | undefined>(undefined);
  const [reasonBanner, setReasonBanner] = useState<string | undefined>(undefined);
  const [busySku, setBusySku] = useState<PlanSku | null>(null);
  const [toast, setToast] = useState<string>('');

  // Vault Search
  const [vaultQuery, setVaultQuery] = useState('');

  // Soft Login Form
  const [loginMethod, setLoginMethod] = useState<'google' | 'phone'>('google');
  const [loginName, setLoginName] = useState('');
  const [loginContact, setLoginContact] = useState('');

  // Acharya Studio Form
  const [studioName, setStudioName] = useState(state.acharyaBranding.studioName);
  const [astrologerName, setAstrologerName] = useState(state.acharyaBranding.astrologerName);
  const [studioPhone, setStudioPhone] = useState(state.acharyaBranding.phone);
  const [studioAddress, setStudioAddress] = useState(state.acharyaBranding.address);
  const [studioTagline, setStudioTagline] = useState(state.acharyaBranding.tagline);
  const [studioQrLink, setStudioQrLink] = useState(state.acharyaBranding.qrLink || '');
  const [brandingEnabled, setBrandingEnabled] = useState(state.acharyaBranding.enabled);
  const [logoDataUrl, setLogoDataUrl] = useState(state.acharyaBranding.logoDataUrl || '');
  const [confirmDataWipe, setConfirmDataWipe] = useState(false);
  const [showLegalNotices, setShowLegalNotices] = useState(false);

  useEffect(() => {
    setStudioName(state.acharyaBranding.studioName);
    setAstrologerName(state.acharyaBranding.astrologerName);
    setStudioPhone(state.acharyaBranding.phone);
    setStudioAddress(state.acharyaBranding.address);
    setStudioTagline(state.acharyaBranding.tagline);
    setStudioQrLink(state.acharyaBranding.qrLink || '');
    setBrandingEnabled(state.acharyaBranding.enabled);
    setLogoDataUrl(state.acharyaBranding.logoDataUrl || '');
  }, [state.acharyaBranding]);

  useEffect(() => {
    return entitlementService.onOpenModal((detail: OpenCommerceModalDetail) => {
      // While everything is free for now there is nothing to buy, so the plans tab is hidden.
      setTab(isAppAllFree() && (!detail.tab || detail.tab === 'plans') ? 'vault' : detail.tab || 'plans');
      if (detail.focusSku) {
        const hit = getPlanBySku(detail.focusSku);
        if (hit) setPlanCategory(hit.category);
        setFocusSku(detail.focusSku);
      } else {
        setFocusSku(undefined);
      }
      setProfileKeyCtx(detail.profileKey);
      setReasonBanner(detail.reason);
      setToast('');
      setOpen(true);
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const activeTier = entitlementService.getActiveTier();
  const isAcharya = entitlementService.isAcharya();
  const vaultLimit = entitlementService.getVaultLimit();
  const allFree = isAppAllFree();
  const billingChannel = detectBillingChannel(state.currency);
  const isSandbox = !hasProductionBillingConfigured();

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4200);
  };

  const handleBuy = async (plan: CommercialPlan) => {
    setBusySku(plan.sku);
    try {
      const res = await entitlementService.purchasePlan(plan.sku, profileKeyCtx);
      if (res.success) {
        showToast(
          L(
            `ସଫଳତାର ସହିତ ଅନଲକ୍ ହେଲା: ${plan.title.or}`,
            `सफलतापूर्वक अनलॉक हुआ: ${plan.title.hi}`,
            `Unlocked successfully: ${plan.title.en}`
          )
        );
      } else if (!res.cancelled && res.message) {
        showToast(res.message);
      }
    } finally {
      setBusySku(null);
    }
  };

  const handleSoftSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = loginName.trim();
    const cleanContact = loginContact.trim();
    if (cleanName.length < 2) {
      showToast(L('ଦୟାକରି ଆପଣଙ୍କ ନାମ ଲେଖନ୍ତୁ (ଅତି କମରେ ୨ ଅକ୍ଷର)।', 'कृपया अपना पूरा नाम दर्ज करें।', 'Please enter your full name.'));
      return;
    }
    if (loginMethod === 'google' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContact)) {
      showToast(L('ଦୟାକରି ସଠିକ୍ Gmail ଠିକଣା ଦିଅନ୍ତୁ।', 'कृपया सही Gmail पता दर्ज करें।', 'Please enter a valid Google Email.'));
      return;
    }
    if (loginMethod === 'phone' && cleanContact.replace(/\D/g, '').length < 10) {
      showToast(L('ଦୟାକରି ୧୦-ଅଙ୍କ ବିଶିଷ୍ଟ ମୋବାଇଲ୍ ନମ୍ବର ଦିଅନ୍ତୁ।', 'कृपया १० अंकों का मोबाइल नंबर दर्ज करें।', 'Please enter a valid 10-digit phone number.'));
      return;
    }
    entitlementService.signInAccount({
      provider: loginMethod,
      displayName: cleanName,
      email: loginMethod === 'google' ? cleanContact : undefined,
      phone: loginMethod === 'phone' ? cleanContact : undefined,
    });
    setLoginName('');
    setLoginContact('');
    showToast(
      L(
        'ଆକାଉଣ୍ଟ ସଂଯୁକ୍ତ ହେଲା — ଆପଣଙ୍କ ସମସ୍ତ କୁଣ୍ଡଳୀ ଓ ପ୍ଲାନ୍ ସୁରକ୍ଷିତ ରହିଲା।',
        'खाता जुड़ गया — आपकी सभी कुण्डलियाँ व प्लान सुरक्षित हो गए।',
        'Account linked — all local Kundalis and paid plans are now protected.'
      )
    );
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 160 * 1024) {
      showToast(L('ଲୋଗୋ ଫାଇଲ୍ 160KB ରୁ କମ୍ ହେବା ଉଚିତ।', 'लोगो फ़ाइल 160KB से छोटी होनी चाहिए।', 'Logo image must be under 160KB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const saveBranding = () => {
    entitlementService.updateAcharyaBranding({
      enabled: brandingEnabled,
      studioName: studioName.trim(),
      astrologerName: astrologerName.trim(),
      phone: studioPhone.trim(),
      address: studioAddress.trim(),
      tagline: studioTagline.trim(),
      qrLink: studioQrLink.trim(),
      logoDataUrl,
    });
    showToast(L('ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ ବ୍ରାଣ୍ଡିଂ ସେଭ୍ ହେଲା!', 'आचार्य स्टूडियो ब्रांडिंग सहेजी गई!', 'Acharya Studio branding saved!'));
  };

  const handleReferralShare = async () => {
    const shareUrl = `${window.location.origin}/?ref=${state.account.referralCode}#jataka`;
    const text = L(
      `ଦିବ୍ୟଜ୍ୟୋତି — ଶୁଦ୍ଧ ବୈଦିକ ପଞ୍ଜିକା, କୁଣ୍ଡଳୀ ଓ କ୍ୟାଲେଣ୍ଡର ଦେଖନ୍ତୁ (${state.account.referralCode}): ${shareUrl}`,
      `दिव्यज्योति — शुद्ध वैदिक पंचांग, कुण्डली व कैलेंडर देखें (${state.account.referralCode}): ${shareUrl}`,
      `Explore authentic Vedic Panchang, Kundali & Marriage Match on DivyaJyoti (${state.account.referralCode}): ${shareUrl}`
    );
    try {
      if (navigator.share) {
        await navigator.share({ title: 'DivyaJyoti Vedic Panchang', text, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      /* user dismissed share */
    }
    const res = entitlementService.recordReferralInvite();
    showToast(
      res.earnedCredit
        ? L('ଅଭିନନ୍ଦନ! ୩ ବନ୍ଧୁ ଆମନ୍ତ୍ରଣ ପୂର୍ଣ୍ଣ — ୧ଟି ମାଗଣା ୨୯-ପୃଷ୍ଠା PDF କ୍ରେଡିଟ୍ ମିଳିଲା!', 'बधाई हो! ३ मित्र आमंत्रण पूर्ण — १ मुफ्त २९-पृष्ठ PDF क्रेडिट मिला!', 'Congrats! 3 invites reached — 1 Free 29-Page Full PDF credit added!')
        : L(`ଆମନ୍ତ୍ରଣ ଲିଙ୍କ୍ ସେୟାର ହେଲା (${formatNumber(res.count % 3)}/୩)!`, `आमंत्रण लिंक शेयर हुआ (${formatNumber(res.count % 3)}/३)!`, `Invite shared (${res.count % 3}/3 towards Free Full PDF)!`)
    );
  };

  const filteredVault = state.vault.filter(v => {
    const q = vaultQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      v.nativeName.toLowerCase().includes(q) ||
      v.locName.toLowerCase().includes(q) ||
      (v.relation || '').toLowerCase().includes(q)
    );
  });

  const visiblePlans = (planCategory === 'sachet' ? getAllBillingPlans() : COMMERCIAL_PLANS).filter(
    p => p.category === planCategory
  );

  const tierLabel =
    activeTier === 'acharya'
      ? L('ଆଚାର୍ଯ୍ୟ PRO', 'आचार्य PRO', 'ACHARYA PRO')
      : activeTier === 'pro'
      ? L('ଦିବ୍ୟଜ୍ୟୋତି PRO', 'दिव्यज्योति PRO', 'PRO ACTIVE')
      : L('ମାଗଣା ପ୍ଲାନ୍', 'निःशुल्क प्लान', 'FREE PLAN');

  return createPortal(
    <div
      className="fixed inset-0 z-[120000] flex items-center justify-center p-2 sm:p-5 bg-black/85 backdrop-blur-md"
      onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-3xl border border-amber-400/40 bg-gradient-to-b from-[#0d1428] via-[#070b18] to-[#040710] shadow-[0_28px_80px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-cosmic-950 shrink-0 shadow-lg">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-extrabold text-amber-100 truncate">
                  {L('ଦିବ୍ୟଜ୍ୟୋତି PRO • ପରିବାର ଭଲ୍ଟ ଓ ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ', 'दिव्यज्योति PRO • परिवार वॉल्ट व आचार्य स्टूडियो', 'DivyaJyoti PRO • Family Vault & Acharya Studio')}
                </h3>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                  activeTier === 'acharya'
                    ? 'bg-purple-500/25 border border-purple-400/50 text-purple-200'
                    : activeTier === 'pro'
                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                    : 'bg-white/10 border border-white/15 text-slate-300'
                }`}>
                  {tierLabel}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-400 truncate">
                {state.account.isGuest
                  ? L('ଅତିଥି ମୋଡ୍ (Guest) • ସାଇନ୍ ଇନ୍ କରି କ୍ଲାଉଡ୍ ସିଙ୍କ୍ କରନ୍ତୁ', 'अतिथि मोड (Guest) • क्लाउड सिंक हेतु साइन इन करें', 'Guest Mode • Sign in anytime to sync across devices')
                  : `${state.account.displayName} ${state.account.email || state.account.phone || ''}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 border border-white/10 cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="shrink-0 flex items-center gap-1.5 px-4 sm:px-6 py-2.5 border-b border-white/10 bg-black/25 overflow-x-auto no-scrollbar">
          {([
            { id: 'plans', icon: Crown, label: L('ପ୍ଲାନ୍ ଓ ମୂଲ୍ୟ', 'प्लान व मूल्य', 'Plans & Pricing') },
            { id: 'vault', icon: Users, label: `${L('କୁଣ୍ଡଳୀ ଭଲ୍ଟ', 'कुण्डली वॉल्ट', 'Kundali Vault')} (${formatNumber(state.vault.length)}/${formatNumber(vaultLimit)})` },
            { id: 'acharya', icon: Award, label: L('ଆଚାର୍ଯ୍ୟ ବ୍ରାଣ୍ଡିଂ', 'आचार्य ब्रांडिंग', 'Acharya Studio') },
            { id: 'account', icon: UserCheck, label: L('ଆକାଉଣ୍ଟ ଓ ରେଫରାଲ୍', 'खाता व रेफरल', 'Account & Referrals') },
            { id: 'about', icon: Info, label: L('ପରିଚୟ ଓ ଗୋପନୀୟତା', 'परिचय व गोपनीयता', 'About & Privacy') },
          ] as const).filter(item => !(allFree && item.id === 'plans')).map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                tab === item.id
                  ? 'bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 font-black shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Contextual Reason / Toast Banner */}
        {(reasonBanner || toast) && (
          <div className="shrink-0 px-4 sm:px-6 pt-2.5">
            {toast ? (
              <div className="rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{toast}</span>
              </div>
            ) : reasonBanner ? (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{reasonBanner}</span>
              </div>
            ) : null}
          </div>
        )}

        {/* Main Scrollable Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-5">
          {/* ===== TAB 1: PLANS & PRICING ===== */}
          {tab === 'plans' && (
            <div className="space-y-4">
              {/* Category Selector + Currency Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5 bg-black/45 border border-white/10 p-1 rounded-2xl">
                  {([
                    { id: 'pro', label: L('PRO ପରିବାର (₹୪୯୯/ବର୍ଷ)', 'PRO परिवार (₹४९९/वर्ष)', 'PRO Family (₹499/yr)') },
                    { id: 'sachet', label: L('ସିଙ୍ଗଲ୍ ଓ ପ୍ୟାକ୍ (₹୧୯–₹୯୯)', 'सिंगल व पैक (₹१९–₹९९)', 'Single & Packs (₹19–₹99)') },
                    { id: 'acharya', label: L('ଆଚାର୍ଯ୍ୟ B2B (₹୨,୯୯୯)', 'आचार्य B2B (₹२,९९९)', 'Acharya B2B (₹2,999)') },
                  ] as const).map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setPlanCategory(c.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        planCategory === c.id
                          ? 'bg-amber-400 text-cosmic-950 font-black shadow'
                          : 'text-slate-300 hover:text-amber-200'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center rounded-xl border border-white/15 bg-black/45 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => entitlementService.setCurrency('INR')}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${state.currency === 'INR' ? 'bg-amber-400 text-cosmic-950 font-black' : 'text-slate-300'}`}
                  >
                    INR ₹
                  </button>
                  <button
                    type="button"
                    onClick={() => entitlementService.setCurrency('USD')}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${state.currency === 'USD' ? 'bg-amber-400 text-cosmic-950 font-black' : 'text-slate-300'}`}
                  >
                    USD $
                  </button>
                </div>
              </div>

              {/* Plan Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {visiblePlans.map(plan => {
                  const isFocused = focusSku === plan.sku;
                  const isHighlighted = plan.highlight || isFocused;
                  return (
                    <div
                      key={plan.sku}
                      className={`relative rounded-2xl p-4 border flex flex-col justify-between gap-3 transition-all ${
                        isHighlighted
                          ? 'border-amber-400/70 bg-gradient-to-br from-amber-500/15 via-slate-900/90 to-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.18)]'
                          : 'border-white/12 bg-white/[0.03] hover:border-amber-400/35'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            {plan.badge && (
                              <span className="inline-block text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400 text-cosmic-950 mb-1.5">
                                {plan.badge[language]}
                              </span>
                            )}
                            <h4 className="text-sm font-extrabold text-amber-100 leading-snug">
                              {plan.title[language]}
                            </h4>
                            <p className="text-[11px] text-slate-300 mt-0.5">{plan.subtitle[language]}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xl font-black text-amber-300">
                              {formatPlanPrice(plan, state.currency)}
                            </div>
                            <div className="text-[10px] text-slate-400 font-semibold">
                              {plan.isSubscription
                                ? plan.durationDays === 365
                                  ? L('ପ୍ରତି ବର୍ଷ', 'प्रति वर्ष', 'per year')
                                  : plan.durationDays === 90
                                  ? L('୩ ମାସ ପାଇଁ', '३ माह हेतु', 'per quarter')
                                  : L('ପ୍ରତି ମାସ', 'प्रति माह', 'per month')
                                : L('ଥରେ ମାତ୍ର', 'एक बार', 'one-time')}
                            </div>
                          </div>
                        </div>

                        <ul className="space-y-1.5 pt-1">
                          {plan.features.map((feat, i) => (
                            <li key={i} className="flex items-start gap-2 text-[11px] text-slate-200 leading-snug">
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{feat[language]}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        disabled={busySku !== null}
                        onClick={() => handleBuy(plan)}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-black transition-all cursor-pointer ${
                          isHighlighted
                            ? 'bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 shadow-lg hover:brightness-105'
                            : 'bg-white/10 hover:bg-amber-400 hover:text-cosmic-950 text-amber-100 border border-amber-400/30'
                        } ${busySku === plan.sku ? 'opacity-60' : ''}`}
                      >
                        {busySku === plan.sku
                          ? L('ପ୍ରକ୍ରିୟାକରଣ ଚାଲୁଅଛି…', 'प्रक्रिया जारी…', 'Processing…')
                          : isSandbox
                          ? `${L('ସ୍ୟାଣ୍ଡବକ୍ସ ଅନଲକ୍ ପରୀକ୍ଷା', 'सैंडबॉक्स टेस्ट अनलॉक', 'Test Unlock (Sandbox)')} • ${formatPlanPrice(plan, state.currency)}`
                          : `${L('ଅନଲକ୍ କରନ୍ତୁ', 'अनलॉक करें', 'Unlock Now')} • ${formatPlanPrice(plan, state.currency)}`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Play Store & Payment Policy Transparency Strip */}
              <div className="rounded-2xl border border-white/10 bg-black/40 p-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    {billingChannel === 'android_play_billing'
                      ? L('Google Play Billing (UPI / PhonePe / GPay / Cards) ଦ୍ୱାରା ସୁରକ୍ଷିତ।', 'Google Play Billing (UPI / PhonePe / GPay / Cards) द्वारा सुरक्षित।', 'Secured by Google Play Billing (UPI, PhonePe, GPay, Cards).')
                      : billingChannel === 'web_razorpay'
                      ? L('Razorpay UPI (PhonePe / GPay / Paytm) ଦ୍ୱାରା ସୁରକ୍ଷିତ।', 'Razorpay UPI (PhonePe / GPay / Paytm) द्वारा सुरक्षित।', 'Secured by Razorpay UPI & Cards.')
                      : L('ସ୍ୟାଣ୍ଡବକ୍ସ ପ୍ରିଭ୍ୟୁ ମୋଡ୍: ଲାଇଭ୍ ପେମେଣ୍ଟ ପାଇଁ .env.local ରେ Play Billing / Razorpay କି ଯୋଡ଼ନ୍ତୁ।', 'सैंडबॉक्स प्रीव्यू मोड: लाइव भुगतान हेतु .env.local में Play Billing / Razorpay की जोड़ें।', 'Sandbox Preview Mode: connect Play Billing / Razorpay keys in .env.local for live charges.')}
                  </span>
                </div>
                {state.freeFullPdfCredits > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold text-[10.5px]">
                    {L(`ମାଗଣା Full PDF କ୍ରେଡିଟ୍: ${formatNumber(state.freeFullPdfCredits)}`, `मुफ्त Full PDF क्रेडिट: ${formatNumber(state.freeFullPdfCredits)}`, `Free Full PDF Credits: ${state.freeFullPdfCredits}`)}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* ===== TAB 2: FAMILY / CLIENT KUNDALI VAULT ===== */}
          {tab === 'vault' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={vaultQuery}
                    onChange={e => setVaultQuery(e.target.value)}
                    placeholder={L('ନାମ, ସହର ବା ସମ୍ପର୍କ ଖୋଜନ୍ତୁ…', 'नाम, शहर या संबंध खोजें…', 'Search saved name, city, or relation…')}
                    className="w-full bg-black/50 border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div className="text-xs font-bold text-amber-200 bg-amber-500/10 border border-amber-400/30 px-3 py-2 rounded-xl">
                  {L('ଭଲ୍ଟ ସୀମା:', 'वॉल्ट सीमा:', 'Vault Quota:')} {formatNumber(state.vault.length)} / {formatNumber(vaultLimit)}
                </div>
              </div>

              {filteredVault.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-black/30 p-8 text-center space-y-2">
                  <Users className="w-8 h-8 text-amber-400/70 mx-auto" />
                  <p className="text-xs font-bold text-slate-200">
                    {L('ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି କୁଣ୍ଡଳୀ ସେଭ୍ ହୋଇନାହିଁ।', 'अभी तक कोई कुण्डली सहेजी नहीं गई है।', 'No saved Kundali profiles yet.')}
                  </p>
                  <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                    {L(
                      'ଜନ୍ମ କୁଣ୍ଡଳୀ ପୃଷ୍ଠାରେ "ଭଲ୍ଟରେ ସେଭ୍" ବଟନ୍ କ୍ଲିକ୍ କରି ପରିବାର ବା ଗ୍ରାହକଙ୍କ ଜାତକ ସୁରକ୍ଷିତ ରଖନ୍ତୁ।',
                      'जन्म कुण्डली पृष्ठ पर "वॉल्ट में सहेजें" बटन दबाकर परिवार या क्लाइंट की कुण्डली सुरक्षित रखें।',
                      'Tap "Save to Vault" inside the Kundali page to store family or client charts for 1-tap access.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredVault.map(prof => (
                    <div
                      key={prof.id}
                      className="rounded-2xl border border-white/12 bg-white/[0.03] hover:border-amber-400/40 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {prof.photoDataUrl && (
                          <img
                            src={prof.photoDataUrl}
                            alt={prof.nativeName}
                            className="w-10 h-10 rounded-full object-cover border border-amber-400/60 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-amber-100 truncate">
                            {getLocalizedNativeName(prof.nativeName, language) || prof.nativeName}
                          </div>
                          <div className="text-[11px] text-slate-300 mt-0.5">
                            {formatNumber(prof.dob)} • {formatNumber(prof.tob)} • {prof.locName}
                          </div>
                          {prof.relation && (
                            <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 font-semibold">
                              {prof.relation}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            entitlementService.loadVaultProfileInJataka(prof);
                            onNavigateJataka?.();
                            setOpen(false);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-400 text-cosmic-950 font-black text-[11px] cursor-pointer hover:brightness-105"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{L('ଖୋଲନ୍ତୁ', 'खोलें', 'Open')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => entitlementService.deleteVaultProfile(prof.id)}
                          className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                          title={L('ହଟାନ୍ତୁ', 'हटाएँ', 'Delete')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTier !== 'acharya' && !allFree && (
                <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-amber-100 font-semibold">
                    {activeTier === 'free'
                      ? L('PRO ରେ ୧୫ଟି ପରିବାର କୁଣ୍ଡଳୀ ଓ ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓରେ ୫୦୦+ ଗ୍ରାହକ ଭଲ୍ଟ ପାଆନ୍ତୁ।', 'PRO में १५ परिवार कुण्डली और आचार्य स्टूडियो में ५००+ क्लाइंट वॉल्ट पाएँ।', 'Upgrade to PRO for 15 Family Profiles or Acharya for 500+ Client Vault.')
                      : L('ଜ୍ୟୋତିଷୀମାନଙ୍କ ପାଇଁ ୫୦୦+ ଗ୍ରାହକ ଭଲ୍ଟ + PDF ବ୍ରାଣ୍ଡିଂ — ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ।', 'ज्योतिषियों हेतु ५००+ क्लाइंट वॉल्ट + PDF ब्रांडिंग — आचार्य स्टूडियो।', 'Need 500+ client profiles & PDF studio branding? Explore Acharya Studio.')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('plans');
                      setPlanCategory(activeTier === 'free' ? 'pro' : 'acharya');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-400 text-cosmic-950 font-black text-xs cursor-pointer"
                  >
                    {L('ଅପଗ୍ରେଡ୍ ଦେଖନ୍ତୁ', 'अपग्रेड देखें', 'View Plans')}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ===== TAB 3: ACHARYA WHITE-LABEL STUDIO BRANDING ===== */}
          {tab === 'acharya' && (
            <div className="space-y-4">
              {!isAcharya && (
                <div className="rounded-2xl border border-purple-400/40 bg-purple-500/15 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-black text-purple-200 uppercase tracking-wider">
                      {L('ଆଚାର୍ଯ୍ୟ / ଜ୍ୟୋତିଷୀ B2B ଫିଚର୍', 'आचार्य / ज्योतिषी B2B फीचर', 'Acharya / Astrologer B2B Feature')}
                    </div>
                    <p className="text-xs text-slate-200">
                      {L(
                        'ପ୍ରତିଟି ୨୯-ପୃଷ୍ଠା କୁଣ୍ଡଳୀ ଓ ମେଳକ PDF ରେ ଆପଣଙ୍କ ନିଜ ଜ୍ୟୋତିଷ କେନ୍ଦ୍ରର ନାମ, ଲୋଗୋ, ଠିକଣା ଓ ଫୋନ୍ ପ୍ରିଣ୍ଟ କରନ୍ତୁ।',
                        'प्रत्येक २९-पृष्ठ कुण्डली व मिलान PDF पर अपने ज्योतिष केंद्र का नाम, लोगो, पता व फोन प्रिंट करें।',
                        'Print your own Jyotish Kendra name, logo, phone & address on every exported 29-page Kundali & Milan PDF.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setTab('plans'); setPlanCategory('acharya'); setFocusSku('acharya_annual'); }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 font-black text-xs cursor-pointer shrink-0"
                  >
                    {L('ଆଚାର୍ଯ୍ୟ PRO ଅନଲକ୍', 'आचार्य PRO अनलॉक', 'Unlock Acharya PRO')}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <label className="flex items-center justify-between gap-2 text-xs font-bold text-amber-200">
                    <span>{L('PDF ରେ ମୋର ବ୍ରାଣ୍ଡିଂ ଦେଖାନ୍ତୁ', 'PDF पर मेरी ब्रांडिंग दिखाएँ', 'Enable Custom Branding on PDFs')}</span>
                    <input
                      type="checkbox"
                      checked={brandingEnabled}
                      disabled={!isAcharya}
                      onChange={e => setBrandingEnabled(e.target.checked)}
                      className="w-4 h-4 accent-amber-400 cursor-pointer"
                    />
                  </label>

                  <div className="space-y-2.5 text-xs">
                    <input
                      type="text"
                      disabled={!isAcharya}
                      value={studioName}
                      onChange={e => setStudioName(e.target.value)}
                      placeholder={L('ଜ୍ୟୋତିଷ କେନ୍ଦ୍ରର ନାମ (ଯଥା: ଶ୍ରୀ ଜଗନ୍ନାଥ ଜ୍ୟୋତିଷ କେନ୍ଦ୍ର)', 'ज्योतिष केंद्र का नाम (उदा: श्री जगन्नाथ ज्योतिष केंद्र)', 'Studio Name (e.g., Shri Jagannath Jyotish Kendra)')}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-slate-100 disabled:opacity-50"
                    />
                    <input
                      type="text"
                      disabled={!isAcharya}
                      value={astrologerName}
                      onChange={e => setAstrologerName(e.target.value)}
                      placeholder={L('ଆଚାର୍ଯ୍ୟ / ପଣ୍ଡିତଙ୍କ ନାମ', 'आचार्य / पंडित का नाम', 'Astrologer / Pandit Name')}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-slate-100 disabled:opacity-50"
                    />
                    <input
                      type="text"
                      disabled={!isAcharya}
                      value={studioPhone}
                      onChange={e => setStudioPhone(e.target.value)}
                      placeholder={L('ଫୋନ୍ / WhatsApp ନମ୍ବର', 'फोन / WhatsApp नंबर', 'Phone / WhatsApp Number')}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-slate-100 disabled:opacity-50"
                    />
                    <input
                      type="text"
                      disabled={!isAcharya}
                      value={studioAddress}
                      onChange={e => setStudioAddress(e.target.value)}
                      placeholder={L('ଠିକଣା / ସହର', 'पता / शहर', 'Office Address / City')}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-slate-100 disabled:opacity-50"
                    />
                    <input
                      type="text"
                      disabled={!isAcharya}
                      value={studioTagline}
                      onChange={e => setStudioTagline(e.target.value)}
                      placeholder={L('ଆଶୀର୍ବାଦ / ଟ୍ୟାଗଲାଇନ୍ (ବୈକଳ୍ପିକ)', 'आशीर्वाद / टैगलाइन (वैकल्पिक)', 'Blessing / Tagline (optional)')}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-slate-100 disabled:opacity-50"
                    />
                    <input
                      type="text"
                      disabled={!isAcharya}
                      value={studioQrLink}
                      onChange={e => setStudioQrLink(e.target.value)}
                      placeholder={L('QR ଲିଙ୍କ୍: WhatsApp / UPI ID / Website (ଖାଲି ଥିଲେ ଫୋନରୁ ସ୍ୱୟଂ QR)', 'QR लिंक: WhatsApp / UPI ID / वेबसाइट (खाली रहने पर फोन से स्वतः QR)', 'QR Link: WhatsApp / UPI ID / Website (auto from phone if empty)')}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-slate-100 disabled:opacity-50"
                    />
                    <label className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/15 bg-black/40 text-slate-200 font-semibold ${isAcharya ? 'cursor-pointer hover:border-amber-400/50' : 'opacity-50 pointer-events-none'}`}>
                      <Upload className="w-3.5 h-3.5 text-amber-400" />
                      <span>{L('ଷ୍ଟୁଡିଓ ଲୋଗୋ ଅପଲୋଡ୍ (≤160KB)', 'स्टूडियो लोगो अपलोड (≤160KB)', 'Upload Studio Logo (≤160KB)')}</span>
                      <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={!isAcharya}
                    onClick={saveBranding}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 font-black text-xs disabled:opacity-45 cursor-pointer"
                  >
                    {L('ବ୍ରାଣ୍ଡିଂ ସେଭ୍ କରନ୍ତୁ', 'ब्रांडिंग सहेजें', 'Save Studio Branding')}
                  </button>
                </div>

                {/* Live PDF Cover Header & Footer Preview */}
                <div className="rounded-2xl border border-amber-400/35 bg-[#fffdf7] text-stone-900 p-4 flex flex-col justify-between gap-4 shadow-inner">
                  <div className="text-[10px] font-black uppercase tracking-widest text-amber-800 border-b border-amber-300 pb-1">
                    {L('PDF ପ୍ରିଣ୍ଟ ବ୍ରାଣ୍ଡିଂ ପ୍ରିଭ୍ୟୁ', 'PDF प्रिंट ब्रांडिंग प्रीव्यू', 'Live A4 PDF Branding Preview')}
                  </div>
                  <div className="rounded-lg border-2 border-double border-amber-700 bg-amber-50/70 p-3 flex items-center justify-between gap-2">
                    <div className="flex-1 text-center space-y-1">
                      {logoDataUrl && (
                        <img src={logoDataUrl} alt="Studio Logo" className="w-10 h-10 object-contain mx-auto rounded-full border border-amber-500" />
                      )}
                      <div className="text-sm font-black text-amber-950">
                        {studioName || L('ଆପଣଙ୍କ ଜ୍ୟୋତିଷ କେନ୍ଦ୍ରର ନାମ', 'आपके ज्योतिष केंद्र का नाम', 'Your Jyotish Kendra Name')}
                      </div>
                      <div className="text-[10.5px] font-bold text-stone-700">
                        {astrologerName || L('ପଣ୍ଡିତ / ଆଚାର୍ଯ୍ୟଙ୍କ ନାମ', 'पंडित / आचार्य का नाम', 'Acharya Name')}
                      </div>
                      <div className="text-[9.5px] text-stone-600">
                        {[studioAddress || L('ଆପଣଙ୍କ ସହର / ଜିଲ୍ଲା', 'आपका शहर / ज़िला', 'Your City / State'), studioPhone || '+91 98XXXXXX00'].join(' • ')}
                      </div>
                    </div>
                    <OfflineQrBadge
                      value={resolveSmartQrTarget(studioQrLink, studioPhone || '9876543210')}
                      size={44}
                      caption="SCAN"
                    />
                  </div>
                  <div className="border-t border-amber-500 pt-1.5 flex flex-wrap items-center justify-between gap-1 text-[9px] font-bold text-stone-600">
                    <span>{studioName || 'DivyaJyoti Vedic Jyotish'} {studioPhone ? `• ${studioPhone}` : ''}</span>
                    <DivyaJyotiCoBrandStamp language={language} compact />
                    <span>{L('ପୃଷ୍ଠା ୧ / ୨୯', 'पृष्ठ १ / २९', 'Page 1 / 29')}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===== TAB 4: SOFT ACCOUNT, REFERRALS & RECEIPTS ===== */}
          {tab === 'account' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Soft Login / Cloud Sync Card */}
              <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-extrabold text-amber-200 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-amber-400" />
                    <span>{L('ଆକାଉଣ୍ଟ ପ୍ରୋଫାଇଲ୍ ଓ ସିଙ୍କ୍', 'खाता प्रोफ़ाइल व सिंक', 'Account Profile & Sync')}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      entitlementService.openWelcomeModal();
                    }}
                    className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-[10.5px] font-bold text-amber-200 cursor-pointer"
                  >
                    {L('✨ ସ୍ୱାଗତ ପୃଷ୍ଠା', '✨ वेलकम पेज', '✨ Welcome Card')}
                  </button>
                </div>

                {/* User Photo Ring + Quick Photo Upload */}
                <div className="flex items-center gap-3 rounded-xl bg-black/40 border border-white/10 p-2.5">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-900 border-2 border-amber-400/60 flex items-center justify-center shrink-0">
                    {state.account.photoDataUrl ? (
                      <img src={state.account.photoDataUrl} alt={state.account.displayName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xl">{state.account.displayName.charAt(0).toUpperCase() || '🙏'}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-extrabold text-slate-100 truncate">{state.account.displayName}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {state.account.email || state.account.phone || (state.account.homeCity ? `📍 ${state.account.homeCity}` : L('ଅତିଥି ମୋଡ୍', 'अतिथि मोड', 'Guest Mode'))}
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/40 text-[10.5px] font-bold text-amber-200 cursor-pointer hover:bg-amber-400/30 shrink-0">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{L('ଫଟୋ', 'फ़ोटो', 'Photo')}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const photoDataUrl = await compressProfilePhotoFile(file, 240, 160_000);
                        if (photoDataUrl) {
                          entitlementService.updateUserProfile({ photoDataUrl });
                          showToast(L('✓ ପ୍ରୋଫାଇଲ୍ ଫଟୋ ଅପଡେଟ୍ ହେଲା!', '✓ प्रोफ़ाइल फ़ोटो अपडेट हुई!', '✓ Profile photo updated!'));
                        }
                      }}
                    />
                  </label>
                </div>

                {state.account.isGuest ? (
                  <form onSubmit={handleSoftSignIn} className="space-y-2.5">
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {L(
                        'ଆପଣ ବର୍ତ୍ତମାନ ଅତିଥି (Guest) ମୋଡ୍ ରେ ଅଛନ୍ତି। ପେଡ୍ ପ୍ଲାନ୍ କିଣିବା ବେଳେ କିମ୍ବା ଏଠାରେ ସାଇନ୍ ଇନ୍ କଲେ ଆପଣଙ୍କ ଡାଟା ସୁରକ୍ଷିତ ରହିବ।',
                        'आप अभी अतिथि (Guest) मोड में हैं। कोई भी पेड प्लान लेते समय या यहाँ साइन इन करने पर आपका डेटा सुरक्षित हो जाएगा।',
                        'You started in Guest Mode with zero friction. Sign in here (or automatically at Paid Plan checkout) to protect purchases & Kundali data.'
                      )}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/45 border border-white/10">
                      <button
                        type="button"
                        onClick={() => setLoginMethod('google')}
                        className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${loginMethod === 'google' ? 'bg-amber-400 text-cosmic-950 font-black' : 'text-slate-300'}`}
                      >
                        <Mail className="w-3.5 h-3.5" /> Google
                      </button>
                      <button
                        type="button"
                        onClick={() => setLoginMethod('phone')}
                        className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${loginMethod === 'phone' ? 'bg-amber-400 text-cosmic-950 font-black' : 'text-slate-300'}`}
                      >
                        <Phone className="w-3.5 h-3.5" /> Phone OTP
                      </button>
                    </div>
                    <input
                      type="text"
                      value={loginName}
                      onChange={e => setLoginName(e.target.value)}
                      placeholder={L('ଆପଣଙ୍କ ନାମ', 'आपका नाम', 'Your Name')}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-slate-100"
                    />
                    <input
                      type={loginMethod === 'google' ? 'email' : 'tel'}
                      value={loginContact}
                      onChange={e => setLoginContact(e.target.value)}
                      placeholder={loginMethod === 'google' ? 'name@gmail.com' : '+91 98XXXXXXXX'}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-slate-100"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 font-black text-xs cursor-pointer"
                    >
                      {L('ସାଇନ୍ ଇନ୍ ଓ ଡାଟା ସିଙ୍କ୍ କରନ୍ତୁ', 'साइन इन व डेटा सिंक करें', 'Sign In & Sync Vault')}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-black/40 border border-emerald-500/30 p-3 text-xs space-y-1">
                      <div className="font-bold text-emerald-300">{state.account.displayName}</div>
                      <div className="text-slate-400 text-[11px]">{state.account.email || state.account.phone}</div>
                      {state.account.homeCity && <div className="text-slate-400 text-[11px]">📍 {state.account.homeCity}</div>}
                      <div className="text-[10px] text-slate-400 font-mono">UID: {state.account.uid}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => entitlementService.signOutToGuest()}
                      className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      {L('ସାଇନ୍ ଆଉଟ୍', 'साइन आउट', 'Sign Out')}
                    </button>
                  </div>
                )}

                {isSandbox && (
                  <div className="pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        entitlementService.resetSandboxState();
                        showToast(L('ସ୍ୟାଣ୍ଡବକ୍ସ ରିସେଟ୍ ହେଲା (Free Plan)।', 'सैंडबॉक्स रीसेट हुआ (Free Plan)।', 'Sandbox state reset to Free Plan.'));
                      }}
                      className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-300 font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{L('ସ୍ୟାଣ୍ଡବକ୍ସ Free ପ୍ଲାନ୍ କୁ ରିସେଟ୍ କରନ୍ତୁ', 'सैंडबॉक्स Free प्लान पर रीसेट करें', 'Reset Sandbox to Free Plan')}</span>
                    </button>
                  </div>
                )}

                {/* Play Store Mandatory Restore Purchases & Local Data Deletion Controls */}
                <div className="pt-2.5 border-t border-white/10 space-y-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (typeof window !== 'undefined' && window.DivyaJyotiPlayBilling?.restorePurchases) {
                        const res = await window.DivyaJyotiPlayBilling.restorePurchases();
                        for (const pid of res.productIds) {
                          const matched = findPlanByPlayProductId(pid);
                          if (matched) {
                            entitlementService.applyVerifiedPlan(matched.sku, `RESTORE-${Date.now()}`, 'android_play_billing');
                          }
                        }
                        showToast(
                          res.productIds.length > 0
                            ? L('Google Play କ୍ରୟ ସଫଳତାର ସହ ପୁନଃସ୍ଥାପିତ ହେଲା!', 'Google Play खरीदारी सफलतापूर्वक बहाल हो गई!', 'Google Play purchases restored!')
                            : L('କୌଣସି ପୂର୍ବ ସକ୍ରିୟ କ୍ରୟ ମିଳିଲା ନାହିଁ।', 'कोई पूर्व सक्रिय खरीदारी नहीं मिली।', 'No active Play Store purchases found.')
                        );
                      } else {
                        showToast(L('Google Play ଆପ୍ ଭିତରେ ସ୍ୱୟଂଚାଳିତ ଭାବେ କାମ କରେ।', 'यह सुविधा Google Play Android ऐप में सक्रिय रहती है।', 'Available inside the official Google Play Android app.'));
                      }
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{L('Google Play କ୍ରୟ ପୁନଃସ୍ଥାପନ (Restore Purchases)', 'Google Play खरीदारी बहाल करें (Restore Purchases)', 'Restore Google Play Purchases')}</span>
                  </button>

                  {!confirmDataWipe ? (
                    <button
                      type="button"
                      data-testid="delete-local-data-btn"
                      onClick={() => setConfirmDataWipe(true)}
                      className="w-full py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-300 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{L('ସମସ୍ତ ସ୍ଥାନୀୟ ଡାଟା ଡିଲିଟ୍ କରନ୍ତୁ', 'सभी स्थानीय डेटा हटाएँ (Delete Local Data)', 'Delete / Reset All Local Data')}</span>
                    </button>
                  ) : (
                    <div className="rounded-xl bg-rose-950/60 border border-rose-400/50 p-2.5 space-y-2 text-xs">
                      <p className="text-rose-200 font-semibold">
                        {L(
                          'ନିଶ୍ଚିତ କି? ଏହା ଡିଭାଇସ୍‌ରେ ସେଭ୍ ହୋଇଥିବା ସମସ୍ତ କୁଣ୍ଡଳୀ ଓ ସେଟିଂସ୍ ଲିଭାଇଦେବ।',
                          'क्या आप निश्चित हैं? इससे डिवाइस पर सहेजी गई सभी कुण्डलियाँ व सेटिंग्स मिट जाएँगी।',
                          'Are you sure? This permanently erases all locally saved Kundalis, preferences, and branding on this device.'
                        )}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            entitlementService.deleteAllLocalUserData();
                            setConfirmDataWipe(false);
                            showToast(L('✓ ସମସ୍ତ ସ୍ଥାନୀୟ ଡାଟା ସଫା ହେଲା।', '✓ सभी स्थानीय डेटा मिटा दिया गया।', '✓ All local device data erased.'));
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-rose-500 text-white font-black cursor-pointer"
                        >
                          {L('ହଁ, ଡିଲିଟ୍ କରନ୍ତୁ', 'हाँ, मिटाएँ', 'Yes, Erase All')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDataWipe(false)}
                          className="flex-1 py-1.5 rounded-lg bg-white/10 text-slate-200 font-bold cursor-pointer"
                        >
                          {L('ରଦ୍ଦ', 'रद्द करें', 'Cancel')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Viral Referral Card + Order History */}
              <div className="space-y-3">
                <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-emerald-500/15 via-slate-900 to-slate-950 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-emerald-300 font-extrabold text-sm">
                    <Gift className="w-4 h-4" />
                    <span>{L('୩ ବନ୍ଧୁଙ୍କୁ ସେୟାର -> ୧ ମାଗଣା ୨୯-ପୃଷ୍ଠା PDF!', '३ मित्रों को शेयर -> १ मुफ्त २९-पृष्ठ PDF!', 'Invite 3 Friends -> 1 Free 29-Page PDF!')}</span>
                  </div>
                  <p className="text-[11px] text-slate-200">
                    {L(
                      `ଆପଣଙ୍କ କୋଡ୍: ${state.account.referralCode} • ପ୍ରଗତି: ${formatNumber(state.account.referralCount % 3)}/୩ • ଉପଲବ୍ଧ ମାଗଣା କ୍ରେଡିଟ୍: ${formatNumber(state.freeFullPdfCredits)}`,
                      `आपका कोड: ${state.account.referralCode} • प्रगति: ${formatNumber(state.account.referralCount % 3)}/३ • उपलब्ध मुफ्त क्रेडिट: ${formatNumber(state.freeFullPdfCredits)}`,
                      `Your Code: ${state.account.referralCode} • Progress: ${state.account.referralCount % 3}/3 • Free Credits: ${state.freeFullPdfCredits}`
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={handleReferralShare}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer hover:brightness-105"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{L('ବନ୍ଧୁଙ୍କୁ ଆମନ୍ତ୍ରଣ କରନ୍ତୁ', 'मित्रों को आमंत्रित करें', 'Share Invite Link')}</span>
                  </button>
                </div>

                {state.orders.length > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2">
                    <div className="text-xs font-extrabold text-amber-200">
                      {L('ସମ୍ପ୍ରତି ଅର୍ଡର / ଅନଲକ୍ ତାଲିକା', 'हाल के ऑर्डर / अनलॉक', 'Recent Purchases & Unlocks')}
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                      {state.orders.slice(0, 8).map(o => (
                        <div key={o.orderId} className="flex items-center justify-between text-[11px] bg-black/40 rounded-lg px-2.5 py-1.5">
                          <span className="font-mono text-slate-300 truncate">{o.sku}</span>
                          <span className="font-bold text-amber-300 shrink-0">{o.amountLabel}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===== TAB 5: DEVOTEE-FRIENDLY ABOUT, TRUST & PRIVACY (WITH HIDDEN LEGAL COLLAPSE) ===== */}
          {tab === 'about' && (
            <div className="space-y-4">
              {/* Main Spiritual Trust & Privacy Card */}
              <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-emerald-950/35 via-slate-900 to-cosmic-950 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-300 font-black text-sm sm:text-base">
                    <ShieldCheck className="w-5 h-5 shrink-0" />
                    <span>
                      {L(
                        'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ v3.1',
                        'दिव्यज्योति वैदिक पंचांग v3.1',
                        'DivyaJyoti Vedic Panchang v3.1'
                      )}
                    </span>
                  </div>
                  <span className="text-[10.5px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold">
                    {L('୧୦୦% ସୁରକ୍ଷିତ ଓ ଶୁଦ୍ଧ', '१००% सुरक्षित व शुद्ध', '100% Pure & Private')}
                  </span>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed">
                  {L(
                    'ସମଗ୍ର ଭାରତର ୩୬ଟି ରାଜ୍ୟ ଓ କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ ପାଇଁ ଶୁଦ୍ଧ ବୈଦିକ ପାଞ୍ଜି, କ୍ୟାଲେଣ୍ଡର, ୩୬-ଗୁଣ ଯୋଟକ ମେଳକ, ବିବାହ ନିମନ୍ତ୍ରଣ ଷ୍ଟୁଡିଓ ଓ ଜନ୍ମ କୁଣ୍ଡଳୀ ଇଣ୍ଟରନେଟ୍ ବିନା ମଧ୍ୟ ସୁରୁଖୁରୁରେ କାମ କରେ।',
                    'संपूर्ण भारत के ३६ राज्यों व केंद्रशासित प्रदेशों के लिए शुद्ध वैदिक पंचांग, कैलेंडर, ३६-गुण मिलान, विवाह निमंत्रण स्टूडियो व जन्म कुण्डली बिना इंटरनेट के भी सुचारु रूप से चलते हैं।',
                    'Authentic Indian Panchang, Regional Calendars across 36 States & UTs, 36-Guna Milan, Wedding Invite Studio, and Kundali reports work smoothly even offline.'
                  )}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                  <div className="rounded-xl border border-white/10 bg-black/40 p-3 space-y-1">
                    <div className="font-extrabold text-amber-200">
                      {L('🔒 ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ ସୁରକ୍ଷା', '🔒 व्यक्तिगत डेटा सुरक्षा', '🔒 Your Data Stays Safe')}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {L(
                        'ଆପଣଙ୍କ ଜନ୍ମ ତାରିଖ, ଫଟୋ, ପରିବାର କୁଣ୍ଡଳୀ ଓ ଲୋକେସନ୍ କେବଳ ଆପଣଙ୍କ ଅନୁମତିରେ ସୂର୍ଯ୍ୟୋଦୟ ଓ ବ୍ୟକ୍ତିଗତ ସେବା ପାଇଁ ବ୍ୟବହୃତ ହୁଏ।',
                        'आपकी जन्म तिथि, फ़ोटो, पारिवारिक कुण्डलियाँ और स्थान केवल सूर्योदय व आपकी व्यक्तिगत सेवाओं के लिए सुरक्षित रहते हैं।',
                        'Your birth details, profile photo, family Kundalis, and optional GPS coordinates are strictly used for sunrise timings and your personal reports.'
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-black/40 p-3 space-y-1">
                    <div className="font-extrabold text-amber-200">
                      {L('🕉️ ଶାସ୍ତ୍ରୀୟ ଓ ପର୍ବ ସୂଚନା', '🕉️ शास्त्रीय व पर्व मार्गदर्शन', '🕉️ Vedic Guidance Notice')}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {L(
                        'ତିଥି ଓ ଗ୍ରହ ସ୍ଥିତି ପାରମ୍ପରିକ ଦୃକ୍ ସିଦ୍ଧାନ୍ତ ଅନୁଯାୟୀ ଗଣନା କରାଯାଏ। ଜ୍ୟୋତିଷ ପରାମର୍ଶ ଓ ସରକାରୀ ଛୁଟି କେବଳ ସାଂସ୍କୃତିକ ଓ ଧାର୍ମିକ ମାର୍ଗଦର୍ଶନ ପାଇଁ।',
                        'तिथि और ग्रह गणना पारंपरिक दृश्य सिद्धांत पर आधारित है। ज्योतिषीय फल व अवकाश विवरण केवल सांस्कृतिक और आध्यात्मिक मार्गदर्शन हेतु हैं।',
                        'Tithis and planetary longitudes follow traditional Lahiri Siddhanta. Astrological insights and holiday lists are offered for cultural and spiritual guidance.'
                      )}
                    </p>
                  </div>
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-2.5 text-xs">
                  <a
                    href="/privacy-policy.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="privacy-policy-link"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{L('ଗୋପନୀୟତା ନୀତି ଓ ନିୟମାବଳୀ (Privacy Policy & Terms)', 'गोपनीयता नीति व नियम (Privacy Policy & Terms)', 'Privacy Policy, Terms & Refund Policy')}</span>
                  </a>
                </div>
              </div>

              {/* Quiet Collapsed Legal & Data Attributions Drawer (for Play Store & Compliance, hidden by default from regular devotees) */}
              <div className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 space-y-2.5">
                <button
                  type="button"
                  data-testid="toggle-legal-attributions-btn"
                  onClick={() => setShowLegalNotices((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-left text-[11px] font-bold text-slate-400 hover:text-amber-200 cursor-pointer"
                >
                  <span>
                    {L(
                      'ଆଇନଗତ ସୂଚନା ଓ ଓପନ୍-ସୋର୍ସ ଡାଟା କ୍ରେଡିଟ୍ (Play Store Compliance)',
                      'कानूनी सूचना व ओपन-सोर्स डेटा श्रेय (Legal & Attributions)',
                      'Legal & Open-Source Data Attributions'
                    )}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-lg bg-white/5 border border-white/10">
                    {showLegalNotices ? L('ଲୁଚାନ୍ତୁ ▲', 'छिपाएँ ▲', 'Hide ▲') : L('ଦେଖନ୍ତୁ ▼', 'देखें ▼', 'View ▼')}
                  </span>
                </button>

                {showLegalNotices && (
                  <div data-testid="legal-attributions-content" className="pt-2 border-t border-white/10 space-y-2 text-[11px] text-slate-300 leading-relaxed">
                    <div>
                      <strong className="text-amber-200">GeoNames Geographic Database (CC BY 4.0):</strong>{' '}
                      {L(
                        'ଭାରତର ୧୯,୨୦୦+ ପିନ୍‌କୋଡ୍ ଓ ସହର ତାଲିକା GeoNames (geonames.org) ସୌଜନ୍ୟରୁ ପ୍ରାପ୍ତ।',
                        'भारत के १९,२००+ पिनकोड व शहर डेटा GeoNames (geonames.org) सौजन्य से।',
                        'Offline Indian PIN codes (19,200+ PINs) & city coordinates provided by GeoNames (geonames.org) under CC BY 4.0.'
                      )}
                    </div>
                    <div>
                      <strong className="text-amber-200">NASA Public Domain:</strong>{' '}
                      {L(
                        '୩D ସୌରମଣ୍ଡଳ ଓ ଗ୍ରହ ଟେକ୍ସଚର୍ NASA Visible Earth / JPL Public Domain ତଥ୍ୟରୁ ପ୍ରାପ୍ତ।',
                        '3D सौरमंडल व ग्रह चित्रण NASA Visible Earth / JPL Public Domain से प्राप्त।',
                        'Planetary surface maps and astronomical constants courtesy of NASA Visible Earth / JPL (Public Domain).'
                      )}
                    </div>
                    <div className="text-[10.5px] text-slate-400">
                      Open-source UI, typography & PDF notices: MIT License (React, Three.js, Tailwind CSS, jsPDF), Apache-2.0 (DOMPurify), ISC License (Lucide Icons), SIL OFL 1.1 (Google Noto Fonts).
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
