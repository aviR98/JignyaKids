import type { AppIconName } from '@/components/app-icon';
import type { MasteryDomain } from '@/engine/srsEngine';
import type { SupportedLanguage } from '@/services/audio';
import type { AgeBand, SuperpowerFocus } from '@/store/useAppStore';
import { palette } from '../theme/tokens.ts';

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

export type MathVisualKind = 'apples' | 'stars' | 'dots' | 'rocks';

export type WordPhonicsData = {
  imageKey: 'apple3d' | 'animalBear' | 'animalFrog' | 'animalDuck';
  en: {
    word: string;
    slots: string[];
    missingIndex: number;
    answer: string;
    choices: string[];
    hint: string;
    spoken: string;
  };
  kn: {
    word: string;
    slots: string[];
    missingIndex: number;
    answer: string;
    choices: string[];
    hint: string;
    spoken: string;
  };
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
  equationMode?: 'sum' | 'missing-addend';
  leftAddend?: number;
  rightAddend?: number;
  totalSum?: number;
  visualKind?: MathVisualKind;
  wordPhonics?: WordPhonicsData;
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
    hex: palette.primary,
    lip: palette.primaryLip,
    localized: { en: 'Yellow', hi: 'पीला', kn: 'ಹಳದಿ', ta: 'மஞ்சள்', te: 'పసుపు', es: 'Amarillo' },
  },
  {
    id: 'leaf',
    name: 'Green',
    hex: palette.success,
    lip: palette.successLip,
    localized: { en: 'Green', hi: 'हरा', kn: 'ಹಸಿರು', ta: 'பச்சை', te: 'ఆకుపచ్చ', es: 'Verde' },
  },
  {
    id: 'coral',
    name: 'Coral',
    hex: palette.play,
    lip: palette.playLip,
    localized: { en: 'Orange-Red', hi: 'नारंगी', kn: 'ಕಿತ್ತಳೆ', ta: 'ஆரஞ்சு', te: 'నారింజ', es: 'Naranja' },
  },
  {
    id: 'sky',
    name: 'Blue',
    hex: palette.sky,
    lip: palette.skyLip,
    localized: { en: 'Blue', hi: 'नीला', kn: 'ನೀಲಿ', ta: 'நீலம்', te: 'నీలం', es: 'Azul' },
  },
  {
    id: 'magic',
    name: 'Purple',
    hex: palette.magic,
    lip: palette.magicLip,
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

export const VISUAL_KINDS: readonly MathVisualKind[] = ['apples', 'stars', 'dots', 'rocks'];

function buildAdditionPuzzle(
  ageBand: AgeBand,
  seq: number,
  fixed?: [number, number],
  forceMissingAddend?: boolean,
): SortMatchPuzzle {
  const maxAddend = ageBand === '2.5-4' ? 2 : ageBand === '4-6' ? 4 : 6;
  const a = fixed ? fixed[0] : 1 + Math.floor(Math.random() * maxAddend);
  const b = fixed ? fixed[1] : 1 + Math.floor(Math.random() * maxAddend);
  const sum = a + b;
  const isMissingAddend = forceMissingAddend ?? seq % 2 === 1;
  const correctValue = isMissingAddend ? b : sum;
  const visualKind = VISUAL_KINDS[seq % VISUAL_KINDS.length];

  const nums = new Set<number>([correctValue]);
  let guard = 0;
  while (nums.size < 4 && guard < 40) {
    guard += 1;
    const candidate = Math.max(1, correctValue + (Math.floor(Math.random() * 5) - 2));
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

  const prompt = isMissingAddend ? `${a} + ? = ${sum}` : `${a} + ${b} = ?`;
  const countUpText = Array.from({ length: b }, (_, i) => a + i + 1).join(', ');

  return {
    id: `puzzle-${isMissingAddend ? 'miss' : 'add'}-${seq}-${a}-${b}`,
    skillId: isMissingAddend ? `math-miss-${a}-to-${sum}` : `math-add-${a}-plus-${b}`,
    skillLabel: `${a} + ${b} = ${sum}`,
    domain: 'addition',
    ageBand,
    prompt,
    subtitle: isMissingAddend
      ? `We have ${a}. How many more to make ${sum}?`
      : 'Count them all together!',
    hintText: isMissingAddend
      ? `Start at ${a} and count up to ${sum}: ${countUpText}! That is ${b} more!`
      : `Start at ${a} and count up ${b} more: ${countUpText}!`,
    spokenPrompt: isMissingAddend
      ? {
          en: `We have ${a} ${visualKind}. How many more do we need to make ${sum}?`,
          hi: `हमारे पास ${a} हैं। ${sum} बनाने के लिए कितने और चाहिए?`,
          kn: `ನಮ್ಮ ಬಳಿ ${a} ಇವೆ. ${sum} ಮಾಡಲು ಇನ್ನೂ ಎಷ್ಟು ಬೇಕು?`,
          ta: `நம்மிடம் ${a} உள்ளன. ${sum} ஆக இன்னும் எத்தனை வேண்டும்?`,
          te: `మన దగ్గర ${a} ఉన్నాయి. ${sum} కావడానికి ఇంకా ఎన్ని కావాలి?`,
          es: `Tenemos ${a}. ¿Cuántos más necesitamos para llegar a ${sum}?`,
        }
      : {
          en: `What is ${a} plus ${b}? Count them all!`,
          hi: `${a} और ${b} जोड़ने पर कितना होता है?`,
          kn: `${a} ಮತ್ತು ${b} ಸೇರಿಸಿದರೆ ಎಷ್ಟು?`,
          ta: `${a} மற்றும் ${b} கூட்டினால் எவ்வளவு?`,
          te: `${a} మరియు ${b} కలిపితే ఎంత?`,
          es: `¿Cuánto es ${a} más ${b}? ¡Cuéntalos todos!`,
        },
    targetColorHex: palette.play,
    targetDisplayText: prompt,
    equationMode: isMissingAddend ? 'missing-addend' : 'sum',
    leftAddend: a,
    rightAddend: b,
    totalSum: sum,
    visualKind,
    options,
    correctOptionId: `add-${correctValue}`,
    worksheetHint: `Use blocks or fingers to solve ${prompt} (${a} + ${b} = ${sum}).`,
    useAppleVisual: visualKind === 'apples',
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
    visualKind: VISUAL_KINDS[(seq + 1) % VISUAL_KINDS.length],
    options,
    correctOptionId: `count-${targetNum}`,
    worksheetHint: `Draw ${targetNum} dots and write the number ${targetNum}.`,
  };
}

export const WORD_PHONICS_SPECS: readonly ({ skillId: string; label: string } & WordPhonicsData)[] = [
  {
    skillId: 'phonics-word-apple',
    label: 'Apple / ಸೇಬು',
    imageKey: 'apple3d',
    en: {
      word: 'APPLE',
      slots: ['A', 'P', 'P', '?', 'E'],
      missingIndex: 3,
      answer: 'L',
      choices: ['B', 'L', 'M', 'T'],
      hint: 'Sound it slowly: A-P-P-L-E! The missing letter sounds like "Lll"!',
      spoken: 'Apple! Which letter completes A, P, P, blank, E?',
    },
    kn: {
      word: 'ಸೇಬು',
      slots: ['ಸೇ', '?'],
      missingIndex: 1,
      answer: 'ಬು',
      choices: ['ಕ', 'ಬು', 'ಮ', 'ರ'],
      hint: 'ಸೇಬು (Sebu)! ಸೇ ನಂತರ ಬರುವ ಅಕ್ಷರ "ಬು"!',
      spoken: 'ಸೇಬು! ಸೇ ನಂತರ ಯಾವ ಅಕ್ಷರ ಬರುತ್ತದೆ?',
    },
  },
  {
    skillId: 'phonics-word-bear',
    label: 'Bear / ಕರಡಿ',
    imageKey: 'animalBear',
    en: {
      word: 'BEAR',
      slots: ['B', 'E', '?', 'R'],
      missingIndex: 2,
      answer: 'A',
      choices: ['A', 'O', 'U', 'I'],
      hint: 'A fuzzy honey bear: B-E-A-R!',
      spoken: 'Bear! Which vowel completes B, E, blank, R?',
    },
    kn: {
      word: 'ಕರಡಿ',
      slots: ['ಕ', '?', 'ಡಿ'],
      missingIndex: 1,
      answer: 'ರ',
      choices: ['ರ', 'ನ', 'ಪ', 'ಮ'],
      hint: 'ಕರಡಿ (Karadi)! ಮಧ್ಯದ ಅಕ್ಷರ "ರ"!',
      spoken: 'ಕರಡಿ! ಮಧ್ಯದಲ್ಲಿ ಯಾವ ಅಕ್ಷರ ಬರುತ್ತದೆ?',
    },
  },
  {
    skillId: 'phonics-word-frog',
    label: 'Frog / ಕಪ್ಪೆ',
    imageKey: 'animalFrog',
    en: {
      word: 'FROG',
      slots: ['F', '?', 'O', 'G'],
      missingIndex: 1,
      answer: 'R',
      choices: ['R', 'L', 'B', 'T'],
      hint: 'Ribbit! F-R-O-G starts with "Fr"!',
      spoken: 'Frog! Which letter sits right after F?',
    },
    kn: {
      word: 'ಕಪ್ಪೆ',
      slots: ['ಕ', '?'],
      missingIndex: 1,
      answer: 'ಪ್ಪೆ',
      choices: ['ಪ್ಪೆ', 'ಟ್ಟೆ', 'ಳ್ಳ', 'ನ್ನ'],
      hint: 'ಕಪ್ಪೆ (Kappe)! ಕ ನಂತರ ಬರುವ ಅಕ್ಷರ "ಪ್ಪೆ"!',
      spoken: 'ಕಪ್ಪೆ! ಕ ನಂತರ ಯಾವ ಅಕ್ಷರ ಬರುತ್ತದೆ?',
    },
  },
  {
    skillId: 'phonics-word-duck',
    label: 'Duck / ಬಾತು',
    imageKey: 'animalDuck',
    en: {
      word: 'DUCK',
      slots: ['D', 'U', '?', 'K'],
      missingIndex: 2,
      answer: 'C',
      choices: ['C', 'B', 'M', 'P'],
      hint: 'Quack quack! D-U-C-K uses C before K!',
      spoken: 'Duck! Which letter goes before K in D, U, blank, K?',
    },
    kn: {
      word: 'ಬಾತು',
      slots: ['ಬಾ', '?'],
      missingIndex: 1,
      answer: 'ತು',
      choices: ['ತು', 'ಗು', 'ನು', 'ರು'],
      hint: 'ಬಾತು (Baatu)! ಬಾ ನಂತರ ಬರುವ ಅಕ್ಷರ "ತು"!',
      spoken: 'ಬಾತು! ಬಾ ನಂತರ ಯಾವ ಅಕ್ಷರ ಬರುತ್ತದೆ?',
    },
  },
];

function buildWordSlotPuzzle(ageBand: AgeBand, seq: number, fixedSkillId?: string): SortMatchPuzzle {
  const spec =
    (fixedSkillId ? WORD_PHONICS_SPECS.find((p) => p.skillId === fixedSkillId) : undefined) ??
    WORD_PHONICS_SPECS[seq % WORD_PHONICS_SPECS.length];
  const options: PuzzleOption[] = spec.en.choices.map((choice, idx) => {
    const c = COLOR_SPECS[(idx + seq) % COLOR_SPECS.length];
    return {
      id: `wp-${choice}`,
      label: choice,
      colorHex: c.hex,
      lipHex: c.lip,
      displayText: choice,
    };
  });

  return {
    id: `puzzle-word-${seq}-${spec.skillId}`,
    skillId: spec.skillId,
    skillLabel: spec.label,
    domain: 'phonics',
    ageBand,
    prompt: spec.en.word,
    subtitle: 'Tap the missing sound tile below!',
    hintText: spec.en.hint,
    spokenPrompt: {
      en: spec.en.spoken,
      hi: spec.en.spoken,
      kn: spec.kn.spoken,
      ta: spec.en.spoken,
      te: spec.en.spoken,
      es: spec.en.spoken,
    },
    targetColorHex: palette.magic,
    wordPhonics: {
      imageKey: spec.imageKey,
      en: spec.en,
      kn: spec.kn,
    },
    options,
    correctOptionId: `wp-${spec.en.answer}`,
    worksheetHint: `Say "${spec.en.word}" and "${spec.kn.word}" aloud together.`,
  };
}

function buildPhonicsPuzzle(ageBand: AgeBand, seq: number, fixedSkillId?: string): SortMatchPuzzle {
  if (fixedSkillId?.startsWith('phonics-word-')) {
    return buildWordSlotPuzzle(ageBand, seq, fixedSkillId);
  }
  if (!fixedSkillId && seq % 2 === 0) {
    return buildWordSlotPuzzle(ageBand, seq);
  }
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
    targetColorHex: palette.magic,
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
      return buildAdditionPuzzle(ageBand, seq, [Number(addMatch[1]), Number(addMatch[2])], false);
    }
    const missMatch = /^math-miss-(\d+)-to-(\d+)$/.exec(skillId);
    if (missMatch) {
      const a = Number(missMatch[1]);
      const sum = Number(missMatch[2]);
      return buildAdditionPuzzle(ageBand, seq, [a, Math.max(1, sum - a)], true);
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

  // Signature starter puzzle when starting fresh math mode (never overriding due SM-2 review).
  if (seq === 0 && preferredDomain === 'addition' && !skillId) {
    return buildAdditionPuzzle(ageBand, seq, [4, 5], true);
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
    sceneTint: palette.playSoft,
    sceneAccent: palette.playLip,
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
    sceneTint: palette.successSoft,
    sceneAccent: palette.successTextOnLight,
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
    sceneTint: palette.skySoft,
    sceneAccent: palette.skySoftText,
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
    sceneTint: palette.magicSoft,
    sceneAccent: palette.magicSoftText,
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

export type LeveledStoryImageKey =
  | 'jiggyStorybookJungle'
  | 'jiggyTreehouse'
  | 'stickerOllie'
  | 'stickerBarnaby'
  | 'stickerHoppy'
  | 'stickerMochi'
  | 'stickerCoco'
  | 'stickerPip'
  | 'rainbowEgg'
  | 'apple3d'
  | 'jiggyVictory';

export type LeveledStoryPage = {
  id: string;
  imageKey: LeveledStoryImageKey;
  words: string[];
  highlightWord: string;
  spokenLine: string;
  knText: string;
  hotspotLabel: string;
  hotspotLine: string;
  sceneCaption: string;
};

export type LeveledStoryQuizOption = {
  id: string;
  label: string;
  knLabel: string;
  imageKey: LeveledStoryImageKey;
};

export type LeveledStory = {
  id: string;
  skillId: string;
  title: string;
  knTitle: string;
  levelLabel: string;
  buddyId: 'jiggy' | 'barnaby' | 'mochi' | 'pip' | 'ollie' | 'hoppy';
  pages: LeveledStoryPage[];
  quiz: {
    question: string;
    knQuestion: string;
    correctOptionId: string;
    options: LeveledStoryQuizOption[];
  };
};

export const LEVELED_STORIES: readonly LeveledStory[] = [
  {
    id: 'golden-star',
    skillId: 'phonics-story-golden-star',
    title: 'Golden Star',
    knTitle: 'ಬಂಗಾರದ ನಕ್ಷತ್ರ',
    levelLabel: 'Level 1',
    buddyId: 'ollie',
    pages: [
      {
        id: 'gs-1',
        imageKey: 'jiggyStorybookJungle',
        words: ['Jiggy', 'walked', 'into', 'the', 'sunny', 'JUNGLE.'],
        highlightWord: 'JUNGLE',
        spokenLine: 'Jiggy walked into the sunny jungle.',
        knText: 'ಜಿಗ್ಗಿ ಬೆಳಕಿನ ಕಾಡಿಗೆ ನಡೆದನು.',
        hotspotLabel: 'Tap the fern!',
        hotspotLine: 'Rustle rustle! Hello little jungle leaves!',
        sceneCaption: 'Page 1 · Sunny Jungle',
      },
      {
        id: 'gs-2',
        imageKey: 'stickerOllie',
        words: ['Ollie', 'the', 'wise', 'owl', 'pointed', 'UP!'],
        highlightWord: 'UP',
        spokenLine: 'Ollie the wise owl pointed up!',
        knText: 'ಜಾಣ ಗೂಬೆ ಆಲ್ಲಿ ಮೇಲೆ ತೋರಿಸಿದನು!',
        hotspotLabel: 'Tap Ollie!',
        hotspotLine: 'Hoo-hoo! Look right behind that leaf!',
        sceneCaption: 'Page 2 · Wise Owl',
      },
      {
        id: 'gs-3',
        imageKey: 'rainbowEgg',
        words: ['A', 'GOLDEN', 'star', 'glowed', 'brightly', 'there.'],
        highlightWord: 'GOLDEN',
        spokenLine: 'A golden star glowed brightly there.',
        knText: 'ಅಲ್ಲಿ ಒಂದು ಬಂಗಾರದ ನಕ್ಷತ್ರ ಹೊಳೆಯುತ್ತಿತ್ತು.',
        hotspotLabel: 'Tap the glow!',
        hotspotLine: 'Twinkle twinkle! What a warm sparkle!',
        sceneCaption: 'Page 3 · Golden Spark',
      },
      {
        id: 'gs-4',
        imageKey: 'jiggyTreehouse',
        words: ['They', 'shared', 'happy', 'smiles', 'at', 'HOME.'],
        highlightWord: 'HOME',
        spokenLine: 'They shared happy smiles at home.',
        knText: 'ಅವರು ಮನೆಯಲ್ಲಿ ಸಂತೋಷದಿಂದ ನಕ್ಕರು.',
        hotspotLabel: 'Tap the treehouse!',
        hotspotLine: 'Yay! Warm hugs in the treehouse!',
        sceneCaption: 'Page 4 · Cozy Treehouse',
      },
    ],
    quiz: {
      question: 'Who helped Jiggy find the star?',
      knQuestion: 'ನಕ್ಷತ್ರ ಹುಡುಕಲು ಜಿಗ್ಗಿಗೆ ಯಾರು ಸಹಾಯ ಮಾಡಿದರು?',
      correctOptionId: 'ollie',
      options: [
        { id: 'ollie', label: 'Ollie the Owl', knLabel: 'ಗೂಬೆ ಆಲ್ಲಿ', imageKey: 'stickerOllie' },
        { id: 'barnaby', label: 'Barnaby Bear', knLabel: 'ಕರಡಿ ಬಾರ್ನಬಿ', imageKey: 'stickerBarnaby' },
        { id: 'hoppy', label: 'Hoppy Frog', knLabel: 'ಕಪ್ಪೆ ಹಾಪ್ಪಿ', imageKey: 'stickerHoppy' },
      ],
    },
  },
  {
    id: 'mochis-apple',
    skillId: 'phonics-story-mochi-apple',
    title: "Mochi's Apple",
    knTitle: 'ಮೋಚಿಯ ಸೇಬು',
    levelLabel: 'Level 1',
    buddyId: 'mochi',
    pages: [
      {
        id: 'ma-1',
        imageKey: 'stickerMochi',
        words: ['Mochi', 'packed', 'a', 'shiny', 'blue', 'SCARF.'],
        highlightWord: 'SCARF',
        spokenLine: 'Mochi packed a shiny blue scarf.',
        knText: 'ಮೋಚಿ ನೀಲಿ ಸ್ಕಾರ್ಫ್ ಹಾಕಿಕೊಂಡನು.',
        hotspotLabel: 'Tap Mochi!',
        hotspotLine: 'Hehe! Ready for a picnic!',
        sceneCaption: 'Page 1 · Picnic Prep',
      },
      {
        id: 'ma-2',
        imageKey: 'apple3d',
        words: ['He', 'found', 'one', 'sweet', 'red', 'APPLE!'],
        highlightWord: 'APPLE',
        spokenLine: 'He found one sweet red apple!',
        knText: 'ಅವನಿಗೆ ಸಿಹಿ ಕೆಂಪು ಸೇಬು ಸಿಕ್ಕಿತು!',
        hotspotLabel: 'Tap the apple!',
        hotspotLine: 'Crunch crunch! Yummy red apple!',
        sceneCaption: 'Page 2 · Sweet Apple',
      },
      {
        id: 'ma-3',
        imageKey: 'stickerCoco',
        words: ['Coco', 'the', 'bunny', 'hopped', 'over', 'QUIETLY.'],
        highlightWord: 'QUIETLY',
        spokenLine: 'Coco the bunny hopped over quietly.',
        knText: 'ಕೋಕೋ ಮೊಲ ನಿಧಾನವಾಗಿ ಹಾರಿ ಬಂದಳು.',
        hotspotLabel: 'Tap Coco!',
        hotspotLine: 'Boing boing! Sharing is fun!',
        sceneCaption: 'Page 3 · New Friend',
      },
      {
        id: 'ma-4',
        imageKey: 'jiggyVictory',
        words: ['Two', 'friends', 'laughed', 'and', 'shared', 'LUNCH!'],
        highlightWord: 'LUNCH',
        spokenLine: 'Two friends laughed and shared lunch!',
        knText: 'ಇಬ್ಬರು ಸ್ನೇಹಿತರು ಸೇರಿ ಊಟ ಮಾಡಿದರು!',
        hotspotLabel: 'Tap to cheer!',
        hotspotLine: 'Hooray for kind friends!',
        sceneCaption: 'Page 4 · Happy Sharing',
      },
    ],
    quiz: {
      question: 'What fruit did Mochi share?',
      knQuestion: 'ಮೋಚಿ ಯಾವ ಹಣ್ಣನ್ನು ಹಂಚಿಕೊಂಡನು?',
      correctOptionId: 'apple',
      options: [
        { id: 'apple', label: 'Red Apple', knLabel: 'ಕೆಂಪು ಸೇಬು', imageKey: 'apple3d' },
        { id: 'egg', label: 'Rainbow Egg', knLabel: 'ಮಳೆಬಿಲ್ಲಿನ ಮೊಟ್ಟೆ', imageKey: 'rainbowEgg' },
        { id: 'treehouse', label: 'Treehouse', knLabel: 'ಮರದ ಮನೆ', imageKey: 'jiggyTreehouse' },
      ],
    },
  },
  {
    id: 'pips-song',
    skillId: 'phonics-story-pip-song',
    title: "Pip's Song",
    knTitle: 'ಪಿಪ್ ಹಾಡು',
    levelLabel: 'Level 2',
    buddyId: 'pip',
    pages: [
      {
        id: 'ps-1',
        imageKey: 'stickerPip',
        words: ['Pip', 'loved', 'to', 'slide', 'and', 'SING.'],
        highlightWord: 'SING',
        spokenLine: 'Pip loved to slide and sing.',
        knText: 'ಪಿಪ್‌ಗೆ ಜಾರಲು ಮತ್ತು ಹಾಡಲು ಇಷ್ಟ.',
        hotspotLabel: 'Tap Pip!',
        hotspotLine: 'Wheee! Flipper clap, clap, clap!',
        sceneCaption: 'Page 1 · Happy Penguin',
      },
      {
        id: 'ps-2',
        imageKey: 'stickerHoppy',
        words: ['Hoppy', 'sang', 'RIBBIT', 'by', 'the', 'pond!'],
        highlightWord: 'RIBBIT',
        spokenLine: 'Hoppy sang ribbit by the pond!',
        knText: 'ಹಾಪ್ಪಿ ಕೊಳದ ಬಳಿ ಹಾಡಿದನು!',
        hotspotLabel: 'Tap Hoppy!',
        hotspotLine: 'Ribbit ribbit! One, two, three!',
        sceneCaption: 'Page 2 · Pond Beat',
      },
      {
        id: 'ps-3',
        imageKey: 'stickerBarnaby',
        words: ['Barnaby', 'clapped', 'slow', 'gentle', 'BEATS', 'too.'],
        highlightWord: 'BEATS',
        spokenLine: 'Barnaby clapped slow gentle beats too.',
        knText: 'ಬಾರ್ನಬಿ ಕೂಡ ನಿಧಾನವಾಗಿ ಚಪ್ಪಾಳೆ ತಟ್ಟಿದನು.',
        hotspotLabel: 'Tap Barnaby!',
        hotspotLine: 'Clap, clap! Cozy music!',
        sceneCaption: 'Page 3 · Cozy Rhythm',
      },
      {
        id: 'ps-4',
        imageKey: 'jiggyTreehouse',
        words: ['Every', 'friend', 'danced', 'under', 'warm', 'STARS.'],
        highlightWord: 'STARS',
        spokenLine: 'Every friend danced under warm stars.',
        knText: 'ಎಲ್ಲಾ ಸ್ನೇಹಿತರು ನಕ್ಷತ್ರಗಳ ಕೆಳಗೆ ಕುಣಿದರು.',
        hotspotLabel: 'Tap the stars!',
        hotspotLine: 'Sweet music and sweet dreams!',
        sceneCaption: 'Page 4 · Starry Song',
      },
    ],
    quiz: {
      question: 'Who sang ribbit with Pip?',
      knQuestion: 'ಪಿಪ್ ಜೊತೆ ಯಾರು ಹಾಡಿದರು?',
      correctOptionId: 'hoppy',
      options: [
        { id: 'hoppy', label: 'Hoppy Frog', knLabel: 'ಕಪ್ಪೆ ಹಾಪ್ಪಿ', imageKey: 'stickerHoppy' },
        { id: 'ollie', label: 'Ollie Owl', knLabel: 'ಗೂಬೆ ಆಲ್ಲಿ', imageKey: 'stickerOllie' },
        { id: 'coco', label: 'Coco Bunny', knLabel: 'ಮೊಲ ಕೋಕೋ', imageKey: 'stickerCoco' },
      ],
    },
  },
];

export type RhymeRecital = {
  id: string;
  skillId: string;
  title: string;
  knTitle: string;
  buddyId: 'hoppy' | 'ollie';
  imageKey: 'jiggyHeadphones' | 'jiggyStorybookJungle';
  lines: { text: string; highlightWord: string }[];
  knSummary: string;
};

export const RHYME_RECITALS: readonly RhymeRecital[] = [
  {
    id: 'twinkle-star',
    skillId: 'phonics-rhyme-twinkle',
    title: 'Twinkle Star',
    knTitle: 'ಮಿನುಗುವ ನಕ್ಷತ್ರ',
    buddyId: 'ollie',
    imageKey: 'jiggyHeadphones',
    lines: [
      { text: 'Twinkle, twinkle, little star,', highlightWord: 'star,' },
      { text: 'How I wonder what you are!', highlightWord: 'wonder' },
      { text: 'Up above the world so high,', highlightWord: 'high,' },
      { text: 'Like a diamond in the sky.', highlightWord: 'diamond' },
    ],
    knSummary: 'ಮಿನುಗು ಮಿನುಗು ಪುಟ್ಟ ನಕ್ಷತ್ರ, ಆಕಾಶದಲ್ಲಿ ವಜ್ರದ ಹಾಗೆ!',
  },
  {
    id: 'hoppy-pond',
    skillId: 'phonics-rhyme-hoppy',
    title: "Hoppy's Song",
    knTitle: 'ಹಾಪ್ಪಿಯ ಹಾಡು',
    buddyId: 'hoppy',
    imageKey: 'jiggyStorybookJungle',
    lines: [
      { text: 'One little frog jumps up high,', highlightWord: 'jumps' },
      { text: 'Splashes water to the sky!', highlightWord: 'water' },
      { text: 'Clap your hands and count to three,', highlightWord: 'three,' },
      { text: 'Sing and hop along with me!', highlightWord: 'Sing' },
    ],
    knSummary: 'ಒಂದು ಪುಟ್ಟ ಕಪ್ಪೆ ಜಿಗಿಯಿತು — ಚಪ್ಪಾಳೆ ತಟ್ಟಿ ಹಾಡೋಣ!',
  },
];

export type VisualLogicPuzzle = {
  id: string;
  skillId: string;
  kind: 'odd-one-out' | 'pattern';
  prompt: string;
  hint: string;
  items: ('hoppy' | 'surya' | 'coco' | 'ollie' | 'rexy' | 'pip')[];
  choices: ('hoppy' | 'surya' | 'coco' | 'ollie' | 'rexy' | 'pip')[];
  correctAnswer: 'hoppy' | 'surya' | 'coco' | 'ollie' | 'rexy' | 'pip';
};

export const VISUAL_LOGIC_PUZZLES: readonly VisualLogicPuzzle[] = [
  {
    id: 'vl-odd-1',
    skillId: 'logic-odd-hoppy-surya',
    kind: 'odd-one-out',
    prompt: 'Which friend is different?',
    hint: 'Three friends are green frogs. One is a sunny lion!',
    items: ['hoppy', 'surya', 'hoppy', 'hoppy'],
    choices: ['hoppy', 'surya', 'hoppy', 'hoppy'],
    correctAnswer: 'surya',
  },
  {
    id: 'vl-odd-2',
    skillId: 'logic-odd-coco-ollie',
    kind: 'odd-one-out',
    prompt: 'Tap the one that does not match!',
    hint: 'Look for the purple owl among the bunnies!',
    items: ['coco', 'coco', 'ollie', 'coco'],
    choices: ['coco', 'coco', 'ollie', 'coco'],
    correctAnswer: 'ollie',
  },
  {
    id: 'vl-odd-3',
    skillId: 'logic-odd-rexy-pip',
    kind: 'odd-one-out',
    prompt: 'Find the buddy who stands out!',
    hint: 'Count the dinosaurs and spot the tiny penguin!',
    items: ['rexy', 'rexy', 'rexy', 'pip'],
    choices: ['rexy', 'rexy', 'rexy', 'pip'],
    correctAnswer: 'pip',
  },
  {
    id: 'vl-pat-1',
    skillId: 'logic-pattern-hs',
    kind: 'pattern',
    prompt: 'Who comes next in the pattern?',
    hint: 'Say it out loud: Frog, Lion, Frog, ...?',
    items: ['hoppy', 'surya', 'hoppy'],
    choices: ['surya', 'coco', 'pip'],
    correctAnswer: 'surya',
  },
  {
    id: 'vl-pat-2',
    skillId: 'logic-pattern-cp',
    kind: 'pattern',
    prompt: 'Complete the buddy pattern!',
    hint: 'Bunny, Penguin, Bunny, ...?',
    items: ['coco', 'pip', 'coco'],
    choices: ['rexy', 'pip', 'ollie'],
    correctAnswer: 'pip',
  },
  {
    id: 'vl-pat-3',
    skillId: 'logic-pattern-or',
    kind: 'pattern',
    prompt: 'What comes after the owl?',
    hint: 'Owl, Dino, Owl, ...?',
    items: ['ollie', 'rexy', 'ollie'],
    choices: ['hoppy', 'surya', 'rexy'],
    correctAnswer: 'rexy',
  },
];

export type JigsawScene = {
  id: string;
  skillId: string;
  title: string;
  imageKey: 'jiggyTreehouse' | 'jiggyStorybookJungle';
};

export const JIGSAW_SCENES: readonly JigsawScene[] = [
  {
    id: 'treehouse',
    skillId: 'jigsaw-treehouse',
    title: 'Treehouse',
    imageKey: 'jiggyTreehouse',
  },
  {
    id: 'jungle',
    skillId: 'jigsaw-jungle',
    title: 'Sunny Jungle',
    imageKey: 'jiggyStorybookJungle',
  },
];

export type ShadowMatchItem = {
  id: 'barnaby' | 'mochi' | 'hoppy';
  label: string;
  knLabel: string;
  shapeClue: string;
  icon: AppIconName;
};

export const SHADOW_MATCH_ITEMS: readonly ShadowMatchItem[] = [
  { id: 'barnaby', label: 'Barnaby Bear', knLabel: 'ಬಾರ್ನಬಿ ಕರಡಿ', shapeClue: 'Round ears & cozy paws', icon: 'pets' },
  { id: 'mochi', label: 'Mochi Panda', knLabel: 'ಮೋಚಿ ಪಾಂಡಾ', shapeClue: 'Explorer scarf & round cheeks', icon: 'calm' },
  { id: 'hoppy', label: 'Hoppy Frog', knLabel: 'ಹಾಪ್ಪಿ ಕಪ್ಪೆ', shapeClue: 'Big hoppy feet by the pond', icon: 'water' },
];

export type WordFlashcardSpec = {
  id: string;
  skillId: string;
  imageKey: 'animalBear' | 'animalFrog' | 'animalDuck';
  en: { word: string; letters: string[]; tray: string[]; hint: string };
  kn: { word: string; letters: string[]; tray: string[]; hint: string };
};

export const WORD_FLASHCARD_PUZZLES: readonly WordFlashcardSpec[] = [
  {
    id: 'bear',
    skillId: 'spell-bear',
    imageKey: 'animalBear',
    en: {
      word: 'BEAR',
      letters: ['B', 'E', 'A', 'R'],
      tray: ['A', 'R', 'B', 'E'],
      hint: 'Sound it out: Buh - Eh - A - Rrr!',
    },
    kn: {
      word: 'ಕರಡಿ',
      letters: ['ಕ', 'ರ', 'ಡಿ'],
      tray: ['ಡಿ', 'ಕ', 'ರ'],
      hint: 'ಕರಡಿ (Karadi): ಕ - ರ - ಡಿ!',
    },
  },
  {
    id: 'frog',
    skillId: 'spell-frog',
    imageKey: 'animalFrog',
    en: {
      word: 'FROG',
      letters: ['F', 'R', 'O', 'G'],
      tray: ['O', 'F', 'G', 'R'],
      hint: 'Ribbit! Fff - Rrr - Oh - Guh!',
    },
    kn: {
      word: 'ಕಪ್ಪೆ',
      letters: ['ಕ', 'ಪ್ಪೆ'],
      tray: ['ಪ್ಪೆ', 'ಕ'],
      hint: 'ಕಪ್ಪೆ (Kappe): ಕ - ಪ್ಪೆ!',
    },
  },
  {
    id: 'duck',
    skillId: 'spell-duck',
    imageKey: 'animalDuck',
    en: {
      word: 'DUCK',
      letters: ['D', 'U', 'C', 'K'],
      tray: ['C', 'D', 'K', 'U'],
      hint: 'Quack! Duh - Uh - C - Kuh!',
    },
    kn: {
      word: 'ಬಾತು',
      letters: ['ಬಾ', 'ತು'],
      tray: ['ತು', 'ಬಾ'],
      hint: 'ಬಾತು (Baatu): ಬಾ - ತು!',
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
    tint: palette.playSoft,
    accent: palette.playTextOnLight,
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
    tint: palette.primarySoft,
    accent: palette.primaryTextOnLight,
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
    tint: palette.magicSoft,
    accent: palette.magicSoftText,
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
    tint: palette.skySoft,
    accent: palette.skySoftText,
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
    tint: palette.successSoft,
    accent: palette.successSoftText,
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
