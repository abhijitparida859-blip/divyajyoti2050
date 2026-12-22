// "My name and photo": the user's own picture in a gold ring under the sky of their place, or a sign
// of the app in its stead, their name and the one place of the app. Kept on this phone; there is no
// sign-in here. Opened with entitlementService.openWelcomeModal().
import React, { useState } from 'react';
import { Camera, Check, ChevronRight, MapPin } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { lastBackupAt } from '../../core/backup/googleDrive';
import { saveUserLocation } from '../../core/geo/mobileLocationService';
import { ODISHA_CITIES } from '../../core/panjika/odia_calendar_engine';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { PersonNameField } from '../common/PersonNameField';
import { facePhotoFromFile } from '../common/imageCompress';
import { shrineOf } from '../home/sky/shrinePicture';
import { PROFILE_SIGNS, ProfileFace, SIGN_NAME, SignPicture, isUnnamed, signOf, type ProfileSign } from '../settings/ProfileFace';
import { SkyPage } from '../settings/SkyPage';
import { stateLabel, useSettingsSky } from '../settings/settingsSky';

interface Props {
  open: boolean;
  onClose: () => void;
}

const ProfilePage: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language, formatTime } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const sky = useSettingsSky();
  const [start] = useState(() => entitlementService.getState().account);
  const [name, setName] = useState(isUnnamed(start) ? '' : start.displayName);
  const [photo, setPhoto] = useState(start.photoDataUrl || '');
  const [sign, setSign] = useState<ProfileSign | null>(signOf(start.avatarPresetId));
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(false);
  const [picking, setPicking] = useState(false);

  // Leaving keeps what was changed; an emptied name keeps the old one.
  const done = () => {
    const place = sky.place;
    entitlementService.updateUserProfile({
      ...(name.trim() ? { displayName: name } : {}),
      photoDataUrl: photo,
      avatarPresetId: sign ?? '',
      ...(place ? { homeCity: place.nameEn, homeState: place.stateEn } : {}),
      welcomeSeen: true,
    });
    onClose();
  };
  useBackToClose(true, 'djProfile', () => (picking ? setPicking(false) : done()));

  const takePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setBad(false);
    const out = await facePhotoFromFile(file);
    setBusy(false);
    if (out) setPhoto(out);
    else setBad(true);
  };

  const place = sky.place;
  const placeName = place ? L(place.nameOr || place.nameEn, place.nameHi || place.nameEn, place.nameEn) : '';
  const state = sky.stateEn ? stateLabel(sky.stateEn)[language] : '';
  const signs = PROFILE_SIGNS.filter((s) => s !== 'shrine' || (sky.stateEn && shrineOf(sky.stateEn)));

  return (
    <>
      <SkyPage
        language={language}
        title={L('ମୋ ନାମ ଓ ଫଟୋ', 'मेरा नाम और फ़ोटो', 'My name and photo')}
        sky={sky}
        testId="welcome-onboarding-modal"
        zClass="z-[10055]"
        height="min(19rem, 40vh)"
        paused={picking}
        onClose={() => {
          if (!picking) done();
        }}
      >
        <div className="relative mx-auto -mt-[4.75rem] w-[9.5rem]">
          <ProfileFace language={language} name={name.trim()} photo={photo} sign={sign} stateEn={sky.stateEn} size="9.5rem" />
          <label
            className="absolute -right-1 bottom-0 grid h-12 w-12 cursor-pointer place-items-center rounded-full border-[3px] border-dj-bg bg-dj-accent text-dj-on-accent shadow-lg focus-within:ring-2 focus-within:ring-dj-text"
          >
            <Camera className={`h-5 w-5 ${busy ? 'animate-pulse' : ''}`} aria-hidden="true" />
            <input type="file" accept="image/*" data-testid="profile-photo-input" aria-label={photo ? L('ଫଟୋ ବଦଳାନ୍ତୁ', 'फ़ोटो बदलें', 'Change the photo') : L('ନିଜ ଫଟୋ ଲଗାନ୍ତୁ', 'अपनी फ़ोटो लगाएँ', 'Add your photo')} onChange={takePhoto} className="sr-only" />
          </label>
        </div>
        {bad && <p role="alert" className="mt-3 text-center text-sm font-semibold text-dj-bad">{L('ଏହି ଫଟୋ ଖୋଲିଲା ନାହିଁ, ଅନ୍ୟ ଗୋଟିଏ ବାଛନ୍ତୁ।', 'यह फ़ोटो नहीं खुली, दूसरी चुनें।', 'This photo did not open; pick another one.')}</p>}

        <div className="mt-5 space-y-4">
          <PersonNameField language={language} value={name} onChange={setName} maxLength={60} label={L('ନାମ', 'नाम', 'Name')} inputTestId="profile-name" micTestId="profile-name-mic" />

          <div>
            <p className="mb-1.5 text-sm font-semibold">{L('ସ୍ଥାନ', 'जगह', 'Place')}</p>
            <button type="button" data-testid="profile-place" onClick={() => setPicking(true)} className="flex min-h-[3.75rem] w-full cursor-pointer items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-3.5 py-2.5 text-left">
              <MapPin className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold leading-snug">{place ? [placeName, state].filter((x, i, all) => x && all.indexOf(x) === i).join(', ') : L('ସହର ବାଛନ୍ତୁ', 'शहर चुनें', 'Choose a city')}</span>
                <span className="block text-sm leading-snug text-dj-muted">
                  {place
                    ? L(`ସୂର୍ଯ୍ୟୋଦୟ ${formatTime(sky.sunrise)} · ଉପର ମନ୍ଦିର ଏହି ରାଜ୍ୟର`, `सूर्योदय ${formatTime(sky.sunrise)} · ऊपर का मंदिर इसी राज्य का`, `Sunrise ${sky.sunrise} · the shrine above is of this state`)
                    : L('ପାଞ୍ଜିର ସବୁ ସମୟ ଏଥିରୁ ବାହାରେ', 'पंचांग के सारे समय इसी से निकलते हैं', 'Every time of the Panchang comes from it')}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
            </button>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-semibold">{L('ବା ଫଟୋ ବଦଳରେ ଶୁଭ ଚିହ୍ନ', 'या फ़ोटो की जगह शुभ चिह्न', 'Or a sign instead of a photo')}</p>
            <div className="grid grid-cols-5 gap-2">
              {signs.map((s) => {
                const on = !photo && sign === s;
                return (
                  <button
                    key={s}
                    type="button"
                    data-testid={`profile-sign-${s}`}
                    aria-pressed={on}
                    aria-label={SIGN_NAME[s][language]}
                    onClick={() => {
                      setSign(on ? null : s);
                      setPhoto('');
                    }}
                    className={`dj-face-ground aspect-square min-h-[2.75rem] cursor-pointer overflow-hidden rounded-2xl border-2 p-0.5 active:scale-95 ${on ? 'border-dj-accent ring-2 ring-dj-accent/50' : 'border-dj-line'}`}
                  >
                    <SignPicture sign={s} language={language} stateEn={sky.stateEn} />
                  </button>
                );
              })}
            </div>
          </div>

          <button type="button" data-testid="profile-save" disabled={busy} onClick={done} className="flex min-h-[3.25rem] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-dj-accent px-4 text-base font-bold text-dj-on-accent active:scale-[0.98] disabled:opacity-60">
            <Check className="h-5 w-5" aria-hidden="true" />
            {L('ସେଭ୍ କରନ୍ତୁ', 'सहेजें', 'Save')}
          </button>
          <p className="text-center text-sm leading-snug text-dj-muted">
            {lastBackupAt()
              ? L('ନାମ ଓ ଫଟୋ ଏହି ଫୋନରେ ଓ ଆପଣଙ୍କ ନିଜ Google Drive ବ୍ୟାକଅପରେ ରହେ।', 'नाम और फ़ोटो इसी फ़ोन में और आपके अपने Google Drive बैकअप में रहते हैं।', 'Your name and photo stay on this phone and in your own Google Drive backup.')
              : L('ନାମ ଓ ଫଟୋ ଏହି ଫୋନରେ ହିଁ ରହେ।', 'नाम और फ़ोटो इसी फ़ोन में रहते हैं।', 'Your name and photo stay on this phone.')}
          </p>
        </div>
      </SkyPage>

      <AllIndiaLocationPickerModal
        open={picking}
        onClose={() => setPicking(false)}
        language={language}
        currentLocation={place || ODISHA_CITIES[0]}
        onSelectLocation={(loc) => {
          saveUserLocation(loc);
          setPicking(false);
        }}
        mode="full"
      />
    </>
  );
};

export const WelcomeOnboardingModal: React.FC<Props> = ({ open, onClose }) => (open && typeof document !== 'undefined' ? <ProfilePage onClose={onClose} /> : null);
