import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import {
  ANUSHTHANA_TEMPLATES,
  type AnushthanaVow,
  type CustomGuruMantraRecord,
  formatLocalDateKey,
} from '../../core/japa/anushthanaEngine';
import { getMantraById } from '../../core/japa/mantra_library';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import {
  Award,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Lock,
  Play,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';

interface Props {
  activeMantraId: string;
  activeMantraName: string;
  vows: AnushthanaVow[];
  customMantras: CustomGuruMantraRecord[];
  streakDays: number;
  onStartVow: (vow: AnushthanaVow) => void;
  onDeleteVow: (vowId: string) => void;
  onSelectMantra: (mantraId: string) => void;
  onAddCustomMantra: (rec: CustomGuruMantraRecord) => void;
  onDeleteCustomMantra: (id: string) => void;
  onOpenCertificate: (vow?: AnushthanaVow) => void;
}

export const AnushthanaPanel: React.FC<Props> = ({
  activeMantraId,
  activeMantraName,
  vows,
  customMantras,
  streakDays,
  onStartVow,
  onDeleteVow,
  onSelectMantra,
  onAddCustomMantra,
  onDeleteCustomMantra,
  onOpenCertificate,
}) => {
  const { language, formatNumber } = useI18n();
  useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const canUnlimited = entitlementService.canUseUnlimitedAnushthana();

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [guruName, setGuruName] = useState('');
  const [guruDevata, setGuruDevata] = useState('');
  const [guruSanskrit, setGuruSanskrit] = useState('');
  const [guruMeaning, setGuruMeaning] = useState('');
  const [rewardOpen, setRewardOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const requireSadhanaPass = (action: () => void) => {
    if (canUnlimited) {
      action();
      return;
    }
    setPendingAction(() => action);
    setRewardOpen(true);
  };

  const handleTemplateClick = (tpl: (typeof ANUSHTHANA_TEMPLATES)[number]) => {
    const createIt = () => {
      const m = tpl.mantraId ? getMantraById(tpl.mantraId) : null;
      const mId = m?.id || activeMantraId;
      const mNm = m ? m.name[language] || m.name.en : activeMantraName;
      onStartVow({
        id: `vow_${tpl.id}_${Date.now()}`,
        title: `${tpl.title[language]} — ${mNm}`,
        mantraId: mId,
        mantraName: mNm,
        targetDays: tpl.days,
        targetChants: tpl.chants,
        completedChants: 0,
        startDateKey: formatLocalDateKey(),
        daysLogged: [],
        kind: tpl.kind,
      });
      if (m) onSelectMantra(m.id);
    };

    // 1st Vow is 100% Free forever; additional concurrent vows need Ad Pass or ₹29 Pack or PRO
    if (vows.length >= 1) {
      requireSadhanaPass(createIt);
    } else {
      createIt();
    }
  };

  const handleSaveCustomMantra = () => {
    if (!guruName.trim() || !guruSanskrit.trim()) return;
    const createCustom = () => {
      const id = `custom-guru-${Date.now()}`;
      onAddCustomMantra({
        id,
        name: guruName.trim(),
        devata: guruDevata.trim(),
        sanskrit: guruSanskrit.trim(),
        meaning: guruMeaning.trim(),
        targetCount: 108,
        createdAt: Date.now(),
      });
      setGuruName('');
      setGuruDevata('');
      setGuruSanskrit('');
      setGuruMeaning('');
      setShowCustomForm(false);
      onSelectMantra(id);
    };

    if (customMantras.length >= 1) {
      requireSadhanaPass(createCustom);
    } else {
      createCustom();
    }
  };

  const navigateTab = (tab: string) => {
    if (typeof window !== 'undefined') {
      window.location.hash = tab;
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  };

  return (
    <div
      data-testid="japa-anushthana-panel"
      className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#0f162d]/95 via-[#090d1e]/95 to-[#140e06]/95 p-5 sm:p-6 shadow-2xl space-y-5"
    >
      {/* Header + Streak + ₹29 Sadhana Pass */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
            <Target className="w-3 h-3" />
            <span>{L('ବହୁ-ଦିବସୀୟ ଅନୁଷ୍ଠାନ ଓ ଗୁରୁ ମନ୍ତ୍ର', 'बहु-दिवसीय अनुष्ठान व गुरु मंत्र', 'Anushthana Vows & Guru Mantras')}</span>
          </div>
          <h3 className="text-base sm:text-xl font-extrabold text-amber-100 mt-1">
            {L(
              '୧୧/୨୧/୪୦ ଦିନ ସଂକଳ୍ପ, ନବଗ୍ରହ ଶାନ୍ତି ଜପ ଓ ନିରନ୍ତର ଧାରା',
              '११/२१/४० दिन संकल्प, नवग्रह शांति जप व गुरु मंत्र',
              '11 / 21 / 40-Day Anushthana Vows, Navagraha Targets & Personal Mantras'
            )}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-950/60 border border-orange-400/40 text-orange-200 text-xs font-black">
            <Flame className="w-4 h-4 text-orange-400" />
            <span>
              {formatNumber(streakDays)} {L('ଦିନ ଧାରା', 'दिन स्ट्रीक', 'Day Streak')}
            </span>
          </div>

          {!canUnlimited && (
            <button
              type="button"
              data-testid="japa-buy-sadhana29-btn"
              onClick={() => void entitlementService.purchasePlan('japa_sadhana_29')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-xs cursor-pointer shadow hover:brightness-105"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{L('₹୨୯ ସମ୍ପୂର୍ଣ୍ଣ ସାଧନା ପ୍ୟାକ୍', '₹२९ संपूर्ण साधना पैक', 'Unlock All ₹29 Pass')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Vows Tracker */}
      {vows.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {vows.map(v => {
            const pct = Math.min(100, Math.round((v.completedChants / Math.max(1, v.targetChants)) * 100));
            const done = v.completedChants >= v.targetChants;
            return (
              <div
                key={v.id}
                className="rounded-2xl border border-emerald-400/35 bg-cosmic-950/90 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-amber-200">{v.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {formatNumber(v.completedChants)} / {formatNumber(v.targetChants)} {L('ଜପ', 'जप', 'Chants')} • {formatNumber(v.daysLogged.length)} / {formatNumber(v.targetDays)} {L('ଦିନ', 'दिन', 'Days')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {done && (
                      <button
                        type="button"
                        onClick={() => onOpenCertificate(v)}
                        className="px-2 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px] flex items-center gap-1 cursor-pointer"
                      >
                        <Award className="w-3 h-3" />
                        <span>{L('ପ୍ରମାଣପତ୍ର', 'सर्टिफिकेट', 'Cert PDF')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteVow(v.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                      aria-label="Remove vow"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-yellow-300 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="text-emerald-300">{formatNumber(pct)}% {L('ସମ୍ପୂର୍ଣ୍ଣ', 'पूर्ण', 'Complete')}</span>
                  {done && (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <CheckCircle2 className="w-3 h-3" /> {L('ସଂକଳ୍ପ ସିଦ୍ଧ!', 'संकल्प सिद्ध!', 'Vow Accomplished!')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Start Anushthana & Navagraha Shanti Templates */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-slate-300 flex items-center justify-between">
          <span>
            {isAppAllFree() ? L('୧-କ୍ଲିକ୍ ସଂକଳ୍ପ ଆରମ୍ଭ କରନ୍ତୁ:', '१-क्लिक संकल्प शुरू करें:', 'Start a Guided Sankalpa Vow:') : L(
              '୧-କ୍ଲିକ୍ ସଂକଳ୍ପ ଆରମ୍ଭ କରନ୍ତୁ (୧ମ ସଂକଳ୍ପ ମାଗଣା • ଅଧିକ ପାଇଁ ₹୨୯ ବା ୧ ବିଜ୍ଞାପନ):',
              '१-क्लिक संकल्प शुरू करें (पहला संकल्प मुफ्त • अधिक हेतु ₹२९ या १ विज्ञापन):',
              'Start a Guided Sankalpa Vow (1st Free Forever • Extra via 1 Ad or ₹29):'
            )}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {ANUSHTHANA_TEMPLATES.map(tpl => {
            const lockedExtra = vows.length >= 1 && !canUnlimited;
            return (
              <button
                key={tpl.id}
                type="button"
                data-testid={`start-vow-${tpl.id}`}
                onClick={() => handleTemplateClick(tpl)}
                className="text-left rounded-2xl border border-white/12 bg-white/[0.03] hover:border-amber-400/50 p-3 space-y-1 transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-amber-200 truncate">{tpl.title[language]}</span>
                  {lockedExtra ? (
                    <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                  ) : (
                    <Plus className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                </div>
                <div className="text-[10.5px] text-slate-400">{tpl.subtitle[language]}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Personal Guru / Kuladevata Mantra Section */}
      <div className="border-t border-white/10 pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-200">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>
              {L(
                'ମୋ ନିଜ ଗୁରୁ ଦୀକ୍ଷା / କୁଳଦେବତା ମନ୍ତ୍ର (ଅଫଲାଇନ୍ ସେଭ୍)',
                'मेरा निजी गुरु दीक्षा / कुलदेवता मंत्र (ऑफ़लाइन सेव)',
                'My Personal Guru Diksha / Kuladevata Mantra (Saved Offline)'
              )}
            </span>
          </div>

          <button
            type="button"
            data-testid="toggle-custom-mantra-form-btn"
            onClick={() => setShowCustomForm(s => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold cursor-pointer hover:bg-cyan-500/30"
          >
            {customMantras.length >= 1 && !canUnlimited ? <Play className="w-3 h-3 fill-current" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{L('+ ନିଜ ମନ୍ତ୍ର ଯୋଡ଼ନ୍ତୁ', '+ निजी मंत्र जोड़ें', '+ Add Personal Mantra')}</span>
          </button>
        </div>

        {showCustomForm && (
          <div className="rounded-2xl border border-cyan-400/35 bg-black/45 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <input
              type="text"
              value={guruName}
              onChange={e => setGuruName(e.target.value)}
              placeholder={L('ମନ୍ତ୍ର ନାମ (ଯଥା: ମୋ ଗୁରୁ ମନ୍ତ୍ର)', 'मंत्र का नाम (जैसे: गुरु मंत्र)', 'Mantra Name (e.g. My Guru Mantra)')}
              className="bg-cosmic-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 placeholder-slate-500"
            />
            <input
              type="text"
              value={guruDevata}
              onChange={e => setGuruDevata(e.target.value)}
              placeholder={L('ଇଷ୍ଟ ଦେବତା / ଗୁରୁଦେବ', 'इष्ट देवता / गुरुदेव', 'Ishta Devata / Guru')}
              className="bg-cosmic-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 placeholder-slate-500"
            />
            <textarea
              rows={2}
              value={guruSanskrit}
              onChange={e => setGuruSanskrit(e.target.value)}
              placeholder={L('ସମ୍ପୂର୍ଣ୍ଣ ମନ୍ତ୍ର ପାଠ ଏଠାରେ ଲେଖନ୍ତୁ...', 'संपूर्ण मंत्र यहाँ लिखें...', 'Type complete sacred mantra text here...')}
              className="sm:col-span-2 bg-cosmic-950 border border-slate-700 rounded-xl px-3 py-2 text-amber-200 placeholder-slate-500"
            />
            <input
              type="text"
              value={guruMeaning}
              onChange={e => setGuruMeaning(e.target.value)}
              placeholder={L('ସଂକ୍ଷିପ୍ତ ଅର୍ଥ / ସଂକଳ୍ପ (ଐଚ୍ଛିକ)', 'संक्षिप्त अर्थ / संकल्प (वैकल्पिक)', 'Short meaning / intention (optional)')}
              className="bg-cosmic-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 placeholder-slate-500"
            />
            <button
              type="button"
              onClick={handleSaveCustomMantra}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-black py-2 px-4 cursor-pointer"
            >
              {L('💾 ୧୦୮ ମାଳାରେ ଯୋଡ଼ନ୍ତୁ', '💾 १०८ माला में जोड़ें', '💾 Save & Load in 108 Mala')}
            </button>
          </div>
        )}

        {customMantras.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {customMantras.map(cm => (
              <div
                key={cm.id}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-950/35 px-3 py-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => onSelectMantra(cm.id)}
                  className="font-bold text-cyan-200 hover:text-white cursor-pointer"
                >
                  🪷 {cm.name}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomMantra(cm.id)}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                  aria-label="Delete personal mantra"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Smart Zero-Cost Ecosystem Cross-Sell Bridge (#jataka + #todo) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
        <button
          type="button"
          onClick={() => navigateTab('jataka')}
          className="text-left rounded-2xl border border-violet-400/30 bg-violet-950/30 hover:border-violet-300/60 p-3 flex items-center justify-between gap-2 cursor-pointer transition"
        >
          <div>
            <div className="text-xs font-extrabold text-violet-200">
              {L('🪐 ମୋ ଜନ୍ମ କୁଣ୍ଡଳୀରୁ ସଠିକ୍ ମନ୍ତ୍ର ଓ ଦଶା ଜାଣନ୍ତୁ', '🪐 अपनी जन्म कुण्डली से सटीक ग्रह मंत्र व दशा जानें', '🪐 Find Your Birth-Chart Weak Graha Remedy Mantra')}
            </div>
            <div className="text-[10.5px] text-slate-400 mt-0.5">
              {L('ଜନ୍ମ କୁଣ୍ଡଳୀ ଓ PDF ରିପୋର୍ଟ ଦେଖନ୍ତୁ', 'जन्म कुण्डली व २९-पृष्ठ PDF रिपोर्ट देखें', 'Open Janma Kundali • Dashas • Dosha Remedies')}
            </div>
          </div>
          <Compass className="w-5 h-5 text-violet-300 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigateTab('todo')}
          className="text-left rounded-2xl border border-emerald-400/30 bg-emerald-950/30 hover:border-emerald-300/60 p-3 flex items-center justify-between gap-2 cursor-pointer transition"
        >
          <div>
            <div className="text-xs font-extrabold text-emerald-200">
              {L('🕰️ ନୂତନ ଅନୁଷ୍ଠାନ ଆରମ୍ଭ ପାଇଁ ଶୁଭ ମୁହୂର୍ତ୍ତ ଦେଖନ୍ତୁ', '🕰️ नया अनुष्ठान आरंभ करने हेतु शुभ मुहूर्त देखें', '🕰️ Pick Pure Panchang & Muhurta for New Vow')}
            </div>
            <div className="text-[10.5px] text-slate-400 mt-0.5">
              {L('ଦୈନିକ ଚୌଘଡ଼ିଆ, ହୋରା ଓ ମୁହୂର୍ତ୍ତ ପ୍ରମାଣପତ୍ର', 'दैनिक चौघड़िया, होरा व मुहूर्त प्रमाणपत्र', 'Open Day/Night Choghadiya & Personal Muhurta')}
            </div>
          </div>
          <Sparkles className="w-5 h-5 text-emerald-300 shrink-0" />
        </button>
      </div>

      <RewardedAdModal
        open={rewardOpen}
        passKey="mala_anushthana_ad"
        rewardTitle={L('ଅସୀମିତ ଅନୁଷ୍ଠାନ ଓ ଗୁରୁ ମନ୍ତ୍ର ଅନଲକ୍ (୨୪ ଘଣ୍ଟା)', 'असीमित अनुष्ठान व निजी गुरु मंत्र अनलॉक', 'Unlock Unlimited Anushthana & Guru Mantras (24h)')}
        onClose={() => setRewardOpen(false)}
        onUnlocked={() => {
          setRewardOpen(false);
          const cb = pendingAction;
          setPendingAction(null);
          cb?.();
        }}
      />
    </div>
  );
};
