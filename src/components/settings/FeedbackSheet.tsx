// Settings → Rate & feedback: the Google Play rating, and (once the owner has set an address)
// an email with the user's own words. Nothing is sent without the user pressing Send in their mail app.
import React, { useState } from "react";
import { Mail, Star } from "lucide-react";
import { useI18n } from "../../localization/i18n";
import { APP_VERSION_NAME } from "../../core/appLinks";
import {
  canWriteFeedback,
  feedbackMailto,
  requestPlayRating,
  type FeedbackKind,
} from "../../core/feedback/feedback";
import { BottomSheet } from "../ui/BottomSheet";

type Tri = { or: string; hi: string; en: string };

const KINDS: readonly { id: FeedbackKind; label: Tri }[] = [
  { id: "idea", label: { or: "ପରାମର୍ଶ", hi: "सुझाव", en: "Idea" } },
  { id: "problem", label: { or: "ସମସ୍ୟା", hi: "समस्या", en: "Problem" } },
  { id: "praise", label: { or: "ଭଲ ଲାଗିଲା", hi: "अच्छा लगा", en: "Liked it" } },
];

export const FeedbackBody: React.FC<{ canWrite?: boolean }> = ({
  canWrite = canWriteFeedback(),
}) => {
  const { language } = useI18n();
  const pick = (x: Tri) => x[language];
  const [kind, setKind] = useState<FeedbackKind>("idea");
  const [text, setText] = useState("");
  const [asked, setAsked] = useState(false);
  const page =
    typeof window !== "undefined"
      ? (window.location.hash || "#panjika").slice(1)
      : "panjika";
  const mailto = feedbackMailto(kind, text, {
    appVersion: APP_VERSION_NAME,
    language,
    page,
  });

  return (
    <div className="space-y-4" data-testid="feedback-body">
      <section className="space-y-2 rounded-2xl border border-dj-line bg-dj-surface p-3">
        <p className="text-base font-semibold">
          {pick({
            or: "ଆପ୍ ଭଲ ଲାଗୁଛି କି?",
            hi: "ऐप अच्छा लग रहा है?",
            en: "Enjoying the app?",
          })}
        </p>
        <p className="text-sm leading-snug text-dj-muted">
          {pick({
            or: "Google Play ରେ କିଛି ତାରା ଦେଲେ ଅଧିକ ଲୋକ ଏହି ଆପ୍ ଖୋଜି ପାଇବେ।",
            hi: "Google Play पर कुछ तारे देने से और लोग यह ऐप ढूँढ पाएँगे।",
            en: "A few stars on Google Play help more people find the app.",
          })}
        </p>
        <button
          type="button"
          data-testid="feedback-rate"
          onClick={() => {
            requestPlayRating();
            setAsked(true);
          }}
          className="inline-flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl bg-dj-accent px-3 text-base font-bold text-dj-on-accent cursor-pointer active:scale-[0.98]"
        >
          <Star className="h-5 w-5" aria-hidden="true" />
          {pick({
            or: "Google Play ରେ ମୂଲ୍ୟାଙ୍କନ କରନ୍ତୁ",
            hi: "Google Play पर रेटिंग दें",
            en: "Rate on Google Play",
          })}
        </button>
        {asked && (
          <p
            data-testid="feedback-rate-thanks"
            className="text-sm text-dj-good"
          >
            {pick({ or: "ଧନ୍ୟବାଦ!", hi: "धन्यवाद!", en: "Thank you!" })}
          </p>
        )}
      </section>

      {canWrite && (
        <section
          data-testid="feedback-write"
          className="space-y-2 rounded-2xl border border-dj-line bg-dj-surface p-3"
        >
          <p className="text-base font-semibold">
            {pick({ or: "ଆମକୁ ଲେଖନ୍ତୁ", hi: "हमें लिखें", en: "Write to us" })}
          </p>
          <div
            role="radiogroup"
            className="flex gap-1.5"
            aria-label={pick({ or: "ପ୍ରକାର", hi: "प्रकार", en: "Kind" })}
          >
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                role="radio"
                aria-checked={kind === k.id}
                data-testid={`feedback-kind-${k.id}`}
                onClick={() => setKind(k.id)}
                className={`min-h-[2.75rem] flex-1 rounded-full border px-2 text-sm font-semibold cursor-pointer ${
                  kind === k.id
                    ? "border-dj-accent bg-dj-accent text-dj-on-accent"
                    : "border-dj-line bg-dj-surface-2 text-dj-text"
                }`}
              >
                {pick(k.label)}
              </button>
            ))}
          </div>
          <textarea
            data-testid="feedback-text"
            value={text}
            maxLength={2000}
            rows={4}
            onChange={(e) => setText(e.target.value)}
            placeholder={pick({
              or: "ଆପଣଙ୍କ କଥା ଏଠାରେ ଲେଖନ୍ତୁ…",
              hi: "अपनी बात यहाँ लिखें…",
              en: "Write your words here…",
            })}
            className="w-full rounded-2xl border border-dj-line bg-dj-surface-2 p-3 text-base text-dj-text placeholder:text-dj-muted"
          />
          <p className="text-sm text-dj-muted">
            {pick({
              or: "ଆପଣଙ୍କ ମେଲ୍ ଆପ୍ ଖୋଲିବ; ଆପଣ Send ଦବାଇଲେ ହିଁ ଯିବ।",
              hi: "आपका मेल ऐप खुलेगा; आप Send दबाएँगे तभी जाएगा।",
              en: "Your mail app opens; it goes only when you press Send.",
            })}
          </p>
          <a
            data-testid="feedback-send"
            href={mailto ?? undefined}
            aria-disabled={!mailto}
            onClick={(e) => {
              if (!mailto) e.preventDefault();
            }}
            className={`inline-flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl border px-3 text-base font-semibold ${
              mailto
                ? "border-dj-accent text-dj-accent cursor-pointer"
                : "border-dj-line text-dj-muted pointer-events-none opacity-60"
            }`}
          >
            <Mail className="h-5 w-5" aria-hidden="true" />
            {pick({
              or: "ମେଲ୍ ରେ ପଠାନ୍ତୁ",
              hi: "मेल से भेजें",
              en: "Send by email",
            })}
          </a>
        </section>
      )}
    </div>
  );
};

export const FeedbackSheet: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { language } = useI18n();
  const pick = (x: Tri) => x[language];
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={pick({
        or: "ମୂଲ୍ୟାଙ୍କନ ଓ ମତାମତ",
        hi: "रेटिंग व सुझाव",
        en: "Rate and feedback",
      })}
      closeLabel={pick({ or: "ବନ୍ଦ କରନ୍ତୁ", hi: "बंद करें", en: "Close" })}
      testId="feedback-sheet"
      backKey="djFeedback"
    >
      <FeedbackBody />
    </BottomSheet>
  );
};
