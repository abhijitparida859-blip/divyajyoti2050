// Palm page (`#palm`), rebuilt 18 Dec 2026 (owner: "hame koi jhoot nehi bolna hai").
//
// Welcome → camera scan (PalmScanScreen: dashed hand outline, scan hum, shutter) or a gallery
// photo or filling by hand → home with the 3D hand, plain counts and six option cards; each
// option opens its tools on a full screen. Every item says whether the photo guessed it or the
// user picked it, every meaning names its book (palmSources.ts), and nothing gives an age, an
// illness, a score, a yoga or a promise. Readings stay on this phone (palmStore.ts).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { DetailScreen } from '../ui/DetailScreen';
import { analyzePalmImage, type AutoPalm } from './palmAutoScan';
import { Palm3D } from './PalmHero3D';
import { PalmScanScreen, type ScanAnalyzeResult } from './PalmScanScreen';
import { ViralPalmCardModal } from './ViralPalmCardModal';
import { PalmPatrikaPdfModal, type PalmPdfItem } from './PalmPatrikaPdfModal';
import type { RekhaKey } from './palmShastra1';
import {
  blankReading,
  HAND_LABEL,
  itemOrigin,
  lineSeen,
  LEVEL_LABEL,
  markPlace,
  ORIGIN_LABEL,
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
  MARK_NAME,
  MOUNT_NAME,
  MOUNT_TRADITION,
  PALM_BOOKS,
  PALM_NEVER,
  PALM_NOTICE,
  pick,
  refLabel,
  THUMB_REF,
  FINGERS_REF,
  type PalmLang,
  type Tri,
} from './palmSources';
import { clearReadings, loadHand, loadReadings, saveHand, saveReading } from './palmStore';
import { hubOfPalmTool, PALM_HUBS, PALM_SCREEN_TOOLS, PalmHome, PalmWelcome, type PalmHubId, type PalmToolId } from './PalmPhoneHome';
import { FiguresTool, HistoryTool, LineTool, MarksTool, MilanLinkTool, MountsTool, PatrikaTool, ShapeTool, SourcesTool } from './PalmTools';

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

/** Odia digits in Odia text (the Palm page writes Hindi and English counts with 0-9, as `readingSummary` does). */
const od = (x: number) => String(x).replace(/[0-9]/g, d => '୦୧୨୩୪୫୬୭୮୯'[Number(d)]);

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
  const [arrive, setArrive] = useState(false);
  const [tool, setTool] = useState<PalmToolId | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const pendingRef = useRef<PalmReading | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useBackToClose(tool !== null, 'palm-tool', () => setTool(null));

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
    setList(saveReading(r));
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
      return { result: { ok: true }, reading: r };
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

  const startManual = () => {
    const r = blankReading(hand);
    commit(r);
    setTool('line-ayu');
  };

  const openHub = (id: PalmHubId) => {
    const hub = PALM_HUBS.find(h => h.id === id);
    if (hub) setTool(hub.tools[0].id);
  };

  const fmtDate = (d: string) => {
    const [y, m, dd] = d.split('-');
    return formatNumber(`${dd}-${m}-${y}`);
  };

  const name = (commerce.vault?.[0]?.nativeName || '').trim() || T({ or: 'ମୋ ହାତ', hi: 'मेरी हथेली', en: 'My palm' });

  // Only lines and mounts the photo measured or the user picked are drawn on the 3D hand.
  const hero3D = (r: PalmReading | null) => {
    const lines = r
      ? Object.fromEntries(REKHA_KEYS.map(k => [k, itemOrigin(r, `line:${k}`) === 'none' ? { visible: 'absent', conf: 0 } : r.rekha[k]]))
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
        lang={lang}
        heightClass="h-[340px] sm:h-[400px]"
        onSelectElement={el => {
          if (!r) return;
          setTool(el.type === 'rekha' ? (`line-${el.key}` as PalmToolId) : 'mounts');
        }}
      />
    );
  };

  const hubFacts = useMemo<Partial<Record<PalmHubId, string>>>(() => {
    if (!reading) return {};
    const c = readingCounts(reading);
    const shape = shapeSeen(lang, reading.shape);
    return {
      rekha: T({ or: `${od(c.linesKnown)}/୭ ରୁ ${od(c.linesClear)} ସ୍ପଷ୍ଟ`, hi: `${c.linesKnown}/7 में ${c.linesClear} साफ़`, en: `${c.linesClear} clear of ${c.linesKnown}/7` }),
      // Nothing known yet is not "0 raised".
      parvat: (Object.keys(reading.parvat) as (keyof typeof reading.parvat)[]).every(k => itemOrigin(reading, `mount:${k}`) === 'none') ? T(ORIGIN_LABEL.none) : T({ or: `${od(c.mountsRaised)} ଉଠା`, hi: `${c.mountsRaised} उभरे`, en: `${c.mountsRaised} raised` }),
      banavat: itemOrigin(reading, 'shape:hasta') === 'none' ? T(ORIGIN_LABEL.none) : shape.hasta.split(' · ')[0],
      chinh: T({ or: `${od(c.marks)} ଚିହ୍ନ`, hi: `${c.marks} निशान`, en: `${c.marks} marks` }),
      milan: T({ or: 'କୁଣ୍ଡଳୀ ମିଳାନ ଦେଖନ୍ତୁ', hi: 'कुण्डली मिलान देखें', en: 'See Kundali Milan' }),
      patrika: T({ or: 'PDF · କାର୍ଡ · ଗ୍ରନ୍ଥ', hi: 'PDF · कार्ड · ग्रंथ', en: 'PDF · card · books' }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading, lang]);

  // ---------------------------------------------------------------- PDF / card data

  const originText = (r: PalmReading, key: PalmItemKey) => T(ORIGIN_LABEL[itemOrigin(r, key)]);

  const pdfData = useMemo(() => {
    if (!reading) return null;
    const lines: PalmPdfItem[] = REKHA_KEYS.map(k => {
      const t = LINE_TRADITION[k];
      const known = itemOrigin(reading, `line:${k}`) !== 'none';
      return {
        key: k,
        title: T(LINE_NAME[k]),
        seen: known ? lineSeen(lang, reading.rekha[k]) : T(ORIGIN_LABEL.none),
        origin: originText(reading, `line:${k}`),
        meaning: T(t.meaning),
        refs: t.refs.map(r => refLabel(lang, r)),
        leftOut: t.leftOut ? T(t.leftOut) : undefined,
      };
    });
    const mounts: PalmPdfItem[] = PARVAT_KEYS.map(k => ({
      key: k,
      title: T(MOUNT_NAME[k]),
      seen: itemOrigin(reading, `mount:${k}`) !== 'none' ? T(LEVEL_LABEL[reading.parvat[k].level]) : T(ORIGIN_LABEL.none),
      origin: originText(reading, `mount:${k}`),
      meaning: T(MOUNT_TRADITION[k].meaning),
      refs: MOUNT_TRADITION[k].refs.map(r => refLabel(lang, r)),
    }));
    const s = shapeSeen(lang, reading.shape);
    // An item nobody picked (and the photo did not measure) shows "not picked yet", never the
    // default value the reading starts with.
    const shapeVal = (k: 'hasta' | 'flex' | 'tip' | 'knots') => (itemOrigin(reading, `shape:${k}`) === 'none' ? T(ORIGIN_LABEL.none) : s[k]);
    const shape: PalmPdfItem[] = [
      { key: 'hasta', title: T({ or: 'ହାତର ଗଢ଼ଣ', hi: 'हाथ की बनावट', en: 'Hand shape' }), seen: shapeVal('hasta'), origin: originText(reading, 'shape:hasta'), refs: [refLabel(lang, HASTA_REF)] },
      { key: 'flex', title: T({ or: 'ବୁଢ଼ା ଆଙ୍ଗୁଠି', hi: 'अँगूठा', en: 'Thumb' }), seen: shapeVal('flex'), origin: originText(reading, 'shape:flex'), refs: [refLabel(lang, THUMB_REF)] },
      { key: 'tip', title: T({ or: 'ଆଙ୍ଗୁଠି ମୁନ', hi: 'उँगलियों के सिरे', en: 'Finger tips' }), seen: shapeVal('tip'), origin: originText(reading, 'shape:tip'), refs: [refLabel(lang, FINGERS_REF)] },
      { key: 'knots', title: T({ or: 'ଆଙ୍ଗୁଠି ଗଣ୍ଠି', hi: 'उँगलियों के जोड़', en: 'Finger joints' }), seen: shapeVal('knots'), origin: originText(reading, 'shape:knots'), refs: [refLabel(lang, FINGERS_REF)] },
    ].filter(it => !(it.key === 'hasta' && reading.shape.hasta === 'akasha'));
    const marks = seenMarks(reading).map(m => `${T(MARK_NAME[m.mark])} (${markPlace(lang, m)})`);
    return {
      lines,
      mounts,
      shape,
      marks,
      books: PALM_BOOKS.map(b => `${T(b.name)}: ${T(b.detail)}`),
      notice: PALM_NOTICE.map(T),
      never: [T({ or: 'ଏହି ଆପ୍ କେବେ କହେ ନାହିଁ:', hi: 'यह ऐप कभी नहीं कहता:', en: 'This app never says:' }), ...PALM_NEVER.map(T)],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading, lang]);

  const cardLines = useMemo(
    () =>
      reading
        ? (['ayu', 'buddhi', 'hridaya'] as RekhaKey[]).map(k => ({
            title: T(LINE_NAME[k]),
            seen: itemOrigin(reading, `line:${k}`) !== 'none' ? lineSeen(lang, reading.rekha[k]) : T(ORIGIN_LABEL.none),
          }))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reading, lang]
  );

  // ---------------------------------------------------------------- tool screen

  const toolBody = (id: PalmToolId) => {
    if (!reading && id !== 'sources' && id !== 'history') return null;
    if (id.startsWith('line-')) return <LineTool lang={lang} reading={reading!} k={id.slice(5) as RekhaKey} onChange={commit} />;
    switch (id) {
      case 'mounts':
        return <MountsTool lang={lang} reading={reading!} onChange={commit} />;
      case 'shape':
        return <ShapeTool lang={lang} reading={reading!} onChange={commit} />;
      case 'marks':
        return <MarksTool lang={lang} reading={reading!} onOpenLine={k => setTool(`line-${k}` as PalmToolId)} />;
      case 'bs-figures':
        return <FiguresTool lang={lang} />;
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
        return <PatrikaTool lang={lang} reading={reading!} onPdf={() => setPdfOpen(true)} onCard={() => setCardOpen(true)} />;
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
        title={hub ? T(hub.title) : ''}
        subtitle={reading ? `${T(HAND_LABEL[reading.hand])} · ${fmtDate(reading.date)}` : undefined}
        onClose={() => setTool(null)}
        footer={
          <div className="flex items-center gap-2">
            {prev ? (
              <button type="button" data-testid="palm-tool-prev" onClick={() => setTool(prev.id)} className={navBtn}>
                <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="line-clamp-2 min-w-0 text-left leading-tight">{T(prev.label)}</span>
              </button>
            ) : (
              <span className="flex-1" />
            )}
            {next ? (
              <button type="button" data-testid="palm-tool-next" onClick={() => setTool(next.id)} className={`${navBtn} justify-end`}>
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
          <div data-testid="palm-hub-chips" className={`dj-tone-${hub.tone} sticky -top-3 z-20 -mx-3 -mt-3 border-b border-dj-line bg-dj-bg px-3 py-2`}>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
              {hub.tools.map(t => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`palm-hub-chip-${t.id}`}
                    aria-current={t.id === tool}
                    onClick={() => setTool(t.id)}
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
        <div key={tool} className="space-y-3 pt-1">
          {toolBody(tool)}
        </div>
      </DetailScreen>
    );
  })();

  return (
    <div data-testid="palm-page" className="mx-auto w-full max-w-xl space-y-3 px-3 pb-4 pt-3 text-dj-text">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" data-testid="palm-file-input" onChange={e => void onGalleryFile(e.target.files?.[0])} />

      {message && (
        <div data-testid="palm-message" role="status" className="rounded-2xl border border-dj-bad/40 bg-dj-bad/10 px-3 py-2 text-sm font-semibold text-dj-text">
          {message}
        </div>
      )}

      {reading ? (
        <PalmHome
          language={language}
          reading={reading}
          name={name}
          dateLabel={fmtDate(reading.date)}
          summary={readingSummary(lang, reading)}
          hero={hero3D(reading)}
          hubFacts={hubFacts}
          onOpenHub={openHub}
          onPdf={() => setPdfOpen(true)}
          onCard={() => setCardOpen(true)}
          onNewScan={() => {
            setMessage('');
            setScanOpen(true);
          }}
          arrive={arrive}
        />
      ) : (
        <PalmWelcome
          language={language}
          hand={hand}
          onHand={setHand}
          hero={hero3D(null)}
          busy={busy}
          onCamera={() => {
            setMessage('');
            setScanOpen(true);
          }}
          onGallery={() => fileRef.current?.click()}
          onManual={startManual}
          onSources={() => setTool('sources')}
        />
      )}

      {toolScreen}

      {scanOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <PalmScanScreen
            lang={lang}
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
          open={pdfOpen}
          onClose={() => setPdfOpen(false)}
          nativeName={name}
          handLabel={T(HAND_LABEL[reading.hand])}
          dateLabel={reading.date}
          summary={readingSummary(lang, reading)}
          palmPhotoUrl={reading.photo}
          {...pdfData}
        />
      )}
      {reading && (
        <ViralPalmCardModal
          open={cardOpen}
          onClose={() => setCardOpen(false)}
          nativeName={name}
          handLabel={T(HAND_LABEL[reading.hand])}
          shapeLabel={reading.shape.hasta === 'akasha' ? T({ or: 'ସାମୁଦ୍ରିକ ପରମ୍ପରା', hi: 'सामुद्रिक परंपरा', en: 'Samudrika tradition' }) : T(HASTA_SHAPE[reading.shape.hasta].name)}
          summary={readingSummary(lang, reading)}
          lines={cardLines}
          sourcesLine={T({ or: 'ଅର୍ଥର ଗ୍ରନ୍ଥ: ବୃହତ୍ ସଂହିତା · କାଇରୋ (୧୯୧୬)', hi: 'अर्थ के ग्रंथ: बृहत् संहिता · कीरो (1916)', en: 'Meanings from: Brihat Samhita · Cheiro (1916)' })}
          dateLabel={reading.date}
          palmPhotoUrl={reading.photo}
        />
      )}
    </div>
  );
};

export default AdvancePalmReader;
