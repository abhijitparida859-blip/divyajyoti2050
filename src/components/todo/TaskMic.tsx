// The round mic of the Planner: speaks a task's name into a field. Nothing is drawn where the phone cannot listen.
import React, { useEffect, useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { canDictateTask, startTaskDictation } from '../../core/todo/voiceTask';

export const TaskMic: React.FC<{ onText: (text: string) => void; gold?: boolean; testId?: string }> = ({ onText, gold = false, testId }) => {
  const { language } = useI18n();
  const [able] = useState(canDictateTask);
  const [listening, setListening] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  if (!able) return null;
  const label = listening
    ? { or: 'ଶୁଣିବା ବନ୍ଦ କରନ୍ତୁ', hi: 'सुनना बंद करें', en: 'Stop listening' }
    : { or: 'କହି ଲେଖନ୍ତୁ', hi: 'बोलकर लिखें', en: 'Speak' };
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={listening}
      aria-label={label[language]}
      onClick={() => {
        if (listening) {
          stop.current?.();
          stop.current = null;
          setListening(false);
          return;
        }
        stop.current = startTaskDictation(language, onText, () => {
          stop.current = null;
          setListening(false);
        });
        setListening(!!stop.current);
      }}
      className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full active:scale-95 ${
        listening ? 'bg-dj-bad text-dj-on-accent' : gold ? 'dj-pl-gold' : 'text-dj-accent'
      }`}
    >
      <Mic className="h-5 w-5" aria-hidden="true" />
    </button>
  );
};
