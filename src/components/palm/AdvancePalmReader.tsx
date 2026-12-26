// Palm page (`#palm`), rebuilt 18 Dec 2026 (owner: "hame koi jhoot nehi bolna hai").
//
// Welcome → camera scan (PalmScanScreen: outline of a hand, scan hum, shutter) or a gallery
// photo or filling by hand → home with the 3D hand, plain counts and six option cards; each
// option opens its tools on a full screen. Every item says whether the photo guessed it or the
// user picked it, every meaning names its book (palmSources.ts), and nothing gives an age, an
// illness, a score, a yoga or a promise. Readings stay on this phone (palmStore.ts).
// Phones and tablets show the page in one of three looks (PalmLooks.tsx), wide screens as one column.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { DetailScreen } from '../ui/DetailScreen';
import { CalendarPageTurner, type CalendarPageTurnerHandle } from '../calendar/CalendarPageTurner';
import { loadPalmLook, savePalmLook, type PalmLook } from '../../core/palm/palmLook';
import { analyzePalmImage, type AutoPalm } from './palmAutoScan';
import { Palm3D } from './PalmHero3D';
import { PalmScanScreen, type ScanAnalyzeResult } from './PalmScanScreen';
import { ViralPalmCardModal } from './ViralPalmCardModal';
import { isUnnamed } from '../settings/ProfileFace';
import { SmartBannerAd } from '../commerce/SmartBannerAd';
import { PalmPatrikaPdfModal, type PalmPdfItem } from './PalmPatrikaPdfModal';
import type { ParvatKey, RekhaKey } from './palmShastra1';
import {
  blankReading,
  drawnLine,
  HAND_LABEL,
  isEmptyReading,
  itemOrigin,
  lineSeen,
  LEVEL_LABEL,
  markPlace,
  ORIGIN_LABEL,
  palmDigits,
  PARVAT_KEYS,
  readingCounts,
  readingFromScan,
  readingSummary,
  REKHA_KEYS,
  scanWarningText,
  seenMarks,
  shapeSeen,
  type PalmHand,
  type PalmItemKey,
  type PalmReading,
} from './palmReading';
import {
  HASTA_REF,
  HASTA_SHAPE,
  LINE_NAME,
  LINE_TRADITION,
  LINE_WHERE,
  MARK_NAME,
  MOUNT_NAME,
  MOUNT_TRADITION,
  PALM_BOOKS,
  PALM_NEVER,
  PALM_NOTICE,
  pick,
  refShort,
  PALM_LEFT_OUT,
  PALM_SOURCES_LINE,
  THUMB_REF,
  FINGERS_REF,
  type PalmLang,
  type Tri,
} from './palmSources';
import { clearReadings, loadHand, loadReadings, saveHand, saveReading } from './palmStore';
import { hubOfPalmTool, PALM_HUBS, PALM_SCREEN_TOOLS, PalmHome, PalmWelcome, type PalmHubId, type PalmToolId } from './PalmPhoneHome';
import { LookHome, LookWelcome, palmLookClass, PalmLookPage, PalmPicture, PalmStageProvider, PothiPage } from './PalmLooks';
import { PalmSkinContext } from './look/palmPics';
import type { PalmFocus } from './look/stage';
import { figureResults, firstResults, lineResult, mergeSays, mountResult, palmResults, shapeResults, signResults, type PalmResult } from './palmResults';
import { ResultTool } from './PalmResultTool';
import { FiguresTool, HistoryTool, LineTool, MarksTool, MilanLinkTool, MountsTool, PatrikaTool, ShapeTool, SignsTool, SourcesTool } from './PalmTools';

export interface AdvancePalmReaderProps {
  onNavigate?: (tab: 'jataka' | 'milan') => void;
}

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });

/** Reads a photo at ≤ 640 px with the on-phone scanner (no server). */
async function scanPhoto(url: string): Promise<AutoPalm> {
  const img = await loadImg(url);
  const scale = Math.min(1, 640 / Math.max(1, img.width));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round(img.width * scale));
  canvas.height = Math.max(2, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no canvas');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return analyzePalmImage({ data: data.data, width: canvas.width, height: canvas.height });
}

/** A small copy of the photo to keep with the reading on this phone. */
async function smallPhoto(url: string): Promise<string | undefined> {
  try {
    const img = await loadImg(url);
    const scale = Math.min(1, 480 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(img.width * scale));
    c.height = Math.max(2, Math.round(img.height * scale));
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.72);
  } catch {
    return undefined;
  }
}

/** A page that is only part of a turn: nothing in it can be found or focused. */
const quiet = (el: HTMLElement | null) => {
  el?.setAttribute('inert', '');
  el?.querySelectorAll('[data-testid]').forEach(x => x.removeAttribute('data-testid'));
};

const readFile = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error('read failed'));
    fr.readAsDataURL(file);
  });

export const AdvancePalmReader: React.FC<AdvancePalmReaderProps> = ({ onNavigate }) => {
  const { language, formatNumber } = useI18n();
  const lang = (language === 'or' || language === 'hi' ? language : 'en') as PalmLang;
  const T = (t: Tri) => pick(lang, t);
  const commerce = useCommerce();

  const [list, setList] = useState<PalmReading[]>(() => loadReadings());
  const [reading, setReading] = useState<PalmReading | null>(() => list[0] ?? null);
  const [hand, setHandState] = useState<PalmHand>(() => loadHand());
  const [scanOpen, setScanOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  // The note lies over the picture, so it goes by itself after a while
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setMessage(''), 9000);
    return () => clearTimeout(id);
  }, [message]);
  const [arrive, setArrive] = useState(false);
  const [tool, setTool] = useState<PalmToolId | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [look, setLookState] = useState<PalmLook>(loadPalmLook);
  const [mount, setMount] = useState<ParvatKey>('guru');
  const [real3D, setReal3D] = useState(false);
  const pagesRef = useRef<CalendarPageTurnerHandle>(null);
  const [isPhone, setIsPhone] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? !window.matchMedia('(min-width: 1024px)').matches : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setIsPhone(!mq.matches);
    on();
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  const pendingRef = useRef<PalmReading | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  /** A reading in which nothing was picked is not kept: the page goes back to the last kept one or the first page. */
  const closeTool = () => {
    setTool(null);
    if (reading && isEmptyReading(reading)) setReading(list[0] ?? null);
  };
  useBackToClose(tool !== null, 'palm-tool', closeTool);
  useBackToClose(real3D, 'palm-3d', () => setReal3D(false));
  useEffect(() => {
    if (tool) document.querySelector('[data-testid="palm-tool-screen"] .overflow-y-auto')?.scrollTo?.(0, 0);
  }, [tool]);

  useEffect(() => {
    if (!arrive) return;
    const id = window.setTimeout(() => setArrive(false), 900);
    return () => window.clearTimeout(id);
  }, [arrive]);

  const setHand = (h: PalmHand) => {
    setHandState(h);
    saveHand(h);
  };

  /** Shows and keeps a reading (a new one or an edit of the open one). */
  const commit = (r: PalmReading) => {
    setReading(r);
    if (!isEmptyReading(r) || list.some(x => x.id === r.id)) setList(saveReading(r));
  };
  const setLook = (l: PalmLook) => {
    setLookState(l);
    savePalmLook(l);
    window.scrollTo?.(0, 0);
  };
  const openFocus = (f: PalmFocus) => {
    if (f.type === 'all') return;
    if (f.type === 'mount') setMount(f.k);
    goTool(f.type === 'line' ? `line-${f.k}` : 'mounts');
  };
  /** To another tool: in the old book by turning the page. */
  const goTool = (id: PalmToolId) => {
    const to = PALM_SCREEN_TOOLS.findIndex(x => x.id === id);
    if (tool && pagesRef.current && reading && to >= 0) pagesRef.current.jump(to);
    else setTool(id);
  };

  const analyze = async (url: string, h: PalmHand): Promise<{ result: ScanAnalyzeResult; reading?: PalmReading }> => {
    try {
      const ap = await scanPhoto(url);
      if (ap.quality === 'poor') {
        const why = (ap.warnings || []).map(w => scanWarningText(lang, w)).filter(Boolean).join(' ');
        return {
          result: {
            ok: false,
            message: `${why || T({ or: 'ହାତ ସ୍ପଷ୍ଟ ଦେଖାଗଲା ନାହିଁ।', hi: 'हाथ साफ़ नहीं दिखा।', en: 'The hand was not clear.' })} ${T({
              or: 'ସମାନ ଆଲୋକରେ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
              hi: 'बराबर रोशनी में फिर कोशिश करें।',
              en: 'Try again in even light.',
            })}`,
          },
        };
      }
      const r = readingFromScan(ap, h, await smallPhoto(url));
      if (ap.hand && ap.hand !== h) r.seenHand = ap.hand;
      const lines = REKHA_KEYS.filter(k => ap.lines[k] && r.rekha[k].visible !== 'absent').map(key => ({ key, path: ap.lines[key].path }));
      return { result: { ok: true, lines }, reading: r };
    } catch {
      return { result: { ok: false, message: T({ or: 'ଫଟୋ ପଢ଼ି ହେଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', hi: 'फोटो पढ़ी नहीं जा सकी। फिर कोशिश करें।', en: "Couldn't read the photo. Try again." }) } };
    }
  };

  const onGalleryFile = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      const url = await readFile(file);
      const { result, reading: r } = await analyze(url, hand);
      if (result.ok && r) {
        commit(r);
        setArrive(true);
      } else if (!result.ok) {
        setMessage(result.message);
      }
    } catch {
      setMessage(T({ or: 'ଫଟୋ ପଢ଼ି ହେଲା ନାହିଁ।', hi: 'फोटो पढ़ी नहीं जा सकी।', en: "Couldn't read the photo." }));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const startManual = (h: PalmHand = hand) => {
    setMessage('');
    setReading(blankReading(h));
    setTool('line-ayu');
  };
  const otherHand = reading ? list.find(r => r.hand !== reading.hand && !isEmptyReading(r)) : undefined;
  const openOther = () => {
    if (!reading) return;
    if (otherHand) {
      setReading(otherHand);
      setArrive(true);
      window.scrollTo?.(0, 0);
    } else startManual(reading.hand === 'right' ? 'left' : 'right');
  };
  const swapHand = () => {
    if (!reading?.seenHand) return;
    setHand(reading.seenHand);
    commit({ ...reading, hand: reading.seenHand, seenHand: undefined });
  };
  /** The report and the card need something to say; an empty reading is sent to its first question. */
  const openPaper = (open: (v: boolean) => void) => (reading && isEmptyReading(reading) ? setTool('patrika') : open(true));

  const openHub = (id: PalmHubId) => {
    const hub = PALM_HUBS.find(h => h.id === id);
    if (hub) setTool(hub.opens ?? hub.tools[0].id);
  };

  const fmtDate = (d: string) => {
    const [y, m, dd] = d.split('-');
    return formatNumber(`${dd}-${m}-${y}`);
  };

  // The user's own name from the profile, never the name of a saved Kundali: that may be somebody else
  const name = (isUnnamed(commerce.account) ? '' : commerce.account.displayName.trim()) || T({ or: 'ମୋ ହାତ', hi: 'मेरी हथेली', en: 'My palm' });

  // Only lines and mounts the photo measured or the user picked are drawn on the 3D hand.
  const hero3D = (r: PalmReading | null, tall?: boolean) => {
    const lines = r
      ? Object.fromEntries(REKHA_KEYS.map(k => [k, { ...r.rekha[k], ...drawnLine(r, k) }]))
      : {};
    const mounts = r
      ? Object.fromEntries(PARVAT_KEYS.map(k => [k, itemOrigin(r, `mount:${k}`) === 'none' ? { level: 'normal', marks: [] } : r.parvat[k]]))
      : {};
    return (
      <Palm3D
        mounts={mounts}
        lines={lines}
        hasData={!!r}
        hasta={r?.shape.hasta}
        hand={r?.hand ?? hand}
        lang={lang}
        heightClass={tall ? 'h-[min(40rem,72dvh)]' : 'h-[340px] sm:h-[400px]'}
        onSelectElement={el => {
          if (!r) return;
          setReal3D(false);
          openFocus(el.type === 'rekha' ? { type: 'line', k: el.key as RekhaKey } : { type: 'mount', k: el.key as ParvatKey });
        }}
      />
    );
  };

  const hubFacts = useMemo<Partial<Record<PalmHubId, string>>>(() => {
    if (!reading) return {};
    const c = readingCounts(reading);
    const n = (x: number) => palmDigits(lang, x);
    const shape = shapeSeen(lang, reading.shape);
    // How much is filled in, not a verdict on the hand
    return {
      rekha: T({ or: `${n(7)} ରୁ ${n(c.linesKnown)}`, hi: `${n(7)} में ${n(c.linesKnown)}`, en: `${c.linesKnown} of 7` }),
      parvat: T({ or: `${n(9)} ରୁ ${n(c.mountsKnown)}`, hi: `${n(9)} में ${n(c.mountsKnown)}`, en: `${c.mountsKnown} of 9` }),
      banavat: itemOrigin(reading, 'shape:hasta') === 'none' ? T(ORIGIN_LABEL.none) : shape.hasta.split(' · ')[0],
      chinh: c.marks + c.figures ? T({ or: `${n(c.marks + c.figures)} ଚିହ୍ନ`, hi: `${n(c.marks + c.figures)} निशान`, en: `${c.marks + c.figures} noted` }) : T({ or: 'ଗ୍ରନ୍ଥରୁ', hi: 'ग्रंथ से', en: 'from the books' }),
      milan: T({ or: 'ମିଳାନ', hi: 'मिलान', en: 'matching' }),
      patrika: T({ or: 'PDF, କାର୍ଡ', hi: 'PDF, कार्ड', en: 'PDF, card' }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading, lang]);

  // ---------------------------------------------------------------- PDF / card data

  const originText = (r: PalmReading, key: PalmItemKey) => T(ORIGIN_LABEL[itemOrigin(r, key)]);

  const pdfData = useMemo(() => {
    if (!reading) return null;
    const says = (x: PalmResult | null | undefined) => mergeSays(x?.says ?? []).map(b => ({ text: T(b.text), ref: b.refs.map(r => refShort(lang, r)).join(' · ') }));
    const lines: PalmPdfItem[] = REKHA_KEYS.map(k => {
      const known = itemOrigin(reading, `line:${k}`) !== 'none';
      return {
        key: k,
        title: T(LINE_NAME[k]),
        known,
        seen: known ? lineSeen(lang, reading.rekha[k]) : T(ORIGIN_LABEL.none),
        origin: originText(reading, `line:${k}`),
        says: says(lineResult(reading, k)),
      };
    });
    const mounts: PalmPdfItem[] = PARVAT_KEYS.map(k => ({
      key: k,
      title: T(MOUNT_NAME[k]),
      known: itemOrigin(reading, `mount:${k}`) !== 'none',
      seen: itemOrigin(reading, `mount:${k}`) !== 'none' ? T(LEVEL_LABEL[reading.parvat[k].level]) : T(ORIGIN_LABEL.none),
      origin: originText(reading, `mount:${k}`),
      says: says(mountResult(reading, k)),
    }));
    const s = shapeSeen(lang, reading.shape);
    const found = shapeResults(reading);
    // An item nobody picked (and the photo did not measure) shows "not picked yet", never the
    // default value the reading starts with.
    const shapeVal = (k: 'hasta' | 'flex' | 'tip' | 'knots') => (itemOrigin(reading, `shape:${k}`) === 'none' ? T(ORIGIN_LABEL.none) : s[k]);
    const shape: PalmPdfItem[] = (
      [
        { key: 'hasta', title: T({ or: 'ହାତର ଗଢ଼ଣ', hi: 'हाथ की बनावट', en: 'Hand shape' }) },
        { key: 'flex', title: T({ or: 'ବୁଢ଼ା ଆଙ୍ଗୁଠି', hi: 'अँगूठा', en: 'Thumb' }) },
        { key: 'tip', title: T({ or: 'ଆଙ୍ଗୁଠି ମୁନ', hi: 'उँगलियों के सिरे', en: 'Finger tips' }) },
        { key: 'knots', title: T({ or: 'ଆଙ୍ଗୁଠି ଗଣ୍ଠି', hi: 'उँगलियों के जोड़', en: 'Finger joints' }) },
      ] as const
    )
      .map(it => ({
        ...it,
        seen: shapeVal(it.key),
        origin: originText(reading, `shape:${it.key}`),
        says: says(found.find(f => f.key === `shape:${it.key}`)),
        known: itemOrigin(reading, `shape:${it.key}`) !== 'none',
      }))
      .filter(it => !(it.key === 'hasta' && reading.shape.hasta === 'akasha'));
    const signs: PalmPdfItem[] = [...signResults(reading), ...figureResults(reading), ...found.filter(f => f.key === 'shape:manibandha')].map(x => ({
      key: x.key,
      title: T(x.title),
      known: true,
      seen: '',
      origin: T(ORIGIN_LABEL.mine),
      says: says(x),
    }));
    return {
      lines,
      mounts,
      shape,
      signs,
      marks: seenMarks(reading).map(m => `${T(MARK_NAME[m.mark])} (${markPlace(lang, m)})`),
      books: PALM_BOOKS.map(b => `${T(b.name)}: ${T(b.detail)}`),
      notice: [T(PALM_LEFT_OUT), ...PALM_NOTICE.map(T)],
      never: [T({ or: 'ଏହି ଆପ୍ କେବେ କହେ ନାହିଁ:', hi: 'यह ऐप कभी नहीं कहता:', en: 'This app never says:' }), ...PALM_NEVER.map(T)],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading, lang]);

  const cardLines = useMemo(
    () => (reading ? firstResults(palmResults(reading)).map(x => ({ title: T(x.title), says: T(x.says[0].text) })) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reading, lang]
  );

  // ---------------------------------------------------------------- tool screen

  const toolBody = (id: PalmToolId) => {
    if (!reading && id !== 'sources' && id !== 'history') return null;
    if (id.startsWith('line-')) return <LineTool lang={lang} reading={reading!} k={id.slice(5) as RekhaKey} onChange={commit} />;
    switch (id) {
      case 'mounts':
        return <MountsTool lang={lang} reading={reading!} onChange={commit} k={mount} onK={setMount} />;
      case 'shape':
        return <ShapeTool lang={lang} reading={reading!} onChange={commit} />;
      case 'signs':
        return <SignsTool lang={lang} reading={reading!} onChange={commit} />;
      case 'result':
        return (
          <ResultTool
            lang={lang}
            reading={reading!}
            onOpen={(to, m) => {
              if (m) setMount(m as ParvatKey);
              goTool(to);
            }}
          />
        );
      case 'marks':
        return (
          <MarksTool
            lang={lang}
            reading={reading!}
            onOpenLine={k => goTool(`line-${k}` as PalmToolId)}
            onOpenMount={k => {
              setMount(k);
              goTool('mounts');
            }}
          />
        );
      case 'bs-figures':
        return <FiguresTool lang={lang} reading={reading} onChange={commit} />;
      case 'kundali-link':
        return (
          <MilanLinkTool
            lang={lang}
            onMilan={() => {
              setTool(null);
              onNavigate?.('milan');
            }}
            onKundali={() => {
              setTool(null);
              onNavigate?.('jataka');
            }}
          />
        );
      case 'patrika':
        return <PatrikaTool lang={lang} reading={reading!} onPdf={() => setPdfOpen(true)} onCard={() => setCardOpen(true)} onPickLine={() => goTool('line-ayu')} />;
      case 'history':
        return (
          <HistoryTool
            lang={lang}
            list={list}
            currentId={reading?.id}
            fmtDate={fmtDate}
            onOpen={r => {
              setReading(r);
              setTool(null);
              setArrive(true);
            }}
            onClear={() => {
              clearReadings();
              setList([]);
              setReading(null);
              setTool(null);
            }}
          />
        );
      case 'sources':
        return <SourcesTool lang={lang} />;
      default:
        return null;
    }
  };

  const focusOf = (id: PalmToolId): PalmFocus | null => (id.startsWith('line-') ? { type: 'line', k: id.slice(5) as RekhaKey } : id === 'mounts' ? { type: 'mount', k: mount } : null);
  const page = (id: PalmToolId, live: boolean) => {
    const f = isPhone && reading ? focusOf(id) : null;
    const picture = f && (
      <div className={`dj-palm-window relative overflow-hidden ${look === 'pothi' ? 'mb-3 h-[13.5rem]' : '-mx-3 -mt-3 h-[14.5rem]'}`}>
        {(live || look === 'pothi') && <PalmPicture language={language} look={look} reading={reading} hand={hand} focus={f} over top={8} bottom={8} onTap={openFocus} />}
      </div>
    );
    const body = <div className="space-y-3 pt-1">{toolBody(id)}</div>;
    return isPhone && look === 'pothi' ? (
      <PothiPage>
        {picture}
        {body}
      </PothiPage>
    ) : (
      <>
        {picture}
        {body}
      </>
    );
  };

  const toolScreen = (() => {
    if (!tool) return null;
    const hub = hubOfPalmTool(tool);
    const all = reading ? PALM_SCREEN_TOOLS : PALM_SCREEN_TOOLS.filter(t => t.id === 'sources' || t.id === 'history');
    const idx = all.findIndex(t => t.id === tool);
    const prev = idx > 0 ? all[idx - 1] : null;
    const next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
    const navBtn =
      'inline-flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-1 rounded-xl border border-dj-line bg-dj-surface-2 px-2.5 text-sm font-semibold text-dj-text cursor-pointer active:scale-[0.98]';
    return (
      <DetailScreen
        language={language}
        testId="palm-tool-screen"
        title={tool.startsWith('line-') ? T(LINE_NAME[tool.slice(5) as RekhaKey]) : tool === 'result' ? T({ or: 'ଆପଣଙ୍କ ହାତର ଫଳ', hi: 'आपके हाथ का फल', en: 'What your hand says' }) : hub ? T(hub.title) : ''}
        subtitle={tool.startsWith('line-') ? T(LINE_WHERE[tool.slice(5) as RekhaKey]) : reading ? `${T(HAND_LABEL[reading.hand])} · ${fmtDate(reading.date)}` : undefined}
        onClose={closeTool}
        skin={isPhone ? `${palmLookClass(look)} dj-palm-screen` : undefined}
        footer={
          <div className="flex items-center gap-2">
            {prev ? (
              <button type="button" data-testid="palm-tool-prev" onClick={() => goTool(prev.id)} className={navBtn}>
                <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="line-clamp-2 min-w-0 text-left leading-tight">{T(prev.label)}</span>
              </button>
            ) : (
              <span className="flex-1" />
            )}
            {next ? (
              <button type="button" data-testid="palm-tool-next" onClick={() => goTool(next.id)} className={`${navBtn} justify-end`}>
                <span className="line-clamp-2 min-w-0 text-right leading-tight">{T(next.label)}</span>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <span className="flex-1" />
            )}
          </div>
        }
      >
        {hub && hub.tools.length > 1 && (
          <div data-testid="palm-hub-chips" className={`dj-tone-${hub.tone} dj-hub-row sticky -top-3 z-20 -mx-3 -mt-3 border-b border-dj-line bg-dj-bg px-3 py-2`}>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
              {hub.tools.map(t => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`palm-hub-chip-${t.id}`}
                    aria-current={t.id === tool}
                    onClick={() => goTool(t.id)}
                    className="dj-hub-chip inline-flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold cursor-pointer active:scale-[0.98]"
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {T(t.label)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {isPhone && look === 'pothi' && reading ? (
          <CalendarPageTurner
            ref={pagesRef}
            index={idx}
            min={0}
            max={all.length - 1}
            onIndexChange={i => setTool(all[i].id)}
            renderPage={(i, live) => (live ? page(all[i].id, true) : <div ref={quiet}>{page(all[i].id, false)}</div>)}
          />
        ) : (
          <div key={tool}>{page(tool, true)}</div>
        )}
      </DetailScreen>
    );
  })();

  const onNewScan = () => {
    setMessage('');
    setScanOpen(true);
  };
  const inputs = (
    <>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" data-testid="palm-file-input" onChange={e => void onGalleryFile(e.target.files?.[0])} />
      {message && (
        <div data-testid="palm-message" role="status" className={`rounded-2xl border border-dj-bad/40 px-3 py-2 text-sm font-semibold text-dj-text ${isPhone ? 'absolute inset-x-3 top-[calc(var(--dj-head-h,3.75rem)+3.25rem)] z-10 bg-dj-surface' : 'bg-dj-bad/10'}`}>
          {message}
        </div>
      )}
    </>
  );
  // An empty reading is only shown inside its tool screen; the page behind it stays the first page
  const shown = reading && !isEmptyReading(reading) ? reading : null;
  const covered = scanOpen || pdfOpen || cardOpen || real3D || (tool !== null && !focusOf(tool));
  const body = isPhone ? (
    <PalmLookPage look={look}>
      {inputs}
      {shown ? (
        <LookHome
          language={language}
          look={look}
          reading={shown}
          name={name}
          dateLabel={fmtDate(shown.date)}
          summary={readingSummary(lang, shown)}
          hubFacts={hubFacts}
          arrive={arrive}
          otherKept={!!otherHand}
          onLook={setLook}
          onOpenHub={openHub}
          onResult={() => setTool('result')}
          onTap={openFocus}
          onPdf={() => openPaper(setPdfOpen)}
          onCard={() => openPaper(setCardOpen)}
          onNewScan={onNewScan}
          onOther={openOther}
          onSwapHand={swapHand}
          on3D={() => setReal3D(true)}
        />
      ) : (
        <LookWelcome
          language={language}
          look={look}
          hand={hand}
          busy={busy}
          onHand={setHand}
          onLook={setLook}
          onCamera={onNewScan}
          onGallery={() => fileRef.current?.click()}
          onManual={() => startManual()}
          onSources={() => setTool('sources')}
          on3D={() => setReal3D(true)}
        />
      )}
      {shown && <div className="px-3"><SmartBannerAd page="palm" place="page" /></div>}
    </PalmLookPage>
  ) : (
    <div className="mx-auto w-full max-w-xl space-y-3 px-3 pb-4 pt-3">
      {inputs}
      {shown ? (
        <PalmHome
          language={language}
          reading={shown}
          name={name}
          dateLabel={fmtDate(shown.date)}
          summary={readingSummary(lang, shown)}
          hero={hero3D(shown)}
          hubFacts={hubFacts}
          onOpenHub={openHub}
          onResult={() => setTool('result')}
          onPdf={() => openPaper(setPdfOpen)}
          onCard={() => openPaper(setCardOpen)}
          onNewScan={onNewScan}
          arrive={arrive}
        />
      ) : (
        <PalmWelcome
          language={language}
          hand={hand}
          onHand={setHand}
          hero={hero3D(null)}
          busy={busy}
          onCamera={onNewScan}
          onGallery={() => fileRef.current?.click()}
          onManual={() => startManual()}
          onSources={() => setTool('sources')}
        />
      )}
      {shown && <SmartBannerAd page="palm" place="page" />}
    </div>
  );

  return (
    <PalmSkinContext.Provider value={isPhone ? look : 'plain'}>
    <PalmStageProvider look={isPhone ? look : null} reading={reading && !isEmptyReading(reading) ? reading : tool ? reading : null} hand={hand} hold={covered}>
    <div data-testid="palm-page" className="text-dj-text">
      {body}

      {toolScreen}

      {real3D && (
        <DetailScreen language={language} testId="palm-3d-screen" title={T({ or: 'ହାତ 3D ରେ', hi: 'हाथ 3D में', en: 'The hand in 3D' })} subtitle={T(HAND_LABEL[shown?.hand ?? hand])} onClose={() => setReal3D(false)} skin={isPhone ? `${palmLookClass(look)} dj-palm-screen` : undefined}>
          <div className="dj-stage overflow-hidden rounded-3xl">{hero3D(shown, true)}</div>
        </DetailScreen>
      )}

      {scanOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <PalmScanScreen
            lang={lang}
            look={look}
            hand={hand}
            onHandChange={setHand}
            analyze={async url => {
              const { result, reading: r } = await analyze(url, hand);
              pendingRef.current = r ?? null;
              return result;
            }}
            onClose={() => setScanOpen(false)}
            onDone={() => {
              const r = pendingRef.current;
              pendingRef.current = null;
              setScanOpen(false);
              if (r) {
                commit(r);
                setArrive(true);
              }
            }}
          />,
          document.body
        )}

      {reading && pdfData && (
        <PalmPatrikaPdfModal
          reading={reading}
          open={pdfOpen}
          onClose={() => setPdfOpen(false)}
          nativeName={name}
          handLabel={T(HAND_LABEL[reading.hand])}
          dateLabel={fmtDate(reading.date)}
          summary={readingSummary(lang, reading)}
          palmPhotoUrl={reading.photo}
          {...pdfData}
        />
      )}
      {reading && (
        <ViralPalmCardModal
          reading={reading}
          open={cardOpen}
          onClose={() => setCardOpen(false)}
          nativeName={name}
          handLabel={T(HAND_LABEL[reading.hand])}
          shapeLabel={itemOrigin(reading, 'shape:hasta') === 'none' ? '' : reading.shape.hasta === 'akasha' ? T({ or: 'ସାମୁଦ୍ରିକ ପରମ୍ପରା', hi: 'सामुद्रिक परंपरा', en: 'Samudrika tradition' }) : T(HASTA_SHAPE[reading.shape.hasta].name)}
          summary={readingSummary(lang, reading)}
          lines={cardLines}
          sourcesLine={T(PALM_SOURCES_LINE)}
          dateLabel={fmtDate(reading.date)}
          palmPhotoUrl={reading.photo}
        />
      )}
    </div>
    </PalmStageProvider>
    </PalmSkinContext.Provider>
  );
};

export default AdvancePalmReader;
