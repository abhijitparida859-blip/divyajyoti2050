// The sheet a finished PDF, picture or video waits in (core/share/shareSheet.ts). Mounted once.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, FileText, Image as ImageIcon, Mail, MessageCircle, Send, Video, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { messageLink, onShareRequest, openAppList, type ShareApp, type ShareOutcome, type ShareRequest } from '../../core/share/shareSheet';
import { saveFileToDevice } from '../../core/share/mobilePosterShare';

const APPS: [ShareApp, string, typeof Send][] = [
  ['whatsapp', 'WhatsApp', MessageCircle],
  ['telegram', 'Telegram', Send],
  ['gmail', 'Gmail', Mail],
];

const fileSize = (bytes: number) => (bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export const ShareSheet: React.FC = () => {
  const [req, setReq] = useState<(ShareRequest & { answer: (how: ShareOutcome) => void }) | null>(null);
  useEffect(() => onShareRequest(setReq), []);
  return req ? <Sheet key={`${req.file.name}${req.file.size}`} req={req} /> : null;
};

const Sheet: React.FC<{ req: ShareRequest & { answer: (how: ShareOutcome) => void } }> = ({ req }) => {
  const { language, formatNumber } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const { file, title, caption } = req;
  const [canSend, setCanSend] = useState(req.canSend);
  const [saved, setSaved] = useState(false);
  const close = () => req.answer(saved ? 'downloaded' : 'cancelled');
  useBackToClose(true, 'djShareSheet', close);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const kind = file.type.startsWith('video') ? 'video' : file.type.startsWith('image') ? 'image' : 'pdf';
  const [picture, setPicture] = useState('');
  useEffect(() => {
    if (kind !== 'image') return;
    const url = URL.createObjectURL(file);
    setPicture(url);
    return () => URL.revokeObjectURL(url);
  }, [file, kind]);
  const Icon = kind === 'video' ? Video : kind === 'image' ? ImageIcon : FileText;
  const heading =
    kind === 'video'
      ? L('ଭିଡିଓ ପ୍ରସ୍ତୁତ', 'वीडियो तैयार है', 'The video is ready')
      : kind === 'image'
        ? L('ଫଟୋ ପ୍ରସ୍ତୁତ', 'फ़ोटो तैयार है', 'The picture is ready')
        : L('PDF ପ୍ରସ୍ତୁତ', 'PDF तैयार है', 'The PDF is ready');

  const send = async () => {
    const how = await openAppList(file, title, caption);
    if (how === 'web_share') req.answer('web_share');
    // Refused even after a fresh tap: this browser does not hand files over
    else if (how === 'refused') setCanSend(false);
  };
  const save = async () => {
    await saveFileToDevice(file, file.name);
    setSaved(true);
  };

  const saveButton = (main: boolean) => (
    <button
      type="button"
      data-testid="share-sheet-save"
      onClick={() => void save()}
      className={`inline-flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl px-3 text-sm font-bold cursor-pointer ${main && !saved ? 'bg-dj-accent text-dj-on-accent' : 'border border-dj-line bg-dj-surface text-dj-text'}`}
    >
      {saved ? <Check className="h-5 w-5 text-dj-good" aria-hidden="true" /> : <Download className="h-5 w-5" aria-hidden="true" />}
      {saved ? L('ସେଭ୍ ହେଲା', 'सेव हो गया', 'Saved') : L('ଏହି ଫୋନ୍‌ରେ ସେଭ୍ କରନ୍ତୁ', 'इस फ़ोन में सेव करें', 'Save on this device')}
    </button>
  );

  return createPortal(
    <div
      data-testid="share-sheet"
      className="dj-page fixed inset-0 z-[10070] flex items-end justify-center bg-black/60 print:hidden sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={heading} className="flex max-h-[90dvh] w-full flex-col overflow-y-auto overscroll-contain rounded-t-3xl border border-dj-line bg-dj-bg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 text-dj-text shadow-2xl sm:max-w-md sm:rounded-3xl">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-dj-accent/15 text-dj-accent">
            {picture ? <img src={picture} alt="" className="h-full w-full object-cover" /> : <Icon className="h-7 w-7" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold leading-snug">{heading}</h2>
            <p className="truncate text-xs text-dj-muted">
              {formatNumber(fileSize(file.size))} · {file.name}
            </p>
          </div>
          <button type="button" data-testid="share-sheet-close" onClick={close} aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')} className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dj-muted cursor-pointer">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {caption && (
          <div className="mt-3 rounded-2xl border border-dj-line bg-dj-surface p-3">
            <div className="text-xs font-semibold text-dj-muted">{L('ସହିତ ଯିବା ସନ୍ଦେଶ', 'साथ जाने वाला संदेश', 'Message that goes with it')}</div>
            <p data-testid="share-sheet-message" className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-snug">{caption}</p>
          </div>
        )}

        {canSend ? (
          <div className="mt-3 space-y-2">
            <button type="button" data-testid="share-sheet-send" onClick={() => void send()} className="inline-flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-2xl bg-dj-accent px-3 text-base font-bold text-dj-on-accent cursor-pointer">
              <Send className="h-5 w-5" aria-hidden="true" />
              {L('ଆପ୍ ବାଛି ପଠାନ୍ତୁ', 'ऐप चुनें और भेजें', 'Pick an app and send')}
            </button>
            <p className="text-center text-xs leading-snug text-dj-muted">{L('ଫୋନ୍‌ର ସବୁ ଆପ୍ ଦେଖାଯିବ। ଫୋନ୍‌ରେ କିଛି ସେଭ୍ ହେବ ନାହିଁ।', 'फ़ोन के सभी ऐप दिखेंगे। फ़ोन में कुछ सेव नहीं होगा।', 'All your apps will be listed. Nothing is saved on the phone.')}</p>
            {saveButton(false)}
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            <p className="text-sm leading-snug">
              {L(
                'ଏହି ବ୍ରାଉଜର୍ ଫାଇଲ୍ ସିଧା ପଠାଇପାରେ ନାହିଁ। ପ୍ରଥମେ ସେଭ୍ କରନ୍ତୁ, ତା’ପରେ ଆପ୍ ଖୋଲି ଫାଇଲ୍ ଯୋଡ଼ନ୍ତୁ। ସନ୍ଦେଶ ନିଜେ ଲେଖା ହୋଇଯିବ।',
                'यह ब्राउज़र फ़ाइल सीधे नहीं भेज सकता। पहले सेव करें, फिर ऐप खोलकर फ़ाइल जोड़ें। संदेश अपने आप लिखा आएगा।',
                'This browser cannot send a file by itself. Save it first, then open an app and attach it. The message is written for you.'
              )}
            </p>
            {saveButton(true)}
            <div className="grid grid-cols-3 gap-2">
              {APPS.map(([app, name, AppIcon]) => (
                <a
                  key={app}
                  data-testid={`share-sheet-${app}`}
                  href={messageLink(app, title, caption)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[3rem] flex-col items-center justify-center gap-0.5 rounded-2xl border border-dj-line bg-dj-surface px-1 text-xs font-semibold text-dj-text"
                >
                  <AppIcon className="h-4 w-4 text-dj-accent" aria-hidden="true" />
                  {name}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
