import type { AppIconName } from '@/components/app-icon';
import type { MasteryDomain } from '@/engine/srsEngine';
import type { SupportedLanguage } from '@/services/audio';
import type { AgeBand, SuperpowerFocus } from '@/store/useAppStore';

export type ShapeKind = 'circle' | 'square' | 'triangle' | 'star' | 'diamond' | 'heart';

export type PuzzleOption = {
  id: string;
  label: string;
  colorHex: string;
  lipHex: string;
  shape?: ShapeKind;
  count?: number;
  displayText?: string;
};

export type SortMatchPuzzle = {
  id: string;
  skillId: string;
  skillLabel: string;
  domain: MasteryDomain;
  ageBand: AgeBand;
  prompt: string;
  subtitle: string;
  hintText: string;
  spokenPrompt: Record<SupportedLanguage, string>;
  targetColorHex: string;
  targetShape?: ShapeKind;
  targetCount?: number;
  targetDisplayText?: string;
  leftAddend?: number;
  rightAddend?: number;
  options: PuzzleOption[];
  correctOptionId: string;
  worksheetHint: string;
  useAppleVisual?: boolean;
};

type ColorSpec = {
  id: string;
  name: string;
  hex: string;
  lip: string;
  localized: Record<SupportedLanguage, string>;
};

export const COLOR_SPECS: ColorSpec[] = [
  {
    id: 'sunshine',
    name: 'Yellow',
    hex: '#FFD000',
    lip: '#E09F00',
    localized: { en: 'Yellow', hi: 'पीला', kn: 'ಹಳದಿ', ta: 'மஞ்சள்', te: 'పసుపు', es: 'Amarillo' },
  },
  {
    id: 'leaf',
    name: 'Green',
    hex: '#2ECC71',
    lip: '#219653',
    localized: { en: 'Green', hi: 'हरा', kn: 'ಹಸಿರು', ta: 'பச்சை', te: 'ఆకుపచ్చ', es: 'Verde' },
  },
  {
    id: 'coral',
    name: 'Coral',
    hex: '#FF6B4A',
    lip: '#D94A2B',
    localized: { en: 'Orange-Red', hi: 'नारंगी', kn: 'ಕಿತ್ತಳೆ', ta: 'ஆரஞ்சு', te: 'నారింజ', es: 'Naranja' },
  },
  {
    id: 'sky',
    name: 'Blue',
    hex: '#1B76AD',
    lip: '#135782',
    localized: { en: 'Blue', hi: 'नीला', kn: 'ನೀಲಿ', ta: 'நீலம்', te: 'నీలం', es: 'Azul' },
  },
  {
    id: 'magic',
    name: 'Purple',
    hex: '#8B42D1',
    lip: '#6A2DA6',
    localized: { en: 'Purple', hi: 'बैंगनी', kn: 'ನೇರಳೆ', ta: 'ஊதா', te: 'ఊదా', es: 'Morado' },
  },
];

type ShapeSpec = {
  kind: ShapeKind;
  name: string;
  localized: Record<SupportedLanguage, string>;
};

const SHAPE_SPECS: ShapeSpec[] = [
  { kind: 'circle', name: 'Circle', localized: { en: 'Circle', hi: 'गोला', kn: 'ವೃತ್ತ', ta: 'வட்டம்', te: 'వృత్తం', es: 'Círculo' } },
  { kind: 'square', name: 'Square', localized: { en: 'Square', hi: 'वर्ग', kn: 'ಚೌಕ', ta: 'சதுரம்', te: 'చతురస్రం', es: 'Cuadrado' } },
  { kind: 'triangle', name: 'Triangle', localized: { en: 'Triangle', hi: 'तिकोना', kn: 'ತ್ರಿಕೋನ', ta: 'முக்கோணம்', te: 'త్రిభుజం', es: 'Triángulo' } },
  { kind: 'diamond', name: 'Diamond', localized: { en: 'Diamond', hi: 'हीरा', kn: 'ವಜ್ರ', ta: 'வைரம்', te: 'వజ్రం', es: 'Rombo' } },
  { kind: 'star', name: 'Star', localized: { en: 'Star', hi: 'तारा', kn: 'ನಕ್ಷತ್ರ', ta: 'நட்சத்திரம்', te: 'నక్షత్రం', es: 'Estrella' } },
];

type PhonicsSpec = {
  skillId: string;
  digraph: string;
  sampleWord: string;
  prompt: string;
  hint: string;
  spoken: Record<SupportedLanguage, string>;
  choices: string[];
};

const PHONICS_SPECS: PhonicsSpec[] = [
  {
    skillId: 'phonics-digraph-sh',
    digraph: 'SH',
    sampleWord: 'SHip',
    prompt: 'Which sound starts "SHIP"?',
    hint: 'Put a finger gently near your lips and whisper "Shhh — Ship, Shell, Sheep!"',
    spoken: {
      en: 'Which two letters make the shhh sound at the start of Ship and Shell?',
      hi: 'Ship और Shell की शुरुआत में श... की आवाज़ कौन से दो अक्षर बनाते हैं?',
      kn: 'Ship ಮತ್ತು Shell ಪದದ ಮೊದಲ ಶ... ಶಬ್ದ ಯಾವ ಅಕ್ಷರಗಳು?',
      ta: 'Ship மற்றும் Shell தொடக்கத்தில் வரும் ஒலி எது?',
      te: 'Ship మరియు Shell మొదట్లో వచ్చే శబ్దం ఏది?',
      es: '¿Qué letras suenan shhh al inicio de Ship?',
    },
    choices: ['SH', 'CH', 'TH', 'ST'],
  },
  {
    skillId: 'phonics-digraph-ch',
    digraph: 'CH',
    sampleWord: 'CHair',
    prompt: 'Which sound starts "CHAIR"?',
    hint: 'Say it like a happy choo-choo train: "Ch-ch-Chair, Cheese!"',
    spoken: {
      en: 'Which sound starts Chair and Cheese? Like a choo-choo train!',
      hi: 'Chair और Cheese की शुरुआत में च... की आवाज़ कौन से अक्षर देते हैं?',
      kn: 'Chair ಮತ್ತು Cheese ಮೊದಲ ಶಬ್ದ ಯಾವುದು?',
      ta: 'Chair மற்றும் Cheese தொடக்க ஒலி எது?',
      te: 'Chair మరియు Cheese మొదటి శబ్దం ఏది?',
      es: '¿Qué sonido empieza Chair y Cheese?',
    },
    choices: ['CH', 'SH', 'PH', 'BL'],
  },
  {
    skillId: 'phonics-digraph-th',
    digraph: 'TH',
    sampleWord: 'THumb',
    prompt: 'Which sound starts "THUMB"?',
    hint: 'Tap your tongue gently behind your teeth: "Th-Thumb, Three!"',
    spoken: {
      en: 'Which two letters start Thumb and Three?',
      hi: 'Thumb और Three की शुरुआत में थ... की आवाज़ कौन से अक्षर देते हैं?',
      kn: 'Thumb ಮತ್ತು Three ಮೊದಲ ಅಕ್ಷರಗಳು ಯಾವುವು?',
      ta: 'Thumb மற்றும் Three தொடக்க எழுத்துகள் எவை?',
      te: 'Thumb మరియు Three మొదటి అక్షరాలు ఏవి?',
      es: '¿Qué letras empiezan Thumb y Three?',
    },
    choices: ['TH', 'SH', 'CH', 'FR'],
  },
  {
    skillId: 'phonics-digraph-sh-shell',
    digraph: 'SH',
    sampleWord: 'SHell',
    prompt: 'Pick the word with "SH"!',
    hint: 'Listen softly for "shhh" — SHell has SH right at the front!',
    spoken: {
      en: 'Listen for the shhh sound! Which word starts with S H?',
      hi: 'श... की आवाज़ सुनो! कौन सा शब्द SH से शुरू होता है?',
      kn: 'SH ಶಬ್ದ ಕೇಳಿ! ಯಾವ ಪದ SH ನಿಂದ ಶುರುವಾಗುತ್ತದೆ?',
      ta: 'SH ஒலி வரும் வார்த்தையை தேர்ந்தெடு!',
      te: 'SH శబ్దం ఉన్న పదాన్ని ఎంచుకో!',
      es: '¿Qué palabra empieza con S H?',
    },
    choices: ['SHell', 'Ball', 'Cat', 'Dog'],
  },
  {
    skillId: 'phonics-blend-star',
    digraph: 'ST',
    sampleWord: 'STar',
    prompt: 'Which sound starts "STAR"?',
    hint: 'Hiss like a snake then tap: "Sss-t — Star, Step!"',
    spoken: {
      en: 'Which blend starts Star and Step?',
      hi: 'Star और Step कौन से अक्षरों से शुरू होते हैं?',
      kn: 'Star ಮತ್ತು Step ಯಾವ ಅಕ್ಷರಗಳಿಂದ ಶುರುವಾಗುತ್ತವೆ?',
      ta: 'Star மற்றும் Step எந்த எழுத்துகளில் தொடங்குகின்றன?',
      te: 'Star మరియు Step ఏ అక్షరాలతో మొదలవుతాయి?',
      es: '¿Qué sonido empieza Star y Step?',
    },
    choices: ['ST', 'SH', 'TH', 'BR'],
  },
];

export const FEEDBACK_PHRASES: Record<
  SupportedLanguage,
  { correct: string; wrong: string }
> = {
  en: {
    correct: 'Amazing! You got it!',
    wrong: 'Almost! Take another gentle look.',
  },
  hi: {
    correct: 'शाबाश! बिल्कुल सही!',
    wrong: 'लगभग सही! एक बार फिर धीरे से देखो।',
  },
  kn: {
    correct: 'ಅದ್ಭುತ! ಸರಿಯಾಗಿದೆ!',
    wrong: 'ಬಹುತೇಕ ಸರಿ! ಮತ್ತೊಮ್ಮೆ ನಿಧಾನವಾಗಿ ನೋಡಿ.',
  },
  ta: {
    correct: 'அருமை! சரியான பதில்!',
    wrong: 'நெருங்கி விட்டாய்! மீண்டும் மெதுவாகப் பார்.',
  },
  te: {
    correct: 'శభాష్! సరిగ్గా చెప్పావు!',
    wrong: 'దాదాపు సరిగ్గా! మళ్ళీ నెమ్మదిగా చూడు.',
  },
  es: {
    correct: '¡Increíble! ¡Lo lograste!',
    wrong: '¡Casi! Mira otra vez con calma.',
  },
};

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function buildAdditionPuzzle(ageBand: AgeBand, seq: number, fixed?: [number, number]): SortMatchPuzzle {
  const maxAddend = ageBand === '2.5-4' ? 2 : ageBand === '4-6' ? 4 : 6;
  const a = fixed ? fixed[0] : 1 + Math.floor(Math.random() * maxAddend);
  const b = fixed ? fixed[1] : 1 + Math.floor(Math.random() * maxAddend);
  const sum = a + b;

  const nums = new Set<number>([sum]);
  let guard = 0;
  while (nums.size < 4 && guard < 40) {
    guard += 1;
    const candidate = Math.max(1, sum + (Math.floor(Math.random() * 5) - 2));
    nums.add(candidate);
  }
  for (let fallback = 1; nums.size < 4; fallback += 1) {
    nums.add(fallback);
  }

  const options: PuzzleOption[] = shuffle(Array.from(nums)).map((n, idx) => {
    const c = COLOR_SPECS[(idx + seq) % COLOR_SPECS.length];
    return {
      id: `add-${n}`,
      label: String(n),
      colorHex: c.hex,
      lipHex: c.lip,
      displayText: String(n),
    };
  });

  return {
    id: `puzzle-add-${seq}-${a}-${b}`,
    skillId: `math-add-${a}-plus-${b}`,
    skillLabel: `${a} + ${b} = ${sum}`,
    domain: 'addition',
    ageBand,
    prompt: `${a} + ${b} = ?`,
    subtitle: 'Count them all together!',
    hintText: `Start at ${a} and count up ${b} more fingers or apples: ${Array.from({ length: b }, (_, i) => a + i + 1).join(', ')}!`,
    spokenPrompt: {
      en: `What is ${a} plus ${b}? Count them all!`,
      hi: `${a} और ${b} जोड़ने पर कितना होता है?`,
      kn: `${a} ಮತ್ತು ${b} ಸೇರಿಸಿದರೆ ಎಷ್ಟು?`,
      ta: `${a} மற்றும் ${b} கூட்டினால் எவ்வளவு?`,
      te: `${a} మరియు ${b} కలిపితే ఎంత?`,
      es: `¿Cuánto es ${a} más ${b}? ¡Cuéntalos todos!`,
    },
    targetColorHex: '#FF6B4A',
    targetDisplayText: `${a} + ${b} = ?`,
    leftAddend: a,
    rightAddend: b,
    options,
    correctOptionId: `add-${sum}`,
    worksheetHint: `Use blocks or fingers to count ${a} + ${b} = ${sum}.`,
    useAppleVisual: a === 4 && b === 3,
  };
}

function buildColorPuzzle(ageBand: AgeBand, seq: number, fixedColorId?: string): SortMatchPuzzle {
  const target =
    (fixedColorId ? COLOR_SPECS.find((c) => c.id === fixedColorId) : undefined) ??
    pickRandom(COLOR_SPECS);
  const distractors = shuffle(COLOR_SPECS.filter((c) => c.id !== target.id)).slice(0, 3);
  const options: PuzzleOption[] = shuffle([target, ...distractors]).map((spec) => ({
    id: `color-${spec.id}`,
    label: spec.name,
    colorHex: spec.hex,
    lipHex: spec.lip,
    shape: 'circle',
  }));

  return {
    id: `puzzle-color-${seq}-${target.id}`,
    skillId: `color-match-${target.id}`,
    skillLabel: `Match Color: ${target.name}`,
    domain: 'colors',
    ageBand,
    prompt: `Find the ${target.name} circle!`,
    subtitle: 'Find the matching color!',
    hintText: `Look closely at the bright color at the top and match it below.`,
    spokenPrompt: {
      en: `Find the ${target.localized.en} circle!`,
      hi: `${target.localized.hi} गोला ढूंढो!`,
      kn: `${target.localized.kn} ವೃತ್ತವನ್ನು ಹುಡುಕಿ!`,
      ta: `${target.localized.ta} வட்டத்தை கண்டுபிடி!`,
      te: `${target.localized.te} వృత్తాన్ని కనుగొను!`,
      es: `¡Encuentra el círculo ${target.localized.es}!`,
    },
    targetColorHex: target.hex,
    targetShape: 'circle',
    options,
    correctOptionId: `color-${target.id}`,
    worksheetHint: `Color and circle the ${target.name.toLowerCase()} shape together.`,
  };
}

function buildShapePuzzle(ageBand: AgeBand, seq: number, fixedKind?: ShapeKind): SortMatchPuzzle {
  const pool = ageBand === '2.5-4' ? SHAPE_SPECS.slice(0, 3) : SHAPE_SPECS;
  const target =
    (fixedKind ? SHAPE_SPECS.find((s) => s.kind === fixedKind) : undefined) ??
    pickRandom(pool);
  const color = pickRandom(COLOR_SPECS);
  const distractors = shuffle(SHAPE_SPECS.filter((s) => s.kind !== target.kind)).slice(0, 3);

  const options: PuzzleOption[] = shuffle([target, ...distractors]).map((spec, idx) => {
    const c = COLOR_SPECS[(idx + seq) % COLOR_SPECS.length];
    return {
      id: `shape-${spec.kind}`,
      label: spec.name,
      colorHex: c.hex,
      lipHex: c.lip,
      shape: spec.kind,
    };
  });

  return {
    id: `puzzle-shape-${seq}-${target.kind}`,
    skillId: `shape-sort-${target.kind}`,
    skillLabel: `Shape: ${target.name}`,
    domain: 'shapes',
    ageBand,
    prompt: `Tap the ${target.name}!`,
    subtitle: 'Find the matching shape!',
    hintText: `Count the corners! A ${target.name.toLowerCase()} matches the shape in the box.`,
    spokenPrompt: {
      en: `Tap the ${target.localized.en}!`,
      hi: `${target.localized.hi} पर टैप करो!`,
      kn: `${target.localized.kn} ಒತ್ತಿ!`,
      ta: `${target.localized.ta} தொடு!`,
      te: `${target.localized.te} నొక్కు!`,
      es: `¡Toca el ${target.localized.es}!`,
    },
    targetColorHex: color.hex,
    targetShape: target.kind,
    options,
    correctOptionId: `shape-${target.kind}`,
    worksheetHint: `Trace and name a ${target.name.toLowerCase()} on paper.`,
  };
}

function buildCountingPuzzle(ageBand: AgeBand, seq: number, fixedCount?: number): SortMatchPuzzle {
  const maxNum = ageBand === '2.5-4' ? 4 : ageBand === '4-6' ? 7 : 10;
  const targetNum = fixedCount ?? 1 + Math.floor(Math.random() * maxNum);
  const color = pickRandom(COLOR_SPECS);

  const nums = new Set<number>([targetNum]);
  let guard = 0;
  while (nums.size < 4 && guard < 40) {
    guard += 1;
    const candidate = Math.max(
      1,
      Math.min(maxNum + 2, targetNum + (Math.floor(Math.random() * 5) - 2)),
    );
    nums.add(candidate);
  }
  for (let fallback = 1; nums.size < 4; fallback += 1) {
    nums.add(fallback);
  }

  const options: PuzzleOption[] = shuffle(Array.from(nums)).map((n, idx) => {
    const c = COLOR_SPECS[(idx + seq) % COLOR_SPECS.length];
    return {
      id: `count-${n}`,
      label: String(n),
      colorHex: c.hex,
      lipHex: c.lip,
      displayText: String(n),
      count: n,
    };
  });

  return {
    id: `puzzle-count-${seq}-${targetNum}`,
    skillId: `count-dots-${targetNum}`,
    skillLabel: `Count to ${targetNum}`,
    domain: 'counting',
    ageBand,
    prompt: 'Count them all!',
    subtitle: 'Tap each dot slowly with your finger.',
    hintText: 'Point your finger at each dot and count slowly: 1, 2, 3...',
    spokenPrompt: {
      en: `Count the dots! Which number matches?`,
      hi: `बिंदुओं को गिनो और सही संख्या चुनो!`,
      kn: `ಚುಕ್ಕೆಗಳನ್ನು ಎಣಿಸಿ, ಸರಿಯಾದ ಸಂಖ್ಯೆಯನ್ನು ಆರಿಸಿ!`,
      ta: `புள்ளிகளை எண்ணி சரியான எண்ணைத் தேர்ந்தெடு!`,
      te: `చుక్కలను లెక్కించి సరైన సంఖ్యను ఎంచుకో!`,
      es: `¡Cuenta los puntos y elige el número!`,
    },
    targetColorHex: color.hex,
    targetCount: targetNum,
    options,
    correctOptionId: `count-${targetNum}`,
    worksheetHint: `Draw ${targetNum} dots and write the number ${targetNum}.`,
  };
}

function buildPhonicsPuzzle(ageBand: AgeBand, seq: number, fixedSkillId?: string): SortMatchPuzzle {
  const spec =
    (fixedSkillId ? PHONICS_SPECS.find((p) => p.skillId === fixedSkillId) : undefined) ??
    PHONICS_SPECS[seq % PHONICS_SPECS.length];
  const answer = spec.choices[0];
  const options: PuzzleOption[] = shuffle(spec.choices).map((choice, idx) => {
    const c = COLOR_SPECS[(idx + seq) % COLOR_SPECS.length];
    return {
      id: `ph-${choice}`,
      label: choice,
      colorHex: c.hex,
      lipHex: c.lip,
      displayText: choice,
    };
  });

  return {
    id: `puzzle-phonics-${seq}-${spec.skillId}`,
    skillId: spec.skillId,
    skillLabel: `"${spec.digraph}" Sound (${spec.sampleWord})`,
    domain: 'phonics',
    ageBand,
    prompt: spec.prompt,
    subtitle: 'Listen closely to the beginning sound!',
    hintText: spec.hint,
    spokenPrompt: spec.spoken,
    targetColorHex: '#8B42D1',
    targetDisplayText: spec.sampleWord.replace(spec.digraph, '__'),
    options,
    correctOptionId: `ph-${answer}`,
    worksheetHint: `Say "${spec.sampleWord}" out loud and trace "${spec.digraph}" three times.`,
  };
}

/**
 * Generates an active-recall puzzle. When targetSkillId is supplied (from SM-2 boost/review),
 * reconstructs that exact missed skill instead of forcing a generic domain or [4, 3].
 */
export function generateSortMatchPuzzle(
  ageBand: AgeBand,
  seq: number = 0,
  preferredDomain?: MasteryDomain,
  options?: { targetSkillId?: string; focus?: SuperpowerFocus },
): SortMatchPuzzle {
  const skillId = options?.targetSkillId;
  if (skillId) {
    const addMatch = /^math-add-(\d+)-plus-(\d+)$/.exec(skillId);
    if (addMatch) {
      return buildAdditionPuzzle(ageBand, seq, [Number(addMatch[1]), Number(addMatch[2])]);
    }
    const colorMatch = /^color-match-([a-z]+)$/.exec(skillId);
    if (colorMatch) {
      return buildColorPuzzle(ageBand, seq, colorMatch[1]);
    }
    const shapeMatch = /^shape-sort-([a-z]+)$/.exec(skillId);
    if (shapeMatch) {
      return buildShapePuzzle(ageBand, seq, shapeMatch[1] as ShapeKind);
    }
    const countMatch = /^count-dots-(\d+)$/.exec(skillId);
    if (countMatch) {
      return buildCountingPuzzle(ageBand, seq, Number(countMatch[1]));
    }
    if (skillId.startsWith('phonics-')) {
      return buildPhonicsPuzzle(ageBand, seq, skillId);
    }
  }

  // Signature apple addition only when starting fresh math mode (never overriding due SM-2 review).
  if (seq === 0 && preferredDomain === 'addition' && !skillId) {
    return buildAdditionPuzzle(ageBand, seq, [4, 3]);
  }
  if (preferredDomain === 'colors') return buildColorPuzzle(ageBand, seq);
  if (preferredDomain === 'shapes') return buildShapePuzzle(ageBand, seq);
  if (preferredDomain === 'counting') return buildCountingPuzzle(ageBand, seq);
  if (preferredDomain === 'addition') return buildAdditionPuzzle(ageBand, seq);
  if (preferredDomain === 'phonics') return buildPhonicsPuzzle(ageBand, seq);

  // Weight rotation gently by onboarding SuperpowerFocus.
  const focus = options?.focus;
  const rotation: MasteryDomain[] =
    focus === 'reading'
      ? ['phonics', 'shapes', 'phonics', 'counting', 'colors']
      : focus === 'logic'
        ? ['shapes', 'colors', 'counting', 'addition', 'shapes']
        : ageBand === '2.5-4'
          ? ['counting', 'colors', 'shapes', 'addition']
          : ['addition', 'counting', 'phonics', 'shapes', 'colors'];

  const domain = rotation[seq % rotation.length];
  return generateSortMatchPuzzle(ageBand, seq, domain, options);
}

export type TracingPoint = { x: number; y: number };

export type TracingGlyph = {
  id: string;
  skillId: string;
  label: string;
  title: string;
  phonicsHint: string;
  category: 'letter' | 'number' | 'shape';
  spokenPrompt: Record<SupportedLanguage, string>;
  strokes: TracingPoint[][];
};

export const TRACING_GLYPHS: TracingGlyph[] = [
  {
    id: 'letter-b',
    skillId: 'trace-letter-B',
    label: 'B',
    title: 'Trace Letter B',
    phonicsHint: '"Buh"... B for Bear!',
    category: 'letter',
    spokenPrompt: {
      en: 'Buh! B for Bear! Trace letter B from top to bottom.',
      hi: 'B से Bear! ऊपर से नीचे अक्षर B लिखो।',
      kn: 'B ಅಕ್ಷರವನ್ನು ಮೇಲಿನಿಂದ ಕೆಳಗೆ ಬರೆಯಿರಿ!',
      ta: 'B எழுத்தை மேலிருந்து கீழே எழுது!',
      te: 'B అక్షరాన్ని పై నుండి క్రిందికి రాయి!',
      es: '¡Traza la letra B de arriba abajo!',
    },
    strokes: [
      [
        { x: 0.32, y: 0.16 },
        { x: 0.32, y: 0.84 },
      ],
      [
        { x: 0.32, y: 0.16 },
        { x: 0.54, y: 0.16 },
        { x: 0.65, y: 0.24 },
        { x: 0.66, y: 0.35 },
        { x: 0.56, y: 0.46 },
        { x: 0.32, y: 0.48 },
      ],
      [
        { x: 0.32, y: 0.48 },
        { x: 0.58, y: 0.5 },
        { x: 0.7, y: 0.6 },
        { x: 0.7, y: 0.73 },
        { x: 0.58, y: 0.83 },
        { x: 0.32, y: 0.84 },
      ],
    ],
  },
  {
    id: 'letter-a',
    skillId: 'trace-letter-A',
    label: 'A',
    title: 'Trace Letter A',
    phonicsHint: '"Ah"... A for Apple!',
    category: 'letter',
    spokenPrompt: {
      en: 'Ah! A for Apple! Trace the letter A.',
      hi: 'A से Apple! अपनी उंगली से अक्षर A लिखो।',
      kn: 'ನಿಮ್ಮ ಬೆರಳಿನಿಂದ A ಅಕ್ಷರವನ್ನು ಬರೆಯಿರಿ!',
      ta: 'உன் விரலால் A எழுத்தை எழுது!',
      te: 'నీ వేలితో A అక్షరాన్ని రాయి!',
      es: '¡Traza la letra A con tu dedo!',
    },
    strokes: [
      [
        { x: 0.25, y: 0.82 },
        { x: 0.5, y: 0.18 },
        { x: 0.75, y: 0.82 },
      ],
      [
        { x: 0.34, y: 0.56 },
        { x: 0.66, y: 0.56 },
      ],
    ],
  },
  {
    id: 'number-1',
    skillId: 'trace-number-1',
    label: '1',
    title: 'Trace Number 1',
    phonicsHint: 'Start high and slide straight down!',
    category: 'number',
    spokenPrompt: {
      en: 'Trace the number 1 from top to bottom!',
      hi: 'ऊपर से नीचे संख्या 1 लिखो!',
      kn: 'ಮೇಲಿನಿಂದ ಕೆಳಗೆ 1 ಸಂಖ್ಯೆಯನ್ನು ಬರೆಯಿರಿ!',
      ta: 'மேலிருந்து கீழே எண் 1 எழுது!',
      te: 'పై నుండి క్రిందికి 1 సంఖ్యను రాయి!',
      es: '¡Traza el número 1!',
    },
    strokes: [
      [
        { x: 0.38, y: 0.28 },
        { x: 0.52, y: 0.18 },
        { x: 0.52, y: 0.8 },
      ],
      [
        { x: 0.36, y: 0.8 },
        { x: 0.68, y: 0.8 },
      ],
    ],
  },
  {
    id: 'shape-circle',
    skillId: 'trace-shape-circle',
    label: 'O',
    title: 'Trace Circle',
    phonicsHint: 'Round and round like a sunny moon!',
    category: 'shape',
    spokenPrompt: {
      en: 'Trace a round circle!',
      hi: 'एक गोल वृत्त बनाओ!',
      kn: 'ಒಂದು ದುಂಡಗಿನ ವೃತ್ತವನ್ನು ಬರೆಯಿರಿ!',
      ta: 'ஒரு வட்டத்தை வரை!',
      te: 'గుండ్రని వృత్తాన్ని గీయు!',
      es: '¡Traza un círculo redondo!',
    },
    strokes: [
      Array.from({ length: 25 }, (_, i) => {
        const angle = (i / 24) * Math.PI * 2 - Math.PI / 2;
        return {
          x: 0.5 + Math.cos(angle) * 0.28,
          y: 0.5 + Math.sin(angle) * 0.28,
        };
      }),
    ],
  },
];

export function getAgeTraceTolerancePx(ageBand: AgeBand): number {
  if (ageBand === '2.5-4') return 54;
  if (ageBand === '6-9') return 32;
  return 42;
}

/**
 * Age-banded trace accuracy check with anti-scribble precision guard:
 * Measures both guide coverage (did the child trace the shape?) AND
 * stroke precision (did at least 45% of their ink stay near the guide path?).
 */
export function scoreTraceCoverage(
  glyph: TracingGlyph,
  userPoints: TracingPoint[],
  canvasWidth: number,
  canvasHeight: number,
  tolerancePx: number = 42,
): number {
  if (userPoints.length < 4 || canvasWidth <= 0 || canvasHeight <= 0) return 0;

  const samples: TracingPoint[] = [];
  for (const stroke of glyph.strokes) {
    for (let i = 0; i < stroke.length - 1; i += 1) {
      const p0 = stroke[i];
      const p1 = stroke[i + 1];
      const steps = 6;
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        samples.push({
          x: (p0.x + (p1.x - p0.x) * t) * canvasWidth,
          y: (p0.y + (p1.y - p0.y) * t) * canvasHeight,
        });
      }
    }
  }
  if (samples.length === 0) return 0;

  const tolSq = tolerancePx * tolerancePx;
  let hitCount = 0;
  for (const target of samples) {
    if (
      userPoints.some((pt) => {
        const dx = pt.x - target.x;
        const dy = pt.y - target.y;
        return dx * dx + dy * dy <= tolSq;
      })
    ) {
      hitCount += 1;
    }
  }
  const coverage = hitCount / samples.length;

  // Anti-scribble precision check: reject random whole-canvas scribbling.
  const looseTol = tolerancePx * 1.05;
  const looseTolSq = looseTol * looseTol;
  let onPathPoints = 0;
  for (const pt of userPoints) {
    if (
      samples.some((target) => {
        const dx = pt.x - target.x;
        const dy = pt.y - target.y;
        return dx * dx + dy * dy <= looseTolSq;
      })
    ) {
      onPathPoints += 1;
    }
  }
  const precision = onPathPoints / userPoints.length;
  if (precision < 0.6) {
    return Number((coverage * precision * 0.5).toFixed(2));
  }
  return Number(coverage.toFixed(2));
}

export type StorybookPage = {
  id: string;
  words: string[];
  highlightWord: string;
  spokenLine: string;
  sceneIcon: AppIconName;
  sceneTint: string;
  sceneAccent: string;
  sceneCaption: string;
  bilingualSummary: Record<SupportedLanguage, string>;
};

export const STORYBOOK_PAGES: StorybookPage[] = [
  {
    id: 'p1',
    words: ['Jiggy', 'found', 'a', 'BIG', 'red', 'BALL!'],
    highlightWord: 'BALL',
    spokenLine: 'Jiggy found a BIG red ball!',
    sceneIcon: 'sparkle',
    sceneTint: '#FFE4DE',
    sceneAccent: '#D94A2B',
    sceneCaption: 'Scene 1 · Red Ball',
    bilingualSummary: {
      en: 'Jiggy found a big red ball!',
      hi: 'जिगी को एक बड़ी लाल गेंद मिली!',
      kn: 'ಜಿಗ್ಗಿಗೆ ದೊಡ್ಡ ಕೆಂಪು ಚೆಂಡು ಸಿಕ್ಕಿತು!',
      ta: 'ஜிக்கிக்கு ஒரு பெரிய சிவப்பு பந்து கிடைத்தது!',
      te: 'జిగ్గీకి పెద్ద ఎరుపు బంతి దొరికింది!',
      es: '¡Jiggy encontró una gran pelota roja!',
    },
  },
  {
    id: 'p2',
    words: ['He', 'saw', 'a', 'SHINY', 'green', 'LEAF.'],
    highlightWord: 'SHINY',
    spokenLine: 'He saw a shiny green leaf!',
    sceneIcon: 'calm',
    sceneTint: '#DCFCE7',
    sceneAccent: '#166534',
    sceneCaption: 'Scene 2 · Green Leaf',
    bilingualSummary: {
      en: 'He saw a shiny green leaf!',
      hi: 'उसने एक चमकदार हरा पत्ता देखा!',
      kn: 'ಅವನು ಹೊಳೆಯುವ ಹಸಿರು ಎಲೆಯನ್ನು ನೋಡಿದನು!',
      ta: 'அவன் பளபளப்பான பச்சை இலையைப் பார்த்தான்!',
      te: 'అతను మెరిసే ఆకుపచ్చ ఆకును చూశాడు!',
      es: '¡Vio una hoja verde brillante!',
    },
  },
  {
    id: 'p3',
    words: ['Two', 'happy', 'birds', 'sang', 'CHEEP', 'CHEEP!'],
    highlightWord: 'CHEEP',
    spokenLine: 'Two happy birds sang cheep cheep!',
    sceneIcon: 'music',
    sceneTint: '#E0F2FE',
    sceneAccent: '#0C4A6E',
    sceneCaption: 'Scene 3 · Singing Birds',
    bilingualSummary: {
      en: 'Two happy birds sang cheep cheep!',
      hi: 'दो खुश चिड़ियों ने चीं-चीं गाया!',
      kn: 'ಎರಡು ಸಂತೋಷದ ಹಕ್ಕಿಗಳು ಚಿಲಿಪಿಲಿ ಹಾಡಿದವು!',
      ta: 'இரண்டு மகிழ்ச்சியான பறவைகள் கீச்சிட்டன!',
      te: 'రెండు సంతోషమైన పక్షులు కిచకిచ పాడాయి!',
      es: '¡Dos pajaritos felices cantaron pío pío!',
    },
  },
  {
    id: 'p4',
    words: ['Time', 'to', 'share', 'a', 'warm', 'SMILE!'],
    highlightWord: 'SMILE',
    spokenLine: 'Time to share a warm smile!',
    sceneIcon: 'heart',
    sceneTint: '#F3E8FF',
    sceneAccent: '#4C1D95',
    sceneCaption: 'Scene 4 · Warm Smile',
    bilingualSummary: {
      en: 'Time to share a warm smile!',
      hi: 'अब एक प्यारी मुस्कान बांटने का समय है!',
      kn: 'ಒಂದು ಪ್ರೀತಿಯ ನಗುವನ್ನು ಹಂಚಿಕೊಳ್ಳುವ ಸಮಯ!',
      ta: 'ஒரு அன்பான புன்னகையைப் பகிரும் நேரம்!',
      te: 'ఒక చల్లని చిరునవ్వును పంచుకునే సమయం!',
      es: '¡Hora de compartir una linda sonrisa!',
    },
  },
];

export type CoPlayRound = {
  id: string;
  target: 'bear' | 'frog' | 'duck';
  clue: string;
  hint: string;
};

export const COPLAY_ROUNDS: CoPlayRound[] = [
  {
    id: 'r1',
    target: 'bear',
    clue: 'Find the animal that starts with the "Buh" sound and loves honey!',
    hint: 'It is fuzzy, brown, and gives big cozy hugs.',
  },
  {
    id: 'r2',
    target: 'frog',
    clue: 'Find the green jumper that loves splashing in lily pads!',
    hint: 'It says "Ribbit!" by the pond.',
  },
  {
    id: 'r3',
    target: 'duck',
    clue: 'Find the yellow swimmer who starts with the "Duh" sound!',
    hint: 'It waddles and says "Quack, quack!"',
  },
  {
    id: 'r4',
    target: 'bear',
    clue: 'Which friend takes a long sleepy nap in a warm cave?',
    hint: 'Listen for the beginning sound: B-B-Bear!',
  },
  {
    id: 'r5',
    target: 'frog',
    clue: 'Tap the friend whose name rhymes with "Log"!',
    hint: 'Say it together: Log... Frog!',
  },
  {
    id: 'r6',
    target: 'duck',
    clue: 'Tap the friend whose name rhymes with "Truck"!',
    hint: 'Say it together: Truck... Duck!',
  },
];

export function getShuffledCoPlayRounds(): CoPlayRound[] {
  return shuffle(COPLAY_ROUNDS).slice(0, 5);
}

export type BilingualFlashcard = {
  id: string;
  english: string;
  icon: AppIconName;
  tint: string;
  accent: string;
  useApplePhoto?: boolean;
  words: Record<SupportedLanguage, { word: string; phonetic: string }>;
};

export const BILINGUAL_DECK: BilingualFlashcard[] = [
  {
    id: 'apple',
    english: 'Apple',
    icon: 'berry',
    tint: '#FFE4DE',
    accent: '#9A3412',
    useApplePhoto: true,
    words: {
      en: { word: 'Apple', phonetic: 'AP-ul' },
      hi: { word: 'सेब', phonetic: 'Seb' },
      kn: { word: 'ಸೇಬು', phonetic: 'Sebu' },
      ta: { word: 'ஆப்பிள்', phonetic: 'Aappil' },
      te: { word: 'ఆపిల్', phonetic: 'Aapil' },
      es: { word: 'Manzana', phonetic: 'mahn-SAH-nah' },
    },
  },
  {
    id: 'sun',
    english: 'Sun',
    icon: 'sun',
    tint: '#FFF3BF',
    accent: '#854D0E',
    words: {
      en: { word: 'Sun', phonetic: 'SUN' },
      hi: { word: 'सूरज', phonetic: 'Sooraj' },
      kn: { word: 'ಸೂರ್ಯ', phonetic: 'Surya' },
      ta: { word: 'சூரியன்', phonetic: 'Sooriyan' },
      te: { word: 'సూర్యుడు', phonetic: 'Suryudu' },
      es: { word: 'Sol', phonetic: 'sohl' },
    },
  },
  {
    id: 'star',
    english: 'Star',
    icon: 'star',
    tint: '#F3E8FF',
    accent: '#4C1D95',
    words: {
      en: { word: 'Star', phonetic: 'STAHR' },
      hi: { word: 'तारा', phonetic: 'Taara' },
      kn: { word: 'ನಕ್ಷತ್ರ', phonetic: 'Nakshatra' },
      ta: { word: 'நட்சத்திரம்', phonetic: 'Natchathiram' },
      te: { word: 'నక్షత్రం', phonetic: 'Nakshatram' },
      es: { word: 'Estrella', phonetic: 'es-TREH-yah' },
    },
  },
  {
    id: 'water',
    english: 'Water',
    icon: 'water',
    tint: '#E0F2FE',
    accent: '#0C4A6E',
    words: {
      en: { word: 'Water', phonetic: 'WAH-ter' },
      hi: { word: 'पानी', phonetic: 'Paani' },
      kn: { word: 'ನೀರು', phonetic: 'Neeru' },
      ta: { word: 'தண்ணீர்', phonetic: 'Thanneer' },
      te: { word: 'నీరు', phonetic: 'Neeru' },
      es: { word: 'Agua', phonetic: 'AH-gwah' },
    },
  },
  {
    id: 'book',
    english: 'Book',
    icon: 'book',
    tint: '#DCFCE7',
    accent: '#14532D',
    words: {
      en: { word: 'Book', phonetic: 'BOOK' },
      hi: { word: 'किताब', phonetic: 'Kitaab' },
      kn: { word: 'ಪುಸ್ತಕ', phonetic: 'Pustaka' },
      ta: { word: 'புத்தகம்', phonetic: 'Puththagam' },
      te: { word: 'పుస్తకం', phonetic: 'Pustakam' },
      es: { word: 'Libro', phonetic: 'LEE-broh' },
    },
  },
];
