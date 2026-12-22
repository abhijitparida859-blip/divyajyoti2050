// Settings → Backup: saves the user's own data to their own Google Drive and brings it back on
// a new phone (core/backup). Nothing goes to a server of ours. Restore asks once before it
// replaces what is on this phone, then reloads the app so every page reads the restored data.
import React, { useMemo, useState } from 'react';
import { Check, CloudDownload, CloudUpload, Loader2 } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { BottomSheet } from '../ui/BottomSheet';
import { BACKUP_GROUPS, applyBackup, backupSummary, buildBackup, parseBackup, type BackupFile } from '../../core/backup/backupData';
import { saveAll } from '../../core/storage/bigStore';
import { DriveError, driveBackupReady, lastBackupAt, readFromDrive, saveToDrive, type DriveFail } from '../../core/backup/googleDrive';
import { localDigits } from '../../core/daily/dailyCommon';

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
  failed: { or: 'କିଛି ଭୁଲ ହେଲା। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', hi: 'कुछ गड़बड़ हुई। फिर से कोशिश करें।', en: 'Something went wrong. Please try again.' },
};

function whenText(lang: Lang, iso: string | null): string {
  if (!iso) return lang === 'or' ? 'ଏପର୍ଯ୍ୟନ୍ତ ନୁହେଁ' : lang === 'hi' ? 'अभी तक नहीं' : 'Not yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const loc = lang === 'or' ? 'or-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  try {
    return d.toLocaleString(loc, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch {
    return d.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export const BackupSheet: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { language } = useI18n();
  const lang = language as Lang;
  const L = (or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);
  const ready = driveBackupReady();
  const [busy, setBusy] = useState<'save' | 'read' | 'apply' | null>(null);
  const [error, setError] = useState<DriveFail | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(() => lastBackupAt());
  const [found, setFound] = useState<BackupFile | null>(null);
  const [tick, setTick] = useState(0);

  // What this phone would save now (recounted after a backup or restore).
  const here = useMemo(() => (open ? backupSummary(buildBackup()) : { groups: [], vault: 0 }), [open, tick]);

  const fail = (e: unknown) => setError(e instanceof DriveError ? e.reason : 'failed');

  const save = async () => {
    setError(null);
    setFound(null);
    setBusy('save');
    try {
      const info = await saveToDrive(JSON.stringify(buildBackup()));
      setSavedAt(info.modifiedTime);
      setTick((t) => t + 1);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  };

  const read = async () => {
    setError(null);
    setFound(null);
    setBusy('read');
    try {
      const { text } = await readFromDrive();
      const b = parseBackup(text);
      if (!b) setError('bad_file');
      else setFound(b);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    if (!found) return;
    setBusy('apply');
    applyBackup(found);
    if (!(await saveAll())) {
      // The storage notice says why and offers to save again; opening afresh now would lose it.
      setBusy(null);
      setError('failed');
      return;
    }
    // Every page reads its saved data when it opens, so a fresh start shows the restored data.
    window.setTimeout(() => window.location.reload(), 300);
  };

  const foundSummary = found ? backupSummary(found) : null;
  const btn = 'flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold disabled:opacity-50';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={L('ବ୍ୟାକଅପ୍ ଓ ଫେରସ୍ତ', 'बैकअप और वापसी', 'Backup and restore')}
      closeLabel={L('ବନ୍ଦ', 'बंद करें', 'Close')}
      testId="backup-sheet"
      backKey="djBackup"
    >
      <div className="space-y-4 pb-2">
        <p className="text-sm text-dj-muted">
          {L(
            'ଆପଣଙ୍କ ତଥ୍ୟ ଆପଣଙ୍କ ନିଜ Google Drive ରେ ରହେ। ଆପ୍ କେବଳ ନିଜେ ତିଆରି କରିଥିବା ଫାଇଲ ଦେଖିପାରେ, ଆପଣଙ୍କ Drive ର ବାକି କିଛି ନୁହେଁ।',
            'आपका डेटा आपकी अपनी Google Drive में रहता है। ऐप सिर्फ़ अपनी बनाई फ़ाइल देख सकता है, आपकी Drive का बाकी कुछ नहीं।',
            'Your data stays in your own Google Drive. The app can only see the file it made, nothing else in your Drive.'
          )}
        </p>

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
              {L(`ସେଭ୍ କୁଣ୍ଡଳୀ: ${localDigits(lang, here.vault)}`, `सेव कुंडली: ${localDigits(lang, here.vault)}`, `Saved Kundalis: ${here.vault}`)}
            </p>
          )}
          <p className="mt-2 text-xs text-dj-muted">
            {L(
              'ନିଜ ରେକର୍ଡ କରିଥିବା ଆବାଜ ଓ ନିଜ ଆଲାର୍ମ ଟ୍ୟୁନ୍ ଏହି ଫୋନ୍‌ରେ ହିଁ ରହେ।',
              'अपनी रिकॉर्ड की हुई आवाज़ और अपनी अलार्म ट्यून इसी फ़ोन पर रहती हैं।',
              'Your own recorded audio and own alarm tones stay on this phone.'
            )}
          </p>
        </div>

        <div className="flex items-center justify-between text-sm" data-testid="backup-last">
          <span className="text-dj-muted">{L('ଶେଷ ବ୍ୟାକଅପ୍', 'पिछला बैकअप', 'Last backup')}</span>
          <span className="font-bold">{whenText(lang, savedAt)}</span>
        </div>

        {!ready && (
          <p className="rounded-xl border border-dj-line p-3 text-sm" data-testid="backup-not-ready">
            {FAIL.not_ready[lang]}
          </p>
        )}

        {error && error !== 'not_ready' && (
          <p className="rounded-xl bg-dj-bad/10 p-3 text-sm text-dj-bad" role="alert" data-testid="backup-error">
            {FAIL[error][lang]}
          </p>
        )}

        {found && foundSummary && (
          <div className="rounded-2xl border border-dj-accent p-3" data-testid="backup-found">
            <div className="text-sm font-bold">
              {L('ବ୍ୟାକଅପ୍ ମିଳିଲା', 'बैकअप मिला', 'Backup found')} · {whenText(lang, found.createdAt)}
            </div>
            <p className="mt-1 text-sm text-dj-muted">
              {BACKUP_GROUPS.filter((g) => (foundSummary.groups as string[]).includes(g.id))
                .map((g) => g.name[lang])
                .join(', ')}
            </p>
            <p className="mt-2 text-sm">
              {L(
                'ଫେରାଇଲେ ଏହି ଫୋନ୍‌ର ଏହି ତଥ୍ୟ ବ୍ୟାକଅପ୍‌ର ତଥ୍ୟରେ ବଦଳିଯିବ। ସେଭ୍ କୁଣ୍ଡଳୀ ମିଶିଯିବ।',
                'वापस लाने पर इस फ़ोन का यह डेटा बैकअप वाले डेटा से बदल जाएगा। सेव कुंडलियाँ जुड़ जाएँगी।',
                'Restoring replaces this data on this phone with the backup. Saved Kundalis are added.'
              )}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className={`${btn} border border-dj-line`} onClick={() => setFound(null)} data-testid="backup-restore-no">
                {L('ନାହିଁ', 'रहने दें', 'Not now')}
              </button>
              <button type="button" className={`${btn} bg-dj-accent text-dj-on-accent`} onClick={restore} disabled={busy !== null} data-testid="backup-restore-yes">
                {busy === 'apply' ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                {L('ହଁ, ଫେରାନ୍ତୁ', 'हाँ, वापस लाएँ', 'Yes, restore')}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <button
            type="button"
            className={`${btn} bg-dj-accent text-dj-on-accent`}
            onClick={save}
            disabled={!ready || busy !== null}
            data-testid="backup-save"
          >
            {busy === 'save' ? <Loader2 className="h-5 w-5 animate-spin" /> : <CloudUpload className="h-5 w-5" />}
            {L('Google Drive ରେ ବ୍ୟାକଅପ୍ ନିଅନ୍ତୁ', 'Google Drive में बैकअप लें', 'Back up to Google Drive')}
          </button>
          <button
            type="button"
            className={`${btn} border border-dj-line`}
            onClick={read}
            disabled={!ready || busy !== null}
            data-testid="backup-restore"
          >
            {busy === 'read' ? <Loader2 className="h-5 w-5 animate-spin" /> : <CloudDownload className="h-5 w-5" />}
            {L('Drive ରୁ ଫେରାନ୍ତୁ', 'Drive से वापस लाएँ', 'Restore from Drive')}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
