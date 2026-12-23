import type { ImageSourcePropType } from 'react-native';

import type { AppIconName } from '@/components/app-icon';
import { normalizeBuddyId, type BuddyId, type ExplorerAvatarId } from '@/constants/buddies';
import { STITCH_IMAGES, type StitchImageKey } from '@/constants/stitch-images';
import { buddyClayColors } from '@/theme/buddyColors';

export type CharacterId = BuddyId;

export type BuddyHitZone = 'head' | 'ears' | 'belly' | 'paws' | 'tail';

export type CoreAnimState =
  | 'idle'
  | 'tap_react'
  | 'hint'
  | 'victory'
  | 'sleepy_calm';

/**
 * InteractiveAnimState exists for future per-zone animations and has no config
 * entries yet. All hit zones currently reuse the 'tap_react' core animation
 * with the zone-specific voice line (`voice.zoneLines[zone]`).
 */
export type InteractiveAnimState =
  | 'head_pat'
  | 'belly_tickle'
  | 'ear_wiggle'
  | 'foot_hop'
  | 'tail_wag'
  | 'eat_treat'
  | 'dance_spin';

export type BuddyAnimState = CoreAnimState | InteractiveAnimState;

export type CharacterAnimationSpec = {
  clip: string;
  loop: boolean;
  speed: number;
  /** Alternate clip names to try (in order) when `clip` is missing from a GLB. */
  aliases?: string[];
};

export type CompassionOption = {
  label: string;
  icon: AppIconName;
  praise: string;
  explanation: string;
};

export type CompassionQuestSpec = {
  id: string;
  prompt: string;
  optionA: CompassionOption;
  optionB: CompassionOption;
};

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  species: string;
  role: string;
  palette: { primary: string; secondary: string; accent: string };
  /**
   * Local require() asset ID or remote GLB URI. Kept null until rigged GLBs
   * are supplied so procedural claymorphic meshes (or 2D fallback) run cleanly.
   */
  modelUrl: string | number | null;
  fallbackStickerKey: StitchImageKey;
  /** 2D fallback illustration source rendered when WebGL is unavailable or disabled. */
  fallbackSticker: ImageSourcePropType;
  scale: number;
  cameraOrbitRadius: number;
  animations: Record<CoreAnimState, CharacterAnimationSpec>;
  voice: {
    ttsRate: number;
    ttsPitch: number;
    greeting: string;
    /** Short (<= 6 words) greeting for the youngest age band ('2.5-4'). */
    greetingShort: string;
    encouragement: string[];
    careThankYou: string;
    zoneLines: Record<BuddyHitZone, string>;
  };
  pedagogy: {
    ageBand: { min: 2.5; max: 9 };
    teachingFocus: string[];
    animalFacts: string[];
    realFriendTitle: string;
    realFriendCaption: string;
    compassionLessons: CompassionQuestSpec[];
  };
  calmFocusOverride: {
    animationSpeedMultiplier: number;
    disableHaptics: boolean;
    muteChimes: boolean;
    defaultSleepyIdle: boolean;
  };
}

/**
 * Canonical 10-buddy character bible combining procedural 3D specs,
 * gentle voice cadences, real-world animal facts, and dual-positive
 * Kindness Quests. Zero-shame & zero-harm guarantee enforced in tests.
 */
export const CHARACTER_CONFIGS: Record<CharacterId, CharacterConfig> = {
  jiggy: {
    id: 'jiggy',
    name: 'Jiggy',
    species: 'Baby Fox',
    role: 'Lead Mascot & Learning Guide',
    palette: {
      primary: buddyClayColors.jiggy.primary,
      secondary: buddyClayColors.jiggy.cream,
      accent: buddyClayColors.jiggy.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerJiggy',
    fallbackSticker: STITCH_IMAGES.stickerJiggy,
    scale: 1.0,
    cameraOrbitRadius: 4.1,
    animations: {
      idle: { clip: 'idle_ear_twitch_breathe', loop: true, speed: 1.0 },
      tap_react: { clip: 'tap_happy_spark_hop', loop: false, speed: 1.15 },
      hint: { clip: 'hint_head_tilt_spark_flicker', loop: false, speed: 1.0 },
      victory: { clip: 'victory_double_bounce_spark_burst', loop: false, speed: 1.1 },
      sleepy_calm: { clip: 'sleepy_tail_curl_breathe', loop: true, speed: 0.7 },
    },
    voice: {
      ttsRate: 0.94,
      ttsPitch: 1.08,
      greeting: "Hi! I'm Jiggy! Ready to explore together?",
      greetingShort: "Hi! I'm Jiggy!",
      encouragement: [
        'Every curious try helps our golden spark grow!',
        'Ooh, nice thinking! Let us look one more time together.',
        'You are such a brave learner, friend!',
      ],
      careThankYou: 'Thank you for caring for me! My tail feels extra cozy.',
      zoneLines: {
        head: 'Mmm, cozy head pats make my golden spark glow!',
        ears: 'Boing! My pointy fox ears heard you giggle!',
        belly: 'Hee-hee! That tickles my fluffy tummy!',
        paws: 'High-five paws! Ready to bounce and play?',
        tail: 'Swish-swish! My big bushy tail is so happy!',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['counting', 'memory', 'phonics', 'exploration'],
      animalFacts: [
        'Foxes tuck their fluffy tails over their noses to stay warm while they nap!',
        'A baby fox is called a kit and loves playing gently with its brothers and sisters.',
        'Foxes have super-sharp ears and can listen to tiny footsteps beneath soft snow.',
        'Red foxes live in meadows, forests, and quiet hills all around the world.',
        'Foxes talk to their family with cheerful yips, soft chirps, and gentle tail wags.',
      ],
      realFriendTitle: 'Meet a real fox!',
      realFriendCaption: 'Foxes use their fluffy tails like cozy blankets in chilly weather.',
      compassionLessons: [
        {
          id: 'jiggy-quiet-meadow',
          prompt:
            'Jiggy the fox says: animals love peaceful homes! What could you do if you spotted a resting fox in a meadow?',
          optionA: {
            label: 'Smile softly from afar',
            icon: 'heart',
            praise: 'So thoughtful!',
            explanation:
              'Giving a wild fox quiet space helps it stay peaceful, healthy, and happy in its natural home.',
          },
          optionB: {
            label: 'Whisper to a grown-up',
            icon: 'family',
            praise: 'Wonderful choice!',
            explanation:
              'Sharing the magical sight quietly with a grown-up lets everyone admire our meadow friend kindly.',
          },
        },
        {
          id: 'jiggy-clean-trail',
          prompt:
            'Jiggy noticed some shiny snack wrappers near a forest den. How can we help our fox friends?',
          optionA: {
            label: 'Pick it up with a grown-up',
            icon: 'calm',
            praise: 'Kind nature helper!',
            explanation:
              'Keeping forest trails clean protects soft paws and keeps woodland snacks wholesome.',
          },
          optionB: {
            label: 'Place trash in a bin',
            icon: 'shield',
            praise: 'Forest protector!',
            explanation:
              'Putting wrappers safely in a bin leaves the meadow fresh and tidy for every animal neighbor.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: false,
    },
  },

  barnaby: {
    id: 'barnaby',
    name: 'Barnaby',
    species: 'Bear Cub',
    role: 'Storytelling & Calm Anchor',
    palette: {
      primary: buddyClayColors.barnaby.primary,
      secondary: buddyClayColors.barnaby.cream,
      accent: buddyClayColors.barnaby.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerBarnaby',
    fallbackSticker: STITCH_IMAGES.stickerBarnaby,
    scale: 1.02,
    cameraOrbitRadius: 4.2,
    animations: {
      idle: { clip: 'idle_slow_belly_breathe', loop: true, speed: 0.9 },
      tap_react: { clip: 'tap_cozy_wave', loop: false, speed: 0.95 },
      hint: { clip: 'hint_gentle_nod', loop: false, speed: 0.85 },
      victory: { clip: 'victory_warm_hug_bounce', loop: false, speed: 0.95 },
      sleepy_calm: { clip: 'sleepy_cozy_blink', loop: true, speed: 0.65 },
    },
    voice: {
      ttsRate: 0.85,
      ttsPitch: 0.96,
      greeting: "Hello, friend. I'm Barnaby. Take a cozy breath with me.",
      greetingShort: "Hi friend. I'm Barnaby.",
      encouragement: [
        'Slow and steady is a wonderful way to learn.',
        'Every story gets clearer when we read with kind patience.',
        'I am proud of how calmly you tried that.',
      ],
      careThankYou: 'Thank you for caring for me. That felt like a warm honey hug.',
      zoneLines: {
        head: 'Oh, gentle bear pats are the coziest thing ever.',
        ears: 'Wiggle-wiggle! My round ears love soft hellos.',
        belly: 'Ho-ho-hee! My stitched tummy is giggly!',
        paws: 'Big soft bear paw high-five, friend.',
        tail: 'Wiggle! My tiny pom-pom tail says thank you.',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['storytelling', 'calm breathing', 'listening', 'comprehension'],
      animalFacts: [
        'Bear cubs love climbing cozy tree branches with their mothers to rest in the shade.',
        'Bears have wonderful noses and can smell sweet berries from very far away.',
        'When winter gets chilly, bears curl up in warm leaf dens for a long peaceful nap.',
        'Bears help forests grow by scattering berry seeds as they stroll through the woods.',
        'A mother bear teaches her cubs which rivers have cool water and which meadows have clover.',
      ],
      realFriendTitle: 'Meet a real bear cub!',
      realFriendCaption: 'Bears help plant new berry bushes simply by walking through the forest.',
      compassionLessons: [
        {
          id: 'barnaby-berry-bush',
          prompt:
            'Barnaby says: forest friends share nature kindly! What helps bears stay cozy in their woods?',
          optionA: {
            label: 'Leave wild berries growing',
            icon: 'berry',
            praise: 'So generous!',
            explanation:
              'Leaving wild berries on the bushes gives bears and songbirds yummy snacks all season long.',
          },
          optionB: {
            label: 'Keep forest campsites tidy',
            icon: 'forest',
            praise: 'Wise helper!',
            explanation:
              'Storing picnic food neatly helps bears keep enjoying their own healthy woodland meals.',
          },
        },
        {
          id: 'barnaby-nap-time',
          prompt:
            'Just like children, bear cubs need long quiet naps to grow strong. How can we show respect near wildlife?',
          optionA: {
            label: 'Use soft quiet voices',
            icon: 'calm',
            praise: 'So gentle!',
            explanation:
              'Soft voices let woodland animals rest peacefully without feeling rushed.',
          },
          optionB: {
            label: 'Ti-ptoe on the path',
            icon: 'pets',
            praise: 'Kind explorer!',
            explanation:
              'Staying on marked paths keeps tiny flowers and cozy animal burrows cozy and undisturbed.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: true,
    },
  },

  mochi: {
    id: 'mochi',
    name: 'Mochi',
    species: 'Panda Cub',
    role: 'Bilingual Explorer & Tracing Friend',
    palette: {
      primary: buddyClayColors.mochi.primary,
      secondary: buddyClayColors.mochi.charcoal,
      accent: buddyClayColors.mochi.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerMochi',
    fallbackSticker: STITCH_IMAGES.stickerMochi,
    scale: 1.0,
    cameraOrbitRadius: 4.1,
    animations: {
      idle: { clip: 'idle_scarf_flutter_tilt', loop: true, speed: 0.95 },
      tap_react: { clip: 'tap_happy_roll_nod', loop: false, speed: 1.05 },
      hint: { clip: 'hint_scarf_point_tilt', loop: false, speed: 0.95 },
      victory: { clip: 'victory_bamboo_bounce', loop: false, speed: 1.05 },
      sleepy_calm: { clip: 'sleepy_panda_loaf', loop: true, speed: 0.65 },
    },
    voice: {
      ttsRate: 0.9,
      ttsPitch: 1.05,
      greeting: "Hi! I'm Mochi! Words are twice as fun in two languages!",
      greetingShort: "Hi! I'm Mochi!",
      encouragement: [
        'Ooh, your fingers traced that so smoothly!',
        'Learning a new word takes gentle practice—you are doing great!',
        'Every language builds a bridge of friendship.',
      ],
      careThankYou: 'Thank you for caring for me! My sky-blue scarf is doing a happy flutter.',
      zoneLines: {
        head: 'Yay, soft panda head pats! That feels wonderful.',
        ears: 'Boop-boop! My round panda ears popped right up!',
        belly: 'Giggle-giggle! My panda tummy is super ticklish!',
        paws: 'Clap-clap! Soft panda paws ready to trace!',
        tail: 'Flutter-swish! My cozy scarf and tail say hello!',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['bilingual words', 'tracing', 'motor control'],
      animalFacts: [
        'Giant pandas spend much of their peaceful day munching crisp green bamboo leaves.',
        'Pandas have a special little wrist bump that works like a thumb to hold bamboo gently.',
        'Baby pandas love tumbling softly down grassy hills just for fun!',
        'Pandas are wonderful tree climbers and often take sunny afternoon naps in branches.',
        'People around the world plant fresh bamboo forests so pandas always have cozy homes.',
      ],
      realFriendTitle: 'Meet a real giant panda!',
      realFriendCaption: 'Protecting green bamboo forests keeps panda families happy and fed.',
      compassionLessons: [
        {
          id: 'mochi-bamboo-care',
          prompt:
            'Mochi says: pandas depend on healthy green bamboo forests! How can kids help trees and plants grow?',
          optionA: {
            label: 'Water a garden plant',
            icon: 'water',
            praise: 'Green-thumb friend!',
            explanation:
              'Caring for plants teaches us how trees give shade, clean air, and snacks to animal friends.',
          },
          optionB: {
            label: 'Reuse drawing paper',
            icon: 'brush',
            praise: 'Earth champion!',
            explanation:
              'Using both sides of paper helps save more woodland trees for pandas and birds.',
          },
        },
        {
          id: 'mochi-quiet-shade',
          prompt:
            'What makes a peaceful afternoon for a sleepy panda in the bamboo hills?',
          optionA: {
            label: 'Cool shady trees',
            icon: 'forest',
            praise: 'So thoughtful!',
            explanation:
              'Thick shady trees keep panda fur cool and comfy on warm sunny afternoons.',
          },
          optionB: {
            label: 'Clean mountain streams',
            icon: 'cloud',
            praise: 'Wonderful thinking!',
            explanation:
              'Fresh, clean streams give pandas and forest neighbors crisp water to drink.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: false,
    },
  },

  surya: {
    id: 'surya',
    name: 'Surya',
    species: 'Lion Cub',
    role: 'Quest Champion & Confidence Guide',
    palette: {
      primary: buddyClayColors.surya.primary,
      secondary: buddyClayColors.surya.cream,
      accent: buddyClayColors.surya.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerSurya',
    fallbackSticker: STITCH_IMAGES.stickerSurya,
    scale: 1.0,
    cameraOrbitRadius: 4.2,
    animations: {
      idle: { clip: 'idle_proud_chest_puff_tail_swish', loop: true, speed: 1.0 },
      tap_react: { clip: 'tap_tiny_cheer_roar', loop: false, speed: 1.1 },
      hint: { clip: 'hint_mane_nod_paw', loop: false, speed: 1.0 },
      victory: { clip: 'victory_mane_squash_stretch', loop: false, speed: 1.15 },
      sleepy_calm: { clip: 'sleepy_sunny_nap', loop: true, speed: 0.65 },
    },
    voice: {
      ttsRate: 0.94,
      ttsPitch: 1.02,
      greeting: "Hello explorer! I'm Surya! Your curiosity shines bright like the sun!",
      greetingShort: "Hi! I'm Surya!",
      encouragement: [
        'Kind courage is the brightest superpower of all!',
        'Let us give that puzzle another sunny try together!',
        'Look how much you have learned already—hooray!',
      ],
      careThankYou: 'Thank you for caring for me! My fluffy mane feels extra sunny now.',
      zoneLines: {
        head: 'Ahh, gentle pats right on my sunny lion crown!',
        ears: 'Wiggle! My brave ears heard your happy laugh!',
        belly: 'Roar-hee-hee! Tickling a lion tummy makes me laugh!',
        paws: 'Fist-bump paws, superstar explorer!',
        tail: 'Swish-swash! Look at my tufted lion tail dance!',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['confidence', 'daily quests', 'teamwork'],
      animalFacts: [
        'Lions live in cozy family groups called prides, where aunts and cousins help look after cubs.',
        'Lions love long golden naps under shady acacia trees for up to 20 hours a day!',
        'Baby lion cubs have playful little spots on their fur that fade gently as they grow.',
        'Lions rub cheeks gently with family members to say hello and share friendly hugs.',
        'Lion families take turns relaxing together in the warm breeze of the sunny savanna.',
      ],
      realFriendTitle: 'Meet a real lion!',
      realFriendCaption: 'Lions greet their family with gentle head bumps and cozy naps in the shade.',
      compassionLessons: [
        {
          id: 'surya-family-kindness',
          prompt:
            'Surya says: lions look out for their whole family pride! How can you be a kind pride member at home?',
          optionA: {
            label: 'Share toys gently',
            icon: 'heart',
            praise: 'Big-hearted leader!',
            explanation:
              'Sharing and taking turns helps everyone feel included, cozy, and loved.',
          },
          optionB: {
            label: 'Give a kind compliment',
            icon: 'sun',
            praise: 'Sunshine friend!',
            explanation:
              'Warm words brighten someone else’s day just like golden savanna sunshine.',
          },
        },
        {
          id: 'surya-waterhole-sharing',
          prompt:
            'On a hot afternoon, many savanna animals visit the same cool waterhole. What helps everyone stay happy?',
          optionA: {
            label: 'Taking calm turns',
            icon: 'water',
            praise: 'Fair and kind!',
            explanation:
              'Taking calm turns means every thirsty friend gets a refreshing sip of water.',
          },
          optionB: {
            label: 'Keeping the water clean',
            icon: 'calm',
            praise: 'Savanna hero!',
            explanation:
              'Clean water keeps herds, birds, and cubs healthy all year round.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: false,
    },
  },

  hoppy: {
    id: 'hoppy',
    name: 'Hoppy',
    species: 'Green Frog',
    role: 'Math & Rhythm Buddy',
    palette: {
      primary: buddyClayColors.hoppy.primary,
      secondary: buddyClayColors.hoppy.belly,
      accent: buddyClayColors.hoppy.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerHoppy',
    fallbackSticker: STITCH_IMAGES.stickerHoppy,
    scale: 1.0,
    cameraOrbitRadius: 4.0,
    animations: {
      idle: { clip: 'idle_throat_puff_breathe', loop: true, speed: 1.1 },
      tap_react: { clip: 'tap_happy_lily_hop', loop: false, speed: 1.2 },
      hint: { clip: 'hint_count_hop', loop: false, speed: 1.0 },
      victory: { clip: 'victory_rhythm_hops', loop: false, speed: 1.15 },
      sleepy_calm: { clip: 'sleepy_lilypad_rest', loop: true, speed: 0.65 },
    },
    voice: {
      ttsRate: 0.96,
      ttsPitch: 1.1,
      greeting: "Ribbit! Hi, I'm Hoppy! Let us count and hop to the rhythm!",
      greetingShort: "Ribbit! I'm Hoppy!",
      encouragement: [
        'One hop, two hops—counting together is pure music!',
        'Nice try! Let us tap each number slowly like raindrops.',
        'Ribbit hooray! Your math rhythm is awesome!',
      ],
      careThankYou: 'Thank you for caring for me! My lilypad feels extra splashy and happy.',
      zoneLines: {
        head: 'Ribbit-yay! Gentle frog pats make me smile wide!',
        ears: 'Blink-blink! Those big frog eyes are watching you!',
        belly: 'Ribbit-giggle! My bubbly tummy goes boing-boing!',
        paws: 'Splash-hop! My webbed feet want to jump!',
        tail: 'Wiggle-hop! Frogs bounce instead of wagging tails!',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['counting', 'math', 'rhythm', 'patterns'],
      animalFacts: [
        'Frogs sip water right through their soft skin instead of drinking with a cup!',
        'Some tiny tree frogs sing gentle evening lullabies after a warm rain shower.',
        'A frog’s big webbed feet work like swimming flippers in calm garden ponds.',
        'Before becoming a frog, a baby tadpole swims peacefully through shallow pond weeds.',
        'Healthy frogs tell us that a pond’s water is clean, fresh, and full of life.',
      ],
      realFriendTitle: 'Meet a real green frog!',
      realFriendCaption: 'Frogs love clean, quiet ponds where they sing soft songs after the rain.',
      compassionLessons: [
        {
          id: 'hoppy-pond-care',
          prompt:
            'Hoppy says: frogs breathe and drink through their delicate skin! How can we keep frog ponds wonderful?',
          optionA: {
            label: 'Keep soapy water out',
            icon: 'water',
            praise: 'Smart pond friend!',
            explanation:
              'Keeping soap and litter away from streams helps frogs stay comfy and healthy.',
          },
          optionB: {
            label: 'Watch tadpoles gently',
            icon: 'pets',
            praise: 'Kind scientist!',
            explanation:
              'Watching tadpoles quietly from the edge lets them grow up in their cozy water home.',
          },
        },
        {
          id: 'hoppy-rainy-sidewalk',
          prompt:
            'After rain, a little frog sits calmly near the garden path. What is a kind thing to do?',
          optionA: {
            label: 'Step carefully around it',
            icon: 'calm',
            praise: 'Gentle footsteps!',
            explanation:
              'Stepping gently around tiny garden visitors lets them travel safely to their pond.',
          },
          optionB: {
            label: 'Leave a leafy puddle',
            icon: 'forest',
            praise: 'Thoughtful buddy!',
            explanation:
              'Cool leafy shade keeps frog skin moist while the sun shines.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: false,
    },
  },

  gaju: {
    id: 'gaju',
    name: 'Gaju',
    species: 'Baby Elephant',
    role: 'Memory & Spaced-Repetition Guide',
    palette: {
      primary: buddyClayColors.gaju.primary,
      secondary: buddyClayColors.gaju.innerEar,
      accent: buddyClayColors.gaju.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerGaju',
    fallbackSticker: STITCH_IMAGES.stickerGaju,
    scale: 1.02,
    cameraOrbitRadius: 4.35,
    animations: {
      idle: { clip: 'idle_ear_flap_trunk_sway', loop: true, speed: 0.9 },
      tap_react: { clip: 'tap_happy_trunk_curl', loop: false, speed: 1.0 },
      hint: { clip: 'hint_trunk_point', loop: false, speed: 0.9 },
      victory: { clip: 'victory_trunk_raise_mist', loop: false, speed: 1.0 },
      sleepy_calm: { clip: 'sleepy_gentle_ear_rest', loop: true, speed: 0.65 },
    },
    voice: {
      ttsRate: 0.87,
      ttsPitch: 0.95,
      greeting: "Hello friend! I'm Gaju! Let us remember fun things together.",
      greetingShort: "Hi! I'm Gaju.",
      encouragement: [
        'Revisiting a memory helps it grow strong like a banyan tree!',
        'Take all the time you need—I will hold the memory right here.',
        'Wonderful remembering! My big ears are cheering for you!',
      ],
      careThankYou: 'Thank you for caring for me! That felt like a cool breezy trunk hug.',
      zoneLines: {
        head: 'Toot-toot! Thank you for the gentle elephant pats.',
        ears: 'Flap-flap! My big breezy ears fan cool air for you!',
        belly: 'Rumble-giggle! My plump tummy loves soft tickles!',
        paws: 'Stomp-stomp! Happy elephant feet doing a jig!',
        tail: 'Swish! My little tufted tail is wagging with joy!',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['memory', 'spaced repetition', 'kindness'],
      animalFacts: [
        'Elephants remember old friends and peaceful water paths for many, many years!',
        'Baby elephants hold onto their mother’s tail with their trunk while strolling together.',
        'An elephant’s big ears gently fan cool air just like soft leafy umbrellas.',
        'Elephants greet family with happy low rumbles and friendly trunk touches.',
        'Elephants care deeply for one another and help little calves step over muddy banks.',
      ],
      realFriendTitle: 'Meet a real baby elephant!',
      realFriendCaption: 'Elephants walk side by side in loving families and remember friends for life.',
      compassionLessons: [
        {
          id: 'gaju-big-feelings',
          prompt:
            'Gaju says: elephants have big memories and big feelings too! If a friend feels sad, what could you do?',
          optionA: {
            label: 'Sit kindly beside them',
            icon: 'heart',
            praise: 'So loving!',
            explanation:
              'Just like elephants stand close to comfort their family, sitting gently shows you care.',
          },
          optionB: {
            label: 'Offer a calm smile',
            icon: 'child',
            praise: 'Warm-hearted friend!',
            explanation:
              'A kind smile lets both people and pets know they are valued and supported.',
          },
        },
        {
          id: 'gaju-shady-tree',
          prompt:
            'How do elephant families help cool down on warm days?',
          optionA: {
            label: 'Share a cool mud splash',
            icon: 'water',
            praise: 'Playful and smart!',
            explanation:
              'Splashy mud acts like natural sunscreen that keeps elephant skin cozy.',
          },
          optionB: {
            label: 'Rest under big trees',
            icon: 'forest',
            praise: 'Peaceful idea!',
            explanation:
              'Shady trees give big and small animals a comfy spot to relax together.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: true,
    },
  },

  rexy: {
    id: 'rexy',
    name: 'Rexy',
    species: 'Baby Dino',
    role: 'Curiosity & Nature Science Scout',
    palette: {
      primary: buddyClayColors.rexy.primary,
      secondary: buddyClayColors.rexy.cream,
      accent: buddyClayColors.rexy.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerRexy',
    fallbackSticker: STITCH_IMAGES.stickerRexy,
    scale: 1.0,
    cameraOrbitRadius: 4.2,
    animations: {
      idle: { clip: 'idle_tail_wag_chest_bounce', loop: true, speed: 1.0 },
      tap_react: { clip: 'tap_mini_stomp_boing', loop: false, speed: 1.1 },
      hint: { clip: 'hint_curious_tail_perk', loop: false, speed: 1.0 },
      victory: { clip: 'victory_happy_dino_hop', loop: false, speed: 1.1 },
      sleepy_calm: { clip: 'sleepy_cozy_curl', loop: true, speed: 0.65 },
    },
    voice: {
      ttsRate: 0.94,
      ttsPitch: 1.03,
      greeting: "Ooh, hi! I'm Rexy! Want to discover cool patterns in nature?",
      greetingShort: "Ooh, hi! I'm Rexy!",
      encouragement: [
        'Asking "why" is how every great nature scientist begins!',
        'Ooh, neat guess! Let us peek at the clues together.',
        'Stomp-stomp hooray! What a curious discovery!',
      ],
      careThankYou: 'Thank you for caring for me! My coral back plates are wiggling with joy.',
      zoneLines: {
        head: 'Rawr-yay! Dino pats make my coral crest sparkle!',
        ears: 'Boing! I am listening carefully like a curious scout!',
        belly: 'Hee-hee! Gentle tickles on my dino tummy!',
        paws: 'Tiny dino high-five! Tap-tap-tap!',
        tail: 'Wag-wag! My big dino tail loves spinning around!',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['curiosity', 'science', 'colors', 'shapes', 'patterns'],
      animalFacts: [
        'Today’s gentle lizards, turtles, and birds are living cousins of ancient dinosaurs!',
        'Green iguanas love soaking up warm morning sunshine high up on leafy tree branches.',
        'Many reptiles enjoy munching crisp leafy greens, blossoms, and sweet fruit snacks.',
        'Scientists learn about dinosaurs gently by studying footprints and leaf fossils in stone.',
        'Reptiles help gardens stay balanced by resting peacefully among warm sunlit plants.',
      ],
      realFriendTitle: 'Meet a real living cousin!',
      realFriendCaption: 'Calm sunlit iguanas and birds carry on the amazing story of ancient dinosaurs.',
      compassionLessons: [
        {
          id: 'rexy-baby-bird',
          prompt:
            'Rexy the dino says: animals have feelings too! What would you do if you saw a baby bird resting on the grass below its nest?',
          optionA: {
            label: 'Tell a grown-up gently',
            icon: 'family',
            praise: 'So caring!',
            explanation:
              'A grown-up can quietly check if the baby bird is simply practicing its first hops while its parents watch nearby.',
          },
          optionB: {
            label: 'Watch from far away',
            icon: 'calm',
            praise: 'Kind and wise!',
            explanation:
              'Watching peacefully from far away gives the baby bird room for its loving parents to come feed and guide it.',
          },
        },
        {
          id: 'rexy-garden-lizard',
          prompt:
            'If a tiny lizard is basking on a warm garden rock, what helps it feel comfy?',
          optionA: {
            label: 'Let it soak up sunshine',
            icon: 'sun',
            praise: 'Nature friend!',
            explanation:
              'Lizards warm up calmly in the sun to stay energetic and healthy all day.',
          },
          optionB: {
            label: 'Draw it in a notebook',
            icon: 'brush',
            praise: 'Brilliant scout!',
            explanation:
              'Drawing animals kindly lets us remember their cool colors while leaving them undisturbed.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: false,
    },
  },

  coco: {
    id: 'coco',
    name: 'Coco',
    species: 'Peach Bunny',
    role: 'Phonics & Early Reading Buddy',
    palette: {
      primary: buddyClayColors.coco.primary,
      secondary: buddyClayColors.coco.cream,
      accent: buddyClayColors.coco.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerCoco',
    fallbackSticker: STITCH_IMAGES.stickerCoco,
    scale: 1.0,
    cameraOrbitRadius: 4.1,
    animations: {
      idle: { clip: 'idle_nose_wiggle_ear_bounce', loop: true, speed: 1.0 },
      tap_react: { clip: 'tap_soft_ear_perk_hop', loop: false, speed: 1.1 },
      hint: { clip: 'hint_listen_ear_cup', loop: false, speed: 0.95 },
      victory: { clip: 'victory_bunny_twirl_hop', loop: false, speed: 1.1 },
      sleepy_calm: { clip: 'sleepy_floppy_ear_snuggle', loop: true, speed: 0.65 },
    },
    voice: {
      ttsRate: 0.92,
      ttsPitch: 1.09,
      greeting: "Hop-hi! I'm Coco! Let us listen softly to letter sounds together!",
      greetingShort: "Hop-hi! I'm Coco!",
      encouragement: [
        'Listen gently to the first sound—you are right on track!',
        'Every letter sound becomes a friendly word soon!',
        'My floppy ears loved hearing how hard you tried!',
      ],
      careThankYou: 'Thank you for caring for me! My rosy cheeks are glowing extra pink.',
      zoneLines: {
        head: 'Aww, soft bunny pats feel like floating on a cloud!',
        ears: 'Flop-flop! My long bunny ears love gentle tickles!',
        belly: 'Giggle-hop! That tickles my cozy cream tummy!',
        paws: 'Thump-thump! Happy bunny paws ready to bounce!',
        tail: 'Puff-wiggle! My fluffy cotton tail just popped!',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['phonics', 'early reading', 'listening'],
      animalFacts: [
        'Bunnies wiggle their cute pink noses to smell fresh clover and friendly neighbors.',
        'Rabbits turn their long soft ears to listen carefully to every breeze and bird song.',
        'When bunnies feel super happy, they do a joyful little hop called a binky!',
        'Bunnies love munching sweet hay, dandelion leaves, and crisp garden veggies.',
        'Rabbits keep their velvety fur super clean every day using their tiny soft paws.',
      ],
      realFriendTitle: 'Meet a real bunny!',
      realFriendCaption: 'Happy bunnies do tiny joyful hops and listen gently with long soft ears.',
      compassionLessons: [
        {
          id: 'coco-soft-sounds',
          prompt:
            'Coco says: bunnies have sensitive ears that love calm homes! How can we help a bunny feel cozy?',
          optionA: {
            label: 'Speak in soft voices',
            icon: 'speaker',
            praise: 'So gentle!',
            explanation:
              'Gentle voices help bunnies relax comfortably and trust their human friends.',
          },
          optionB: {
            label: 'Move slowly nearby',
            icon: 'calm',
            praise: 'Thoughtful friend!',
            explanation:
              'Slow calm movements make little furry friends feel peaceful and respected.',
          },
        },
        {
          id: 'coco-clover-snacks',
          prompt:
            'Wild bunnies love munching soft green grass in meadows. What can we leave in our yard?',
          optionA: {
            label: 'A sunny patch of clover',
            icon: 'forest',
            praise: 'Garden hero!',
            explanation:
              'Clover and dandelion patches give bunnies and fuzzy bees wholesome treats.',
          },
          optionB: {
            label: 'A dish of clean water',
            icon: 'water',
            praise: 'Kind caretaker!',
            explanation:
              'Fresh water on warm days helps neighborhood bunnies and birds stay hydrated.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: false,
    },
  },

  ollie: {
    id: 'ollie',
    name: 'Ollie',
    species: 'Baby Owl',
    role: 'Logic, Puzzles & Night Sky Guide',
    palette: {
      primary: buddyClayColors.ollie.primary,
      secondary: buddyClayColors.ollie.cream,
      accent: buddyClayColors.ollie.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerOllie',
    fallbackSticker: STITCH_IMAGES.stickerOllie,
    scale: 1.0,
    cameraOrbitRadius: 4.15,
    animations: {
      idle: { clip: 'idle_wise_blink_wing_flutter', loop: true, speed: 0.88 },
      tap_react: { clip: 'tap_adjust_golden_glasses', loop: false, speed: 0.95 },
      hint: { clip: 'hint_glasses_glow_tilt', loop: false, speed: 0.9 },
      victory: { clip: 'victory_wing_flap_celebrate', loop: false, speed: 1.0 },
      sleepy_calm: { clip: 'sleepy_starry_perch', loop: true, speed: 0.6 },
    },
    voice: {
      ttsRate: 0.86,
      ttsPitch: 0.98,
      greeting: "Hoo-hoo, welcome! I'm Ollie. Let us notice clever clues together.",
      greetingShort: "Hoo-hoo! I'm Ollie.",
      encouragement: [
        'Good eyes notice patterns slowly and calmly.',
        'Every puzzle loves a curious pause to think.',
        'Hoo-hoo, wonderful noticing under the starry sky!',
      ],
      careThankYou: 'Thank you for caring for me. My golden glasses feel extra shiny.',
      zoneLines: {
        head: 'Hoo-hoo, gentle feather pats make my glasses twinkle!',
        ears: 'Perk-perk! My feathered ear tufts say hello!',
        belly: 'Hoo-hee-hee! Tickling my feathery tummy is silly!',
        paws: 'Flap-flap! Happy owl wings and tiny orange toes!',
        tail: 'Fan-swish! Look at my pretty fanned tail feathers!',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['logic', 'puzzles', 'observation', 'night sky'],
      animalFacts: [
        'Owls have silky-soft feathers that let them glide quietly through the moonlit sky.',
        'Many owls can turn their heads gently to look almost all the way behind them!',
        'An owl’s heart-shaped face disc gathers soft moonlight sounds like a tiny cozy cup.',
        'Owls sleep peacefully tucked inside hollow tree branches while the morning sun shines.',
        'Baby owls make cute quiet chirps to let their parents know they are cozy in the nest.',
      ],
      realFriendTitle: 'Meet a real owl!',
      realFriendCaption: 'Owls glide quietly through starry skies with silky feathers and bright eyes.',
      compassionLessons: [
        {
          id: 'ollie-old-trees',
          prompt:
            'Ollie says: owls build cozy nests inside old hollow trees! How can neighborhoods welcome owls?',
          optionA: {
            label: 'Protect tall shade trees',
            icon: 'forest',
            praise: 'Wise protector!',
            explanation:
              'Old tall trees give owls, squirrels, and songbirds cozy places to sleep and raise chicks.',
          },
          optionB: {
            label: 'Dim bright porch lights',
            icon: 'moon',
            praise: 'Starlight friend!',
            explanation:
              'Softer lights at night help owls and fireflies enjoy the gentle dark sky.',
          },
        },
        {
          id: 'ollie-bedtime-hush',
          prompt:
            'When evening comes and owls wake up softly, how can we share the night peacefully?',
          optionA: {
            label: 'Listen for night songs',
            icon: 'music',
            praise: 'Calm observer!',
            explanation:
              'Listening quietly lets us hear owls hooting and crickets humming their lullabies.',
          },
          optionB: {
            label: 'Wave goodnight to the sky',
            icon: 'sparkle',
            praise: 'Sweet dreamer!',
            explanation:
              'Wishing our night-time animal friends a peaceful evening ends the day with kindness.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: true,
    },
  },

  pip: {
    id: 'pip',
    name: 'Pip',
    species: 'Baby Penguin',
    role: 'Tracing & Fine-Motor Guide',
    palette: {
      primary: buddyClayColors.pip.primary,
      secondary: buddyClayColors.pip.belly,
      accent: buddyClayColors.pip.accent,
    },
    modelUrl: null,
    fallbackStickerKey: 'stickerPip',
    fallbackSticker: STITCH_IMAGES.stickerPip,
    scale: 1.0,
    cameraOrbitRadius: 4.1,
    animations: {
      idle: { clip: 'idle_waddle_bowtie_wiggle', loop: true, speed: 1.0 },
      tap_react: { clip: 'tap_flipper_clap', loop: false, speed: 1.15 },
      hint: { clip: 'hint_belly_slide_point', loop: false, speed: 1.0 },
      victory: { clip: 'victory_belly_slide_spin_clap', loop: false, speed: 1.15 },
      sleepy_calm: { clip: 'sleepy_cozy_huddle', loop: true, speed: 0.65 },
    },
    voice: {
      ttsRate: 0.93,
      ttsPitch: 1.06,
      greeting: "Waddle-hi! I'm Pip! Ready to slide along the dots with me?",
      greetingShort: "Waddle-hi! I'm Pip!",
      encouragement: [
        'Smooth little curves make your fingers super strong!',
        'No rush at all—let us waddle along the line slowly.',
        'Flipper high-five! You drew that wonderfully!',
      ],
      careThankYou: 'Thank you for caring for me! My yellow bow tie did a happy wiggle.',
      zoneLines: {
        head: 'Waddle-yay! Thank you for the cozy penguin pats!',
        ears: 'Beep-boop! My bow tie did a tiny happy bounce!',
        belly: 'Hee-hee! My smooth white belly is super ticklish!',
        paws: 'Flipper high-five and happy webbed-foot taps!',
        tail: 'Waddle-swish! Ready for a belly slide spin?',
      },
    },
    pedagogy: {
      ageBand: { min: 2.5, max: 9 },
      teachingFocus: ['tracing', 'fine motor', 'shapes', 'balance'],
      animalFacts: [
        'Penguins love sliding playfully on their smooth white bellies across soft snow!',
        'To stay extra warm in chilly breezes, penguins huddle together in big friendly circles.',
        'Penguin parents take gentle turns keeping their egg warm right on top of their feet.',
        'Penguins are super-fast swimmers who glide gracefully through cool sparkling ocean water.',
        'Every penguin recognizes its own family’s special cheerful voice in a big crowd.',
      ],
      realFriendTitle: 'Meet a real penguin!',
      realFriendCaption: 'Penguins huddle together to stay cozy and slide playfully on soft snow.',
      compassionLessons: [
        {
          id: 'pip-clean-oceans',
          prompt:
            'Pip says: penguins love sparkling clean oceans for swimming! How can families help sea friends?',
          optionA: {
            label: 'Bring reusable water bottles',
            icon: 'water',
            praise: 'Ocean helper!',
            explanation:
              'Using less single-use plastic keeps beaches and cool oceans tidy for penguins and turtles.',
          },
          optionB: {
            label: 'Recycle paper and cans',
            icon: 'refresh',
            praise: 'Planet champion!',
            explanation:
              'Recycling turns old things into new ones so rivers and oceans stay clean.',
          },
        },
        {
          id: 'pip-huddle-team',
          prompt:
            'When cold winds blow, penguins take turns standing in the warm middle of the huddle. What does that teach us?',
          optionA: {
            label: 'Help friends feel included',
            icon: 'heart',
            praise: 'Warm teammate!',
            explanation:
              'Taking turns and sharing warmth helps everyone in a group feel cozy and happy.',
          },
          optionB: {
            label: 'Cheer for our classmates',
            icon: 'star',
            praise: 'Kind leader!',
            explanation:
              'Cheering gently for others makes learning feel playful for the whole circle.',
          },
        },
      ],
    },
    calmFocusOverride: {
      animationSpeedMultiplier: 0.5,
      disableHaptics: true,
      muteChimes: true,
      defaultSleepyIdle: false,
    },
  },
};

export const CHARACTER_LIST: readonly CharacterConfig[] = [
  CHARACTER_CONFIGS.jiggy,
  CHARACTER_CONFIGS.barnaby,
  CHARACTER_CONFIGS.mochi,
  CHARACTER_CONFIGS.surya,
  CHARACTER_CONFIGS.hoppy,
  CHARACTER_CONFIGS.gaju,
  CHARACTER_CONFIGS.rexy,
  CHARACTER_CONFIGS.coco,
  CHARACTER_CONFIGS.ollie,
  CHARACTER_CONFIGS.pip,
] as const;

export function getCharacterConfig(
  id: ExplorerAvatarId | string | undefined,
): CharacterConfig {
  return CHARACTER_CONFIGS[normalizeBuddyId(id)];
}
