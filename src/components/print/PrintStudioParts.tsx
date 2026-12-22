// Controls of the "Print calendar" screen: design sketches, switches and the name card.
import React from 'react';
import { Check, ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { MAX_PRINT_SHOPS, MAX_SERVICE_LINES, isShopEmpty, type PrintShop } from '../../core/print/printShops';
import { MONTH_NAMES } from '../calendar/calendarShared';
import { Segments, cardClass, rowButtonClass } from '../calendar/calendarUi';
import type { PrintOwner } from './CalendarPrintPages';
import type { PrintDesignId, PrintLang } from './calendarPrint';
import { readPicture, readShopPhoto } from './printPictures';

export const Switch: React.FC<{ label: string; note?: string; on: boolean; onChange: (v: boolean) => void; testId: string }> = ({ label, note, on, onChange, testId }) => (
  <button type="button" role="switch" aria-checked={on} data-testid={testId} onClick={() => onChange(!on)} className="flex min-h-[3.25rem] w-full items-center gap-3 py-1.5 text-left cursor-pointer">
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold">{label}</span>
      {note && <span className="block text-xs text-dj-muted">{note}</span>}
    </span>
    <span className={`relative h-7 w-12 shrink-0 rounded-full border border-dj-line ${on ? 'bg-dj-accent' : 'bg-dj-surface-2'}`} aria-hidden="true">
      <span className={`absolute left-0.5 top-0.5 h-[1.375rem] w-[1.375rem] rounded-full border border-dj-line bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
    </span>
  </button>
);

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; hint?: string; max: number; testId: string; type?: string }> = ({ label, value, onChange, hint, max, testId, type = 'text' }) => (
  <label className="block text-sm font-semibold">
    {label}
    <input
      type={type}
      value={value}
      maxLength={max}
      placeholder={hint}
      data-testid={testId}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1 min-h-[2.875rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-base font-normal text-dj-text placeholder:text-dj-muted"
    />
  </label>
);

const cells = (color: string, x: number, y: number, w: number, h: number, c: number, r: number) =>
  Array.from({ length: c * r }, (_, i) => (
    <rect
      key={i}
      x={x + (i % c) * (w / c) + 0.5}
      y={y + Math.floor(i / c) * (h / r) + 0.5}
      width={w / c - 1}
      height={h / r - 1}
      rx="0.8"
      fill={color}
      opacity={i % c === 0 && c === 7 ? 0.75 : 0.28}
    />
  ));

/** Small drawing of a design, in the chosen colour. */
export const DesignSketch: React.FC<{ id: PrintDesignId; color: string }> = ({ id, color }) => {
  return (
    <svg viewBox="0 0 42 59" className="h-[4.25rem] w-[3rem]" aria-hidden="true">
      <rect x="0.5" y="0.5" width="41" height="58" rx="2.5" fill="#fff" stroke={color} />
      {id === 'regional' && (
        <>
          <rect x="2" y="2" width="38" height="55" rx="2" fill="none" stroke={color} strokeWidth="1.4" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${4 + i * 6} 4l3 3.5l3 -3.5z`} fill="#d99a1c" />
          ))}
          <rect x="4" y="9" width="34" height="11" rx="1.5" fill="#f6c667" />
          <rect x="4" y="21.5" width="34" height="3" rx="1" fill={color} />
          {cells(color, 4, 26, 34, 18, 7, 4)}
          <rect x="4" y="46" width="20" height="8" rx="1" fill="none" stroke={color} strokeWidth=".7" />
          <path d="M5.5 48.5h17M5.5 51h17" stroke={color} strokeWidth=".6" opacity=".6" />
          <rect x="26" y="46" width="12" height="8" rx="1" fill={color} opacity=".25" />
        </>
      )}
      {id === 'agent' && (
        <>
          <rect x="2.500" y="2.500" width="37" height="9" rx="1.500" fill={color} />
          <path d="M11 6h20M14 9h14" stroke="#ffdc73" strokeWidth="1.400" />
          <rect x="2.500" y="13" width="37" height="6" rx="1" fill="#f6c667" />
          {[0, 1, 2, 3, 4, 5, 6].map((r) => (
            <rect key={r} x="2.500" y={21 + r * 4} width="4.500" height="3.200" rx=".6" fill={color} />
          ))}
          {cells(color, 8, 20.5, 22, 28, 5, 7)}
          <rect x="31" y="21" width="8.500" height="27" rx="1" fill="#fff3c9" stroke={color} strokeWidth=".6" />
        </>
      )}
      {id === 'picture' && (
        <>
          <rect x="3" y="3" width="36" height="17" rx="1.5" fill="#f6c667" />
          <circle cx="30" cy="9" r="3.2" fill="#d9480f" />
          <path d="M3 20l10-8 8 6 7-5 11 7z" fill={color} opacity=".6" />
          {cells(color, 3, 22, 36, 26, 7, 5)}
        </>
      )}
      {id === 'big' && (
        <>
          <rect x="3" y="3" width="36" height="6" rx="1.5" fill="#f6c667" />
          {[0, 1, 2, 3, 4, 5, 6].map((r) => (
            <rect key={r} x="3" y={11.5 + r * 5.4} width="6" height="4.400" rx=".8" fill={color} />
          ))}
          {cells(color, 10, 11, 29, 38, 5, 7)}
        </>
      )}
      {id === 'daily' &&
        [0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${3 + (i % 2) * 18.5} ${3 + Math.floor(i / 2) * 27})`}>
            <rect width="17.5" height="26" rx="1.5" fill="none" stroke={color} strokeWidth=".7" />
            <rect width="17.5" height="4" rx="1.5" fill={color} />
            <text x="8.75" y="16" textAnchor="middle" fontSize="10" fontWeight="800" fill={color}>{i + 1}</text>
            <path d="M3 20h11.500M3 23h8" stroke={color} strokeWidth=".8" opacity=".5" />
          </g>
        ))}
      {id !== 'daily' && <rect x="3" y="50" width="36" height="6" rx="1.2" fill={color} />}
    </svg>
  );
};

export interface OwnerCardProps {
  language: PrintLang;
  formatNumber: (n: number | string) => string;
  title: React.ReactNode;
  kind: PrintOwner['kind'];
  onKind: (k: PrintOwner['kind']) => void;
  family: string;
  onFamily: (v: string) => void;
  shops: PrintShop[];
  shop: PrintShop | undefined;
  onPick: (id: string) => void;
  onAdd: () => void;
  onChange: (patch: Partial<PrintShop>) => void;
  onDelete: () => void;
  editing: boolean;
  onEditing: (v: boolean) => void;
  onBadPicture: () => void;
  price: string;
}

/** Whose name is printed: home, a shop (several can be kept), or an empty band. */
export const OwnerCard: React.FC<OwnerCardProps> = (p) => {
  const { language, shop } = p;
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const picture = async (file: File | undefined, field: 'logo' | 'photo') => {
    if (!file) return;
    try {
      if (field === 'logo') p.onChange({ logo: await readPicture(file, 320, 0.85) });
      else {
        const { whole, near } = await readShopPhoto(file, 360, 0.85);
        p.onChange(near ? { photo: near, photoOther: whole } : { photo: whole, photoOther: '' });
      }
    } catch {
      p.onBadPicture();
    }
  };
  return (
    <section data-testid="print-owner-card" className={cardClass}>
      {p.title}
      <Segments<PrintOwner['kind']>
        label={L('କାହା ନାମରେ', 'किसके नाम से', 'In whose name')}
        testId="print-owner"
        value={p.kind}
        onChange={p.onKind}
        items={[
          { id: 'home', label: L('ମୋ ଘର', 'मेरा घर', 'My home') },
          { id: 'shop', label: L('ଦୋକାନ / ସଂସ୍ଥା', 'दुकान / संस्था', 'Shop / group') },
          { id: 'blank', label: L('ଖାଲି ପଟି', 'खाली पट्टी', 'Blank band') },
        ]}
      />

      {p.kind === 'home' && (
        <div className="mt-3">
          <Field
            label={L('ପରିବାରର ନାମ (ଇଚ୍ଛା ହେଲେ)', 'परिवार का नाम (चाहें तो)', 'Family name (optional)')}
            hint={L('ଯେପରି: ଦାଶ ପରିବାର', 'जैसे: शर्मा परिवार', 'e.g. The Sharma family')}
            value={p.family}
            max={50}
            testId="print-family"
            onChange={p.onFamily}
          />
        </div>
      )}

      {p.kind === 'blank' && (
        <p className="mt-3 text-sm text-dj-muted">
          {L(
            'ନାମର ଜାଗା ଖାଲି ରହିବ। ସେଠାରେ ଯେକୌଣସି ଦୋକାନର ମୋହର କିମ୍ବା ଷ୍ଟିକର୍ ଲଗାଇପାରିବେ।',
            'नाम की जगह खाली रहेगी। वहाँ किसी भी दुकान की मोहर या स्टिकर लगा सकते हैं।',
            'The place for the name stays empty, for any shop’s stamp or sticker.'
          )}
        </p>
      )}

      {p.kind === 'shop' && (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-1.5" data-testid="print-shops">
            {p.shops.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={s.id === shop?.id}
                onClick={() => p.onPick(s.id)}
                className={`min-h-[2.75rem] max-w-full truncate rounded-full border px-3.5 text-sm font-semibold cursor-pointer ${
                  s.id === shop?.id ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2'
                }`}
              >
                {s.name.trim() || `${L('ନାମ', 'नाम', 'Name')} ${p.formatNumber(i + 1)}`}
              </button>
            ))}
            {p.shops.length < MAX_PRINT_SHOPS && (
              <button type="button" data-testid="print-shop-add" onClick={p.onAdd} className="inline-flex min-h-[2.75rem] items-center gap-1 rounded-full border border-dashed border-dj-accent px-3.5 text-sm font-semibold text-dj-accent cursor-pointer">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {L('ନୂଆ ନାମ', 'नया नाम', 'New name')}
              </button>
            )}
          </div>
          {shop && !p.editing && (
            <button type="button" data-testid="print-shop-edit" onClick={() => p.onEditing(true)} className={`${rowButtonClass} w-full`}>
              <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
              {L('ନାମ, ଫୋନ, ଲୋଗୋ ବଦଳାନ୍ତୁ', 'नाम, फ़ोन, लोगो बदलें', 'Change name, phone, logo')}
            </button>
          )}
          {shop && p.editing && (
            <div data-testid="print-shop-form" className="space-y-2.5">
              <Field
                label={L('ନାମ', 'नाम', 'Name')}
                hint={L('ଦୋକାନ, ଏଜେଣ୍ଟ, ମନ୍ଦିର କମିଟି, ସ୍କୁଲ', 'दुकान, एजेंट, मंदिर समिति, स्कूल', 'Shop, agent, temple committee, school')}
                value={shop.name}
                max={60}
                testId="print-shop-name"
                onChange={(name) => p.onChange({ name })}
              />
              <Field label={L('କାମ', 'काम', 'What you do')} hint={L('ଯେପରି: ମିଠା ଓ ନମକୀନ', 'जैसे: मिठाई व नमकीन', 'e.g. Sweets and snacks')} value={shop.line} max={70} testId="print-shop-line" onChange={(line) => p.onChange({ line })} />
              <Field label={L('ଫୋନ ନମ୍ବର', 'फ़ोन नंबर', 'Phone number')} value={shop.phone} max={40} type="tel" testId="print-shop-phone" onChange={(phone) => p.onChange({ phone })} />
              <Field label={L('ଠିକଣା', 'पता', 'Address')} value={shop.address} max={80} testId="print-shop-address" onChange={(address) => p.onChange({ address })} />
              <Field label={L('ଅଫର୍ କିମ୍ବା ଶୁଭେଚ୍ଛା', 'ऑफ़र या शुभकामना', 'Offer or greeting')} hint={L('ଯେପରି: ନୂଆ ବର୍ଷର ଶୁଭେଚ୍ଛା', 'जैसे: नए साल की शुभकामनाएँ', 'e.g. Happy new year')} value={shop.offer} max={80} testId="print-shop-offer" onChange={(offer) => p.onChange({ offer })} />
              <details data-testid="print-shop-month-offers" className="rounded-2xl border border-dj-line bg-dj-surface-2 px-3">
                <summary className="flex min-h-[2.75rem] cursor-pointer items-center text-sm font-semibold">
                  {L('ପ୍ରତି ମାସର ଅଲଗା ଅଫର୍ (ଇଚ୍ଛା ହେଲେ)', 'हर महीने का अलग ऑफ़र (चाहें तो)', 'A different offer each month (optional)')}
                  {shop.monthOffers.some((o) => o.trim()) && <span className="ms-1 text-dj-accent">{`· ${p.formatNumber(shop.monthOffers.filter((o) => o.trim()).length)}`}</span>}
                </summary>
                <p className="pb-2 text-sm text-dj-muted">
                  {L('ଖାଲି ମାସରେ ଉପରର ଅଫର୍ ଛପିବ।', 'खाली महीने में ऊपर वाला ऑफ़र छपेगा।', 'A month left empty prints the offer above.')}
                </p>
                <div className="space-y-2 pb-3">
                  {MONTH_NAMES[language].map((m, i) => (
                    <Field
                      key={m}
                      label={m}
                      hint={shop.offer || L('ଯେପରି: ଦୀପାବଳି ଅଫର୍', 'जैसे: दीवाली ऑफ़र', 'e.g. Diwali offer')}
                      value={shop.monthOffers[i] || ''}
                      max={80}
                      testId={`print-shop-month-offer-${i}`}
                      onChange={(v) => p.onChange({ monthOffers: shop.monthOffers.map((o, k) => (k === i ? v : o)) })}
                    />
                  ))}
                </div>
              </details>
              <label className="block text-sm font-semibold">
                {L('ଆପଣଙ୍କ ସେବା (ପ୍ରତି ଧାଡ଼ିରେ ଗୋଟିଏ)', 'आपकी सेवाएँ (हर लाइन में एक)', 'Your services (one a line)')}
                <textarea
                  value={shop.services}
                  rows={4}
                  maxLength={MAX_SERVICE_LINES * 60}
                  placeholder={L('ଯେପରି:\nବିବାହ ଅର୍ଡର\nଘରକୁ ଡେଲିଭରି', 'जैसे:\nशादी के ऑर्डर\nघर पर डिलीवरी', 'e.g.\nWedding orders\nHome delivery')}
                  data-testid="print-shop-services"
                  onChange={(e) => p.onChange({ services: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-3 py-2.5 text-base font-normal text-dj-text placeholder:text-dj-muted"
                />
              </label>
              <Field
                label={L('QR ପାଇଁ ଲିଙ୍କ (ଇଚ୍ଛା ହେଲେ)', 'QR के लिए लिंक (चाहें तो)', 'Link for the QR (optional)')}
                hint={L('ଖାଲି ଥିଲେ QR ରୁ ଫୋନ ଲାଗିବ', 'खाली रहे तो QR से फ़ोन लगेगा', 'If empty, the QR calls your number')}
                value={shop.link}
                max={160}
                type="url"
                testId="print-shop-link"
                onChange={(link) => p.onChange({ link })}
              />
              <div className="grid grid-cols-2 gap-2">
                {(['logo', 'photo'] as const).map((f) => (
                  <div key={f}>
                    <label className={`${rowButtonClass} w-full`}>
                      {shop[f] ? <img src={shop[f]} alt="" className="h-8 w-8 rounded object-contain" /> : <ImagePlus className="h-5 w-5" aria-hidden="true" />}
                      {f === 'logo' ? L('ଲୋଗୋ', 'लोगो', 'Logo') : L('ଫଟୋ', 'फ़ोटो', 'Photo')}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        data-testid={`print-shop-${f}`}
                        onChange={(e) => {
                          void picture(e.target.files?.[0], f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {shop[f] && (
                      <button type="button" onClick={() => p.onChange(f === 'logo' ? { logo: '' } : { photo: '', photoOther: '' })} className="min-h-[2.75rem] w-full text-sm font-semibold text-dj-bad cursor-pointer">
                        {L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {shop.photo && shop.photoOther && (
                <button type="button" data-testid="print-shop-photo-swap" onClick={() => p.onChange({ photo: shop.photoOther, photoOther: shop.photo })} className={`${rowButtonClass} w-full`}>
                  <img src={shop.photoOther} alt="" className="h-8 w-8 rounded object-contain" />
                  {L('ଫଟୋର ଏହି ରୂପ ଲଗାନ୍ତୁ', 'फ़ोटो का यह रूप लगाएँ', 'Use this cut of the photo')}
                </button>
              )}
              <div className="flex gap-2">
                <button type="button" data-testid="print-shop-done" onClick={() => p.onEditing(false)} className="inline-flex min-h-[2.75rem] flex-1 items-center justify-center rounded-2xl bg-dj-accent px-3 text-sm font-semibold text-dj-on-accent cursor-pointer">
                  {L('ହୋଇଗଲା', 'हो गया', 'Done')}
                </button>
                <button type="button" data-testid="print-shop-delete" aria-label={L('ଏହି ନାମ ହଟାନ୍ତୁ', 'यह नाम हटाएँ', 'Delete this name')} onClick={p.onDelete} className={`${rowButtonClass} text-dj-bad`}>
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {p.kind !== 'home' && (
        <p data-testid="print-sell-note" className="mt-3 rounded-2xl bg-dj-surface-2 px-3 py-2.5 text-sm">
          {L('ଗୋଟିଏ PDF ରୁ ଯେତେ ଇଚ୍ଛା କପି ଛପାଇ ବାଣ୍ଟି କିମ୍ବା ବିକ୍ରି କରିପାରିବେ।', 'एक PDF से जितनी चाहें कॉपी छपवाकर बाँट या बेच सकते हैं।', 'Print as many copies of one PDF as you like, to give away or to sell.')}
          {/* No amount on screen while the app is free for now */}
          {p.price &&
            ` ${L(`${p.price} ରେ ୫ଟି ଅଲଗା କ୍ୟାଲେଣ୍ଡର, ଯେପରି ୫ଟି ଦୋକାନ ପାଇଁ।`, `${p.price} में ५ अलग कैलेंडर, जैसे ५ दुकानों के लिए।`, `${p.price} covers 5 different calendars, for example for 5 shops.`)}`}
        </p>
      )}
    </section>
  );
};

export interface ShopBatchProps {
  language: PrintLang;
  formatNumber: (n: number | string) => string;
  shops: PrintShop[];
  picked: string[];
  onPicked: (ids: string[]) => void;
  /** Makes one PDF for each picked shop. */
  onMake: () => void;
  busy: boolean;
  /** "3 of 5" while the PDFs are being made. */
  progress: string;
}

/** A press or an agent: the same calendar for many shops, one PDF each. */
export const ShopBatchCard: React.FC<ShopBatchProps> = (p) => {
  const L = (or: string, hi: string, en: string) => (p.language === 'or' ? or : p.language === 'hi' ? hi : en);
  const list = p.shops.filter((s) => !isShopEmpty(s));
  if (list.length < 2) return null;
  const toggle = (id: string) => p.onPicked(p.picked.includes(id) ? p.picked.filter((x) => x !== id) : [...p.picked, id]);
  const n = p.picked.filter((id) => list.some((s) => s.id === id)).length;
  return (
    <section data-testid="print-batch-card" className={`${cardClass} mt-3`}>
      <h3 className="text-base font-bold">{L('ଅନେକ ଦୋକାନ ଏକାଥରେ', 'कई दुकानें एक साथ', 'Many shops at once')}</h3>
      <p className="mt-1 text-sm text-dj-muted">
        {L('ସେହି ଏକା କ୍ୟାଲେଣ୍ଡର, ପ୍ରତି ଦୋକାନ ପାଇଁ ଅଲଗା PDF।', 'वही कैलेंडर, हर दुकान की अलग PDF।', 'The same calendar, one PDF for each shop.')}
      </p>
      <div className="mt-2 space-y-1.5">
        {list.map((s) => {
          const on = p.picked.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              data-testid={`print-batch-${s.id}`}
              onClick={() => toggle(s.id)}
              className={`flex min-h-[2.75rem] w-full items-center gap-2.5 rounded-2xl border px-3 text-start text-sm font-semibold cursor-pointer ${on ? 'border-dj-accent bg-dj-surface-2' : 'border-dj-line'}`}
            >
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${on ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line'}`}>
                {on && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              </span>
              <span className="truncate">{s.name.trim() || s.phone || '—'}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2">
        <button type="button" data-testid="print-batch-all" onClick={() => p.onPicked(n === list.length ? [] : list.map((s) => s.id))} className={rowButtonClass}>
          {n === list.length ? L('କିଛି ନୁହେଁ', 'कोई नहीं', 'None') : L('ସବୁ', 'सभी', 'All')}
        </button>
        <button
          type="button"
          data-testid="print-batch-make"
          disabled={n < 1 || p.busy}
          onClick={p.onMake}
          className="inline-flex min-h-[2.75rem] flex-1 items-center justify-center rounded-2xl bg-dj-accent px-3 text-sm font-semibold text-dj-on-accent cursor-pointer disabled:opacity-50"
        >
          {p.busy && p.progress
            ? p.progress
            : n < 1
              ? L('ଉପରେ ଦୋକାନ ବାଛନ୍ତୁ', 'ऊपर दुकानें चुनें', 'Pick shops above')
              : L(`${p.formatNumber(n)}ଟି PDF ତିଆରି କରନ୍ତୁ`, `${p.formatNumber(n)} PDF बनाएँ`, `Make ${p.formatNumber(n)} PDFs`)}
        </button>
      </div>
    </section>
  );
};
