// The four options of the Marriage Match phone page and the tools in each. Every tool lives in exactly one
// option; new Milan features go into an option's tools, never as another card on the page.
import { CalendarDays, Grid, Orbit, ScrollText, Shield, ShieldCheck, Sparkles, Star } from 'lucide-react';
import type React from 'react';

type Tri = { or: string; hi: string; en: string };

export type MilanToolId =
  | 'kootas'
  | 'extras'
  | 'dosha'
  | 'upaya'
  | 'remedies'
  | 'charts'
  | 'planets'
  | 'sky3d'
  | 'muhurta'
  | 'report';

export type MilanHubId = 'guna' | 'dosh' | 'kundali' | 'muhurta';
export type MilanTone = 'accent' | 'info' | 'good' | 'warm' | 'bad' | 'plum';

export interface MilanTool {
  id: MilanToolId;
  label: Tri;
  icon: React.ComponentType<{ className?: string }>;
}

export interface MilanHub {
  id: MilanHubId;
  title: Tri;
  tone: MilanTone;
  icon: React.ComponentType<{ className?: string }>;
  tools: MilanTool[];
}

export const MILAN_HUBS: MilanHub[] = [
  {
    id: 'guna',
    title: { or: 'ଗୁଣ ମେଳକ', hi: 'गुण मिलान', en: 'Guna match' },
    tone: 'accent',
    icon: Star,
    tools: [
      { id: 'kootas', label: { or: '୮ କୂଟ', hi: '८ कूट', en: '8 Kootas' }, icon: Star },
      { id: 'extras', label: { or: 'ରଜ୍ଜୁ, ବେଧ ଓ ଗୋତ୍ର', hi: 'रज्जु, वेध व गोत्र', en: 'Rajju, Vedha & Gotra' }, icon: ScrollText },
    ],
  },
  {
    id: 'dosh',
    title: { or: 'ଦୋଷ ଓ ଉପାୟ', hi: 'दोष व उपाय', en: 'Doshas & remedies' },
    tone: 'bad',
    icon: Shield,
    tools: [
      { id: 'dosha', label: { or: 'ଦୋଷ ଯାଞ୍ଚ', hi: 'दोष जाँच', en: 'Dosha check' }, icon: Shield },
      { id: 'upaya', label: { or: 'ପରମ୍ପରାରୁ ଉପାୟ', hi: 'परंपरा के उपाय', en: 'Traditional remedies' }, icon: ShieldCheck },
      { id: 'remedies', label: { or: 'ସହଜ ଉପାୟ', hi: 'आसान उपाय', en: 'Simple remedies' }, icon: Sparkles },
    ],
  },
  {
    id: 'kundali',
    title: { or: 'ଦୁହିଁଙ୍କ କୁଣ୍ଡଳୀ', hi: 'दोनों की कुण्डली', en: 'Both charts' },
    tone: 'info',
    icon: Grid,
    tools: [
      { id: 'charts', label: { or: 'ଚକ୍ର', hi: 'चक्र', en: 'Charts' }, icon: Grid },
      { id: 'planets', label: { or: '୯ ଗ୍ରହ', hi: '९ ग्रह', en: '9 planets' }, icon: Orbit },
      { id: 'sky3d', label: { or: '3D ଆକାଶ', hi: '3D आकाश', en: '3D sky' }, icon: Sparkles },
    ],
  },
  {
    id: 'muhurta',
    title: { or: 'ବିବାହ ମୁହୂର୍ତ୍ତ', hi: 'विवाह मुहूर्त', en: 'Wedding dates' },
    tone: 'warm',
    icon: CalendarDays,
    tools: [{ id: 'muhurta', label: { or: 'ଶୁଭ ଦିନ', hi: 'शुभ दिन', en: 'Good days' }, icon: CalendarDays }],
  },
];

/** The order of the tool screens (prev / next walk through it). */
export const MILAN_SCREEN_TOOLS: MilanTool[] = MILAN_HUBS.flatMap(h => h.tools);

export const hubOfMilanTool = (id: MilanToolId): MilanHub | undefined => MILAN_HUBS.find(h => h.tools.some(t => t.id === id));
