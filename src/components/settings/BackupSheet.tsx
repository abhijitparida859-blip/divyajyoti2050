// Settings → Backup: saves the user's own data to their own Google Drive and brings it back on
// a new phone (core/backup). Nothing goes to a server of ours. Switched on, it runs by itself once a
// day (Android app). Restore shows the copies in the Drive, asks once before it replaces what is on
// this phone (after saving that too), then reloads the app so every page reads the restored data.
import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, CloudDownload, CloudUpload, Loader2, Smartphone } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { BottomSheet } from '../ui/BottomSheet';
import { BACKUP_GROUPS, applyBackup, backupSummary, buildBackup, countsOf, isEmptyBackup, parseBackup, type BackupFile } from '../../core/backup/backupData';
import { bigStoreUnreadable, saveAll } from '../../core/storage/bigStore';
import {
  DriveError,
  driveBackupReady,
  lastBackupAt,
  listDriveBackups,
  phoneId,
  quietBackupPossible,
  readDriveCopy,
  type DriveCopy,
  type DriveFail,
} from '../../core/backup/googleDrive';
import { autoState, backupNow, setAutoBackup } from '../../core/backup/autoBackup';
import { reloadCommerceState } from '../../core/commerce/entitlementService';
import { dateKey, localDigits, longDate } from '../../core/daily/dailyCommon';

type Lang = 'or' | 'hi' | 'en';

const FAIL: Record<DriveFail, { or: string; hi: string; en: string }> = {
  not_ready: {
    or: 'Google Drive ବ୍ୟାକଅପ୍ ଏହି ସଂସ୍କରଣରେ ଏବେ ଚାଲୁ ନାହିଁ।',
    hi: 'Google Drive बैकअप इस वर्ज़न में अभी चालू नहीं है।',
    en: 'Google Drive backup is not switched on in this version yet.',
  },
  cancelled: { or: 'Google ଖାତା ବାଛିବା ବନ୍ଦ ହେଲା। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', hi: 'Google खाता चुनना बीच में रुका। फिर से कोशिश करें।', en: 'Choosing the Google account was stopped. Please try again.' },
  offline: { or: 'ଇଣ୍ଟରନେଟ୍ ନାହିଁ। ନେଟ୍ ଚାଲୁ କରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', hi: 'इंटरनेट नहीं है। नेट चालू करके फिर से कोशिश करें।', en: 'No internet. Turn it on and try again.' },
  denied: { or: 'Drive ଅନୁମତି ମିଳିଲା ନାହିଁ।', hi: 'Drive की अनुमति नहीं मिली।', en: 'Drive permission was not given.' },
  no_backup: { or: 'ଏହି Google ଖାତାରେ କୌଣସି ବ୍ୟାକଅପ୍ ନାହିଁ।', hi: 'इस Google खाते में कोई बैकअप नहीं है।', en: 'This Google account has no backup yet.' },
  bad_file: { or: 'ବ୍ୟାକଅପ୍ ଫାଇଲ ପଢ଼ି ହେଲା ନାହିଁ।', hi: 'बैकअप फ़ाइल पढ़ी नहीं जा सकी।', en: 'The backup file could not be read.' },
  drive_full: {
    or: 'ଆପଣଙ୍କ Google Drive ରେ ଜାଗା ନାହିଁ। ସେଠାରୁ କିଛି ହଟାଇ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    hi: 'आपकी Google Drive में जगह नहीं है। वहाँ से कुछ हटाकर फिर से कोशिश करें।',
    en: 'Your Google Drive is full. Remove something there and try again.',
  },
  needs_tap: {
    or: 'Google ପୁଣି ଅନୁମତି ମାଗୁଛି। ତଳର ବଟନ୍ ଦବାନ୍ତୁ।',
    hi: 'Google फिर से अनुमति माँग रहा है। नीचे का बटन दबाएँ।',
    en: 'Google asks for permission again. Tap the button below.',
  },
  unreadable: {
    or: 'ସେଭ୍ ଜିନିଷ ଏବେ ଖୋଲିଲା ନାହିଁ, ତେଣୁ ବ୍ୟାକଅପ୍ ନିଆଯାଇନାହିଁ। ଆପ୍ ପୁଣି ଖୋଲନ୍ତୁ।',
    hi: 'सहेजी चीज़ें अभी नहीं खुलीं, इसलिए बैकअप नहीं लिया। ऐप दोबारा खोलें।',
    en: 'Your saved items did not open just now, so no backup was made. Open the app again.',
  },
  failed: { or: 'କିଛି ଭୁଲ ହେଲା। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', hi: 'कुछ गड़बड़ हुई। फिर से कोशिश करें।', en: 'Something went wrong. Please try again.' },
};

const COUNT_NAME: { or: string; hi: string; en: string }[] = [
  { or: 'କୁଣ୍ଡଳୀ', hi: 'कुण्डली', en: 'Kundalis' },
  { or: 'ଯୋଡ଼ି', hi: 'जोड़ी', en: 'couples' },
  { or: 'ହାତ ପଢ଼ା', hi: 'हस्तरेखा', en: 'palm readings' },
  { or: 'ପରିବାର ତିଥି', hi: 'परिवार की तिथियाँ', en: 'family dates' },
  { or: 'କାମ', hi: 'काम', en: 'tasks' },
];

function whenText(lang: Lang, iso: string | null): string {
  if (!iso) return lang === 'or' ? 'ଏପର୍ଯ୍ୟନ୍ତ ନୁହେଁ' : lang === 'hi' ? 'अभी तक नहीं' : 'Not yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const h = d.getHours();
  const clock = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
  // The year only when it is not this one.
  return `${longDate(lang, dateKey(d), d.getFullYear() !== new Date().getFullYear())} · ${localDigits(lang, clock)} ${h < 12 ? 'AM' : 'PM'}`;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** First launch on a new phone: only bringing an old backup back. */
  restoreOnly?: boolean;
  zClass?: string;
  skin?: string;
}

export const BackupSheet: React.FC<Props> = ({ open, onClose, restoreOnly = false, zClass, skin }) => {
  const { language } = useI18n();
  const lang = language as Lang;
  const L = (or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);
  const n = (v: number | string) => localDigits(lang, v);
  const ready = driveBackupReady();
  const canAuto = quietBackupPossible();
  const [busy, setBusy] = useState<'save' | 'list' | 'read' | 'apply' | null>(null);
  const [error, setError] = useState<DriveFail | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(() => lastBackupAt());
  const [auto, setAuto] = useState(() => autoState());
  const [copies, setCopies] = useState<DriveCopy[] | null>(null);
  const [found, setFound] = useState<BackupFile | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    // It may have run by itself since the sheet was last open.
    setSavedAt(lastBackupAt());
    setAuto(autoState());
    setError(null);
    setCopies(null);
    setFound(null);
  }, [open]);

  // What this phone would save now (recounted after a backup or restore).
  const here = useMemo(() => (open && !restoreOnly ? backupSummary(buildBackup()) : { groups: [], vault: 0 }), [open, restoreOnly, tick]);

  const run = async (what: 'save' | 'list' | 'read' | 'apply', work: () => Promise<void>) => {
    setError(null);
    setBusy(what);
    try {
      await work();
    } catch (e) {
      setError(e instanceof DriveError ? e.reason : 'failed');
    } finally {
      setBusy(null);
    }
  };

  const save = (switchOn: boolean) =>
    run('save', async () => {
      const copy = await backupNow();
      if (switchOn) setAutoBackup(true);
      setAuto(autoState());
      setSavedAt(copy.modifiedTime);
      setTick((t) => t + 1);
    });
  const switchOff = () => {
    setAutoBackup(false);
    setAuto(autoState());
  };

  const list = () =>
    run('list', async () => {
      setFound(null);
      const all = await listDriveBackups();
      if (!all.length) throw new DriveError('no_backup');
      setCopies(all);
    });

  const read = (c: DriveCopy) =>
    run('read', async () => {
      const b = parseBackup(await readDriveCopy(c.id));
      if (!b) throw new DriveError('bad_file');
      setFound({ ...b, createdAt: b.createdAt || c.modifiedTime });
    });

  const restore = () =>
    run('apply', async () => {
      if (!found) return;
      if (bigStoreUnreadable()) throw new DriveError('unreadable');
      // What is on this phone now goes to the Drive first, so a wrong tap can be undone.
      if (!isEmptyBackup(buildBackup())) await backupNow({ before: true });
      applyBackup(found);
      reloadCommerceState();
      // The storage notice says why and offers to save again; opening afresh now would lose it.
      if (!(await saveAll())) throw new DriveError('failed');
      // Every page reads its saved data when it opens, so a fresh start shows the restored data.
      window.location.reload();
      await new Promise((ok) => window.setTimeout(ok, 3000));
    });

  const foundSummary = found ? backupSummary(found) : null;
  const countText = (c: readonly number[]) =>
    c
      .map((v, i) => (v > 0 ? `${n(v)} ${COUNT_NAME[i][lang]}` : ''))
      .filter(Boolean)
      .join(' · ');
  const btn = 'flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold disabled:opacity-50 cursor-pointer';
  const thisPhone = open ? phoneId() : '';
  const problem = error ?? (auto.on && auto.problem ? auto.problem : null);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={restoreOnly ? L('ପୁରୁଣା ଡାଟା ଫେରାନ୍ତୁ', 'पुराना डेटा वापस लाएँ', 'Bring back old data') : L('ବ୍ୟାକଅପ୍ ଓ ଫେରସ୍ତ', 'बैकअप और वापसी', 'Backup and restore')}
      closeLabel={L('ବନ୍ଦ', 'बंद करें', 'Close')}
      testId="backup-sheet"
      backKey="djBackup"
      zClass={zClass}
      skin={skin}
    >
      <div className="space-y-4 pb-2">
        <p className="text-sm leading-relaxed text-dj-muted">
          {restoreOnly
            ? L(
                'ଯେଉଁ Google ଖାତାରେ ପୁରୁଣା ଫୋନରୁ ବ୍ୟାକଅପ୍ ନେଇଥିଲେ, ସେହି ଖାତା ବାଛନ୍ତୁ।',
                'जिस Google खाते में पुराने फ़ोन से बैकअप लिया था, वही खाता चुनें।',
                'Choose the Google account that holds the backup of your old phone.'
              )
            : L(
                'ଆପଣଙ୍କ ତଥ୍ୟ କେବଳ ଏହି ଫୋନରେ ଅଛି। ବ୍ୟାକଅପ୍ ତାହାର କପି ଆପଣଙ୍କ ନିଜ Google Drive ରେ ରଖେ। ଆପ୍ କେବଳ ନିଜ ଫାଇଲ ଦେଖିପାରେ, ଆପଣଙ୍କ Drive ର ବାକି କିଛି ନୁହେଁ।',
                'आपका डेटा सिर्फ़ इसी फ़ोन में है। बैकअप उसकी कॉपी आपकी अपनी Google Drive में रखता है। ऐप सिर्फ़ अपनी फ़ाइलें देख सकता है, आपकी Drive का बाकी कुछ नहीं।',
                'Your data is only on this phone. A backup keeps a copy in your own Google Drive. The app can only see its own files, nothing else in your Drive.'
              )}
        </p>

        {!ready && (
          <p className="rounded-xl border border-dj-line p-3 text-sm" data-testid="backup-not-ready">
            {FAIL.not_ready[lang]}
          </p>
        )}

        {problem && problem !== 'not_ready' && (
          <p className="rounded-xl bg-dj-bad/10 p-3 text-sm text-dj-bad" role="alert" data-testid="backup-error">
            {FAIL[problem][lang]}
          </p>
        )}

        {!restoreOnly && (
          <>
            <div className="rounded-2xl border border-dj-line bg-dj-surface p-3.5" data-testid="backup-state">
              <div className="flex items-center justify-between gap-3 text-sm" data-testid="backup-last">
                <span className="text-dj-muted">{L('ଶେଷ ବ୍ୟାକଅପ୍', 'पिछला बैकअप', 'Last backup')}</span>
                <span className="text-right font-bold">{whenText(lang, savedAt)}</span>
              </div>
              {canAuto && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={auto.on}
                  data-testid="backup-auto"
                  disabled={busy !== null}
                  onClick={() => (auto.on ? switchOff() : void save(true))}
                  className="mt-2 flex min-h-[3.25rem] w-full cursor-pointer items-center gap-3 border-t border-dj-line pt-2 text-left disabled:opacity-60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold">{L('ନିଜେ ନିଜେ ବ୍ୟାକଅପ୍', 'अपने आप बैकअप', 'Backup by itself')}</span>
                    <span className="block text-sm leading-snug text-dj-muted">
                      {L('ଦିନକୁ ଥରେ, ଆପ୍ ଖୋଲା ଥିବାବେଳେ', 'दिन में एक बार, जब ऐप खुला हो', 'Once a day, while the app is open')}
                    </span>
                  </span>
                  <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${auto.on ? 'bg-dj-accent' : 'bg-dj-line'}`} aria-hidden="true">
                    <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] ${auto.on ? 'left-6' : 'left-1'}`} />
                  </span>
                </button>
              )}
            </div>

            <button
              type="button"
              className={`${btn} bg-dj-accent text-dj-on-accent`}
              onClick={() => void save(canAuto && !savedAt)}
              disabled={!ready || busy !== null}
              data-testid="backup-save"
            >
              {busy === 'save' ? <Loader2 className="h-5 w-5 animate-spin" /> : <CloudUpload className="h-5 w-5" />}
              {canAuto && !savedAt ? L('ବ୍ୟାକଅପ୍ ଚାଲୁ କରନ୍ତୁ', 'बैकअप चालू करें', 'Switch on backup') : L('ଏବେ ବ୍ୟାକଅପ୍ ନିଅନ୍ତୁ', 'अभी बैकअप लें', 'Back up now')}
            </button>
          </>
        )}

        {!found && copies && (
          <div className="space-y-2" data-testid="backup-copies">
            <div className="text-sm font-bold">{L('କେଉଁ ବ୍ୟାକଅପ୍ ଫେରାଇବେ?', 'कौन-सा बैकअप वापस लाएँ?', 'Which backup?')}</div>
            {copies.map((c, i) => (
              <button
                key={c.id}
                type="button"
                disabled={busy !== null}
                onClick={() => void read(c)}
                data-testid={`backup-copy-${i}`}
                className="flex min-h-[3.5rem] w-full cursor-pointer items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-3.5 py-2.5 text-left disabled:opacity-60"
              >
                <Smartphone className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold leading-snug">{whenText(lang, c.modifiedTime)}</span>
                  <span className="block text-sm leading-snug text-dj-muted">
                    {[
                      c.phone && c.phone === thisPhone ? L('ଏହି ଫୋନ୍', 'यह फ़ोन', 'This phone') : c.phoneName || L('ଅନ୍ୟ ଫୋନ୍', 'दूसरा फ़ोन', 'Another phone'),
                      c.before ? L('ଫେରସ୍ତ ପୂର୍ବରୁ', 'वापसी से पहले का', 'before a restore') : '',
                      c.counts ? countText(c.counts) : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
              </button>
            ))}
            {busy === 'read' && <Loader2 className="mx-auto h-6 w-6 animate-spin text-dj-accent" />}
          </div>
        )}

        {found && foundSummary && (
          <div className="rounded-2xl border border-dj-accent p-3.5" data-testid="backup-found">
            <div className="text-base font-bold leading-snug">
              {L('ବ୍ୟାକଅପ୍', 'बैकअप', 'Backup')} · {whenText(lang, found.createdAt)}
            </div>
            <p className="mt-1 text-sm font-semibold">{countText(Object.values(countsOf(found)))}</p>
            <p className="mt-1 text-sm leading-snug text-dj-muted">
              {BACKUP_GROUPS.filter((g) => (foundSummary.groups as string[]).includes(g.id))
                .map((g) => g.name[lang])
                .join(', ')}
            </p>
            <p className="mt-2 text-sm leading-relaxed">
              {L(
                'ସେଭ୍ କୁଣ୍ଡଳୀ, ଯୋଡ଼ି, ହାତ ପଢ଼ା ଓ ଦୋକାନ ମିଶିଯିବ। କାମ, ଜପ ଓ ସେଟିଂସ୍ ବ୍ୟାକଅପ୍‌ର ତଥ୍ୟରେ ବଦଳିଯିବ। ଏହି ଫୋନରେ କିଛି ଥିଲେ ପ୍ରଥମେ ତାହାର ବି କପି Drive ରେ ରଖାଯିବ।',
                'सहेजी कुण्डलियाँ, जोड़ियाँ, हस्तरेखा और दुकानें जुड़ जाएँगी। काम, जप और सेटिंग्स बैकअप वाले डेटा से बदल जाएँगी। इस फ़ोन में कुछ है तो पहले उसकी भी कॉपी Drive में रखी जाएगी।',
                'Saved Kundalis, couples, palm readings and shops are added. Tasks, japa and settings are replaced by the backup. If this phone holds something, a copy of it goes to your Drive first.'
              )}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className={`${btn} border border-dj-line`} onClick={() => setFound(null)} disabled={busy !== null} data-testid="backup-restore-no">
                {L('ନାହିଁ', 'रहने दें', 'Not now')}
              </button>
              <button type="button" className={`${btn} bg-dj-accent text-dj-on-accent`} onClick={() => void restore()} disabled={busy !== null} data-testid="backup-restore-yes">
                {busy === 'apply' ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                {L('ହଁ, ଫେରାନ୍ତୁ', 'हाँ, वापस लाएँ', 'Yes, restore')}
              </button>
            </div>
          </div>
        )}

        {!copies && !found && (
          <button
            type="button"
            className={`${btn} ${restoreOnly ? 'bg-dj-accent text-dj-on-accent' : 'border border-dj-line'}`}
            onClick={() => void list()}
            disabled={!ready || busy !== null}
            data-testid="backup-restore"
          >
            {busy === 'list' ? <Loader2 className="h-5 w-5 animate-spin" /> : <CloudDownload className="h-5 w-5" />}
            {restoreOnly ? L('Google ଖାତା ବାଛନ୍ତୁ', 'Google खाता चुनें', 'Choose Google account') : L('Drive ରୁ ଫେରାନ୍ତୁ', 'Drive से वापस लाएँ', 'Restore from Drive')}
          </button>
        )}

        {!restoreOnly && (
          <div className="rounded-2xl bg-dj-surface-2 p-3" data-testid="backup-contents">
            <div className="mb-2 text-sm font-bold">{L('ବ୍ୟାକଅପ୍‌ରେ ଯିବ', 'बैकअप में जाएगा', 'Goes into the backup')}</div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {BACKUP_GROUPS.map((g) => {
                const has = (here.groups as string[]).includes(g.id);
                return (
                  <li key={g.id} className={`flex items-center gap-1.5 text-sm ${has ? '' : 'text-dj-muted'}`} data-testid={`backup-group-${g.id}`}>
                    <Check className={`h-4 w-4 shrink-0 ${has ? 'text-dj-good' : 'opacity-30'}`} />
                    <span>{g.name[lang]}</span>
                  </li>
                );
              })}
            </ul>
            {here.vault > 0 && (
              <p className="mt-2 text-xs text-dj-muted">
                {L(`ସେଭ୍ କୁଣ୍ଡଳୀ: ${n(here.vault)}`, `सेव कुंडली: ${n(here.vault)}`, `Saved Kundalis: ${here.vault}`)}
              </p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-dj-muted">
              {L(
                'ନୂଆ ବ୍ୟାକଅପ୍ ପୁରୁଣାକୁ ଲିଭାଏ ନାହିଁ: ଏହି ଫୋନର ତିନିଟି ପୁରୁଣା କପି ବି ରହେ। ନିଜ ରେକର୍ଡ କରିଥିବା ଆବାଜ ଓ ନିଜ ଆଲାର୍ମ ଟ୍ୟୁନ୍ ଏହି ଫୋନ୍‌ରେ ହିଁ ରହେ।',
                'नया बैकअप पुराने को नहीं मिटाता: इस फ़ोन की तीन पुरानी कॉपी भी रहती हैं। अपनी रिकॉर्ड की हुई आवाज़ और अपनी अलार्म ट्यून इसी फ़ोन पर रहती हैं।',
                'A new backup does not write over the old one: three older copies of this phone stay too. Your own recorded audio and own alarm tones stay on this phone.'
              )}
            </p>
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
