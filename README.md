# JignyaKids

**Offline-first, bilingual, privacy-by-design early learning for curious kids ages 2.5–9.**

JignyaKids turns foundational reading, math, logic, and tracing into calm, tactile 3D claymorphic play—guided by **Jiggy** the baby fox and nine explorer friends. Everything runs **100% offline** on the device with **zero login walls, zero ads, zero tracking SDKs, and zero microphone recording**.

---

## Our Mission

Early childhood learning apps shouldn't trade children's attention or privacy for engagement. JignyaKids was built to give families—starting with **English + Kannada (`EN · ಕನ್ನಡ`)** bilingual households—an app that is:

- **Kind to developing brains:** No red "X" fail screens, no punitive countdown timers, no streak-loss resets, and no manipulative "hungry pet" guilt loops.
- **Built for real family privacy:** A child's name, stars, drawings, and learning pace belong strictly on the family's device—never on an ad network or analytics dashboard.
- **Honest and earned:** Every Safe Zone chest, buddy outfit, aura, and sticker is 100% earned through play. Zero loot boxes, zero rewarded ad bait, and zero fake cloud sync claims.
- **Accessible by default:** Big `56dp+` touch targets, WCAG AA color contrast, Calm Focus Mode, dyslexia-friendly spacing, gentle speech pacing, and drag-or-tap motor fallbacks for toddlers.

---

## The Core Idea

1. **Zero-login start:** Open the app and jump straight into 3-tap onboarding (`Language` → `Age Band` → `Buddy & World Theme`), followed by a Verifiable Parental Consent (VPC) choice—defaulting to offline-first control with zero forced accounts.
2. **The Infinite Wonder Trail:** Kids travel along a winding, virtualized S-curve map with two switchable worlds (**Cowboy Canyon** and **Whispering Forest**) and earned **Safe Zones** (every 10 steps up to 100, expanding to every 15 for steps 101–250 and every 25 beyond).
3. **Adaptive Spaced Repetition (SM-2):** Every puzzle quietly feeds an on-device **SuperMemo-2** engine in SQLite. Tricky concepts resurface gently in Gaju's 2-minute **Memory Boost**, and repeated toddler mis-taps on the same round record at most **one** lapse so progress stays fair.
4. **8 Pure-Native Learning Pillars:**
   - **Unified Math Puzzles:** Visual scaffolding (apples, stars, dots, canyon rocks) with both `a + b = ?` and missing-addend `4 + ? = 9` drop zones.
   - **English & Kannada Phonics:** Digraphs (`SH`, `CH`, `TH`, `ST`), missing-letter / Kannada akshara slot puzzles, and runtime offline voice checks.
   - **Skia Finger-Tracing Studio:** Age-banded accuracy tolerances with anti-scribble precision checks, stroke guidance, and undo/clear controls (SVG fallback on web).
   - **Leveled Short Stories:** Bilingual stories with distinct per-page artwork, tap-to-giggle hotspots, karaoke Read-to-Me word highlighting, and a 1-question comprehension check.
   - **Karaoke Rhyme Recitals (Zero-Permission):** Listen & Sing-Along mode with `0.5x | 1x | 1.5x` speech speed control and a tactile tap-rhythm pad—no microphone permission required.
   - **Visual Logic:** `Odd One Out` 2×2 buddy grids and 4-slot pattern completion strips.
   - **Picture Jigsaw & Shadows:** Sliced native image jigsaws (`2×2`, `3×3`, `4×4` with `≥ 56px` tiles) plus buddy silhouette Shadow Match.
   - **Image & Word Flashcards:** Reconstruct fragmented pictures onto a numbered grid and spell English/Kannada words (`BEAR`, `FROG`, `DUCK`) with drag-or-tap tiles.
5. **Earned Rewards & Calm Co-Play:** A 10-buddy **Pet Room** with a 4-tier star wardrobe (Hats `10★`, Outfits `25★`, Auras `50★`, Themes `100★`), Daily Quests with date rollover, Parent-Child Bedtime Co-Play, and printable A4 offline PDF worksheets generated on-device.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework & Routing** | `expo ~58.1.5`, `expo-router ~58.1.2`, `react 19.3.0`, `react-native 0.88.2`, `typescript ~6.0.3` (New Architecture: Fabric + Hermes, CNG) |
| **Local Storage & State** | `react-native-mmkv ^4.3.2` (Nitro v4), `expo-sqlite ~58.0.20` (WAL + foreign keys), `zustand ^5.1.1` |
| **UI, Graphics & Motion** | `@shopify/react-native-skia 2.14.0`, `react-native-reanimated 4.7.1`, `react-native-worklets 0.13.3`, `react-native-gesture-handler ~3.3.0`, `@expo/ui ~58.2.1`, `expo-image ~58.0.19`, `expo-haptics ~58.0.8`, `expo-symbols ~58.0.5` |
| **Typography** | `@expo-google-fonts/fredoka`, `@expo-google-fonts/nunito`, `@expo-google-fonts/dm-mono` |
| **Audio & Speech** | `expo-audio ~58.0.12`, `expo-speech ~58.0.4` (runtime local voice detection for `kn-IN` / regional packs) |
| **Offline Print & Share** | `expo-print ~58.0.9`, `expo-sharing ~58.0.25`, `react-native-view-shot 6.1.1` |
| **Security & Monetization** | `expo-secure-store ~58.0.4`, `react-native-purchases ^12.5.0` (optional Family Pass; runs cleanly in local free mode without API keys) |
| **Testing & Tooling** | `jest ~30.5.2`, `jest-expo ~58.0.18`, `@testing-library/react-native ^14.1.1`, Node 22 `node:test`, Maestro E2E, `eslint ^9` (`eslint-config-expo ~58.0.4`) |

---

## Privacy, Safety & Compliance

Designed from day one for **COPPA 2026**, **India DPDP Act Section 9**, **GDPR-K**, **Apple Kids Category**, and **Google Play Families**:

- **Build-time permission stripping (`app.config.ts`, `plugins/withKidsCompliance.ts`):**
  - Removes `RECORD_AUDIO`, `AD_ID`, `ACCESS_ADSERVICES_*`, location, phone-state, and notification permissions on Android via `tools:node="remove"` and `blockedPermissions`.
  - Strips `NSMicrophoneUsageDescription`, `NSUserTrackingUsageDescription`, `NSLocation*`, `NSFaceIDUsageDescription`, and `SKAdNetworkItems` on iOS.
  - Disables Android cloud backup and device-to-device data transfer via `data_extraction_rules.xml`.
- **Zero tracking / ad SDKs:** No Firebase, Crashlytics, AdMob, AppsFlyer, Adjust, Mixpanel, Segment, or Meta SDKs.
- **Runtime Parental Gate:** Randomized multiplication challenge (`[7,8,9,11,12,13] × [6,7,8,9,11,12]`) with a 20-second cooldown after 3 wrong tries, guarding Parent Dashboard, Consent, Add Sibling, Share Hub, Bilingual Bridge, and Bedtime unlock.
- **Unbundled Opt-In Consent & Data Rights:** All consent flags default to `false`. Parents can export local JSON progress, delete an individual sibling, or wipe all local child data in one tap.
- **Persistent Bedtime Curfew:** Native full-screen modal with Android hardware-back lock, foreground `AppState` re-checks, and immediate audio stop.

---

## Design System & Accessibility

- **Locked WCAG AA palette (`src/theme/tokens.ts`):** Warm Cream (`#FFF9F0`), Sunshine Yellow (`#FFD000`), Leaf Green (`#2ECC71`), Coral Orange (`#FF6B4A`), WCAG-tuned Sky (`#1B76AD`), Magic Purple (`#8B42D1`), and Deep Navy Charcoal (`#1E293B`)—zero pure black (`#000000`) and zero hardcoded hex literals outside `src/theme/`.
- **Calm Focus Mode (`calmPalette`):** Softens every surface and accent, disables bounce/splash intensity, and honors OS Reduce Motion.
- **Ergonomics:** Every primary button and interactive activity tile targets `≥ 56dp`, with `maxFontSizeMultiplier` caps to prevent overflow.
- **10 Explorer Buddies (`src/constants/buddies.ts` & `src/characters/characterConfig.ts`):** Jiggy, Barnaby, Mochi, Surya, Hoppy, Gaju, Rexy, Coco, Ollie, and Pip—with 3D claymorphic stickers, procedural claymorphic 3D meshes (auto-swapping to GLB when `modelUrl` is provided), real-world animal facts, Kindness Quests, and 10 bundled `800×800` wildlife photos (`assets/images/real-animals/{id}.jpg`).

---

## 3D Character & Animal Compassion Architecture

- **Strict Single-Canvas Mounting:** Live 3D `<BuddyCanvas>` (`@react-three/fiber/native` + `expo-gl` on native, `@react-three/fiber` on web) mounts **only** in `src/app/(tabs)/pet-room.tsx` (paused/unmounted on blur) and dev-only `src/app/(dev)/character-showcase.tsx`. All other screens (including `victory.tsx`) render the lightweight Reanimated `<BuddyLottieFallback />`. Enforced continuously by `__tests__/characters.test.ts`.
- **Procedural → GLB Auto-Swap:** Procedural claymorphic meshes (`src/characters/buildProceduralMesh.ts`) are gated behind `__DEV__ || EXPO_PUBLIC_USE_PROCEDURAL=true`. Setting `config.modelUrl` on any character automatically loads its rigged GLB via `useGLTF` + `useAnimations` (`0.3s` crossfade, zero CDN Draco WASM fetch so Airplane Mode stays 100% offline).
- **GLB Asset Budget:** Each bundled `.glb` must be `≤ 5 MB` and `≤ 30,000` triangles. Optimize offline (e.g., `gltf-transform optimize input.glb output.glb --texture-compress webp` without external WASM Draco). Adding a new character means adding tokens in `src/theme/buddyColors.ts`, config in `src/characters/characterConfig.ts`, a mesh builder in `src/characters/buildProceduralMesh.ts`, and an `800×800` (`≤ 150 KB`) wildlife photo in `assets/images/real-animals/{id}.jpg`.
- **Compassion Mechanics:** 5 zero-harm animal facts per buddy, a `10★` **"Real Friend"** wildlife photo reveal, dual-positive **Kindness Quests** every 3rd lesson (both choices celebrated calmly, zero red wrong states), a nurturing **"Care"** button in Pet Room, and a narrative **"Kindness Journey"** card in Parent Dashboard.

---

## Project Structure

```text
src/
├── app/
│   ├── (tabs)/            # Wonder Trail map, 4-tier Pet Room, Daily Quests
│   ├── game/              # All 8 learning pillars + Co-Play & Victory
│   ├── parent/            # Consent, Dashboard, Offline Status, Share Hub
│   ├── settings/          # Bilingual Bridge & Calm Focus Mode controls
│   ├── onboarding.tsx     # 3-tap language, age band, world & buddy setup
│   └── profile-switcher.tsx
├── components/            # ClayButton, ParentalGate, BedtimeOverlay, TracingCanvas, etc.
├── constants/             # Buddy bible, 4-tier wardrobe, Stitch image registry
├── db/                    # Local MMKV v4 + SQLite WAL persistence (with web fallbacks)
├── engine/                # SM-2 SRS engine, procedural generators, infinite world trail
├── services/              # Offline-aware TTS audio, RevenueCat wrapper, ads guard
├── store/                 # Zustand store with per-child isolated progress
├── theme/                 # DESIGN.md tokens, calmPalette, Cowboy/Forest world themes
└── utils/                 # Printable A4 PDF worksheet generator & safe external links
plugins/
└── withKidsCompliance.ts  # COPPA/DPDP Android Manifest & iOS Info.plist hardening
__tests__/                 # Jest 30 fuzz, SM-2, compliance & RNTL component suites
.maestro/                  # Maestro E2E flows (onboarding, 8 pillars, persistence)
```

---

## Getting Started

```bash
npm install
npx expo start
```

> **Note:** Native builds use Expo CNG (`expo-dev-client`, Skia, MMKV, SQLite). Configure `ios/` and `android/` through `app.config.ts` and config plugins—never edit generated native directories by hand.

### Scripts

```bash
npm run typecheck           # TypeScript strict check (tsc --noEmit)
npm run lint                # ESLint (eslint-config-expo)
npm test                    # Node 22 engine unit tests (17 tests)
npm run test:jest           # Jest 30 + RNTL unit, fuzz, compliance & UI tests (14 tests)
npm run export:web          # Static web build to dist/
npm run prebuild:apple-kids # CNG prebuild with APP_STORE_TARGET=APPLE_KIDS
```

---

## Automated QA Suite

- **10,000-Iteration Procedural Fuzzing (`__tests__/proceduralFuzz.test.ts`):** Deterministically tests all age bands, domains, and `en`/`kn` locales for solvability, non-negative values, unique options, zero unreplaced template tokens, and kid-safe copy.
- **SM-2 Regression (`__tests__/srsEngine.test.ts`):** Verifies interval progression, `EF >= 1.3`, `NaN` recovery, and single-lapse-per-round protection against frantic mis-taps.
- **Compliance & Token Guard (`__tests__/complianceGuard.test.ts`):** Asserts stripped mic/ad permissions, zero tracking dependencies, and zero hardcoded `#RRGGBB` hex literals outside `src/theme/`.
- **Component & Ergonomics Tests (`__tests__/components/`):** Verifies `ParentalGate`'s 3-strike 20-second cooldown lock/unlock and enforces `≥ 56px` touch targets plus softened Calm Focus tokens.
- **Maestro E2E Flows (`.maestro/`):** Covers onboarding/gate cooldown, bilingual toggle across all 8 activity pillars, and offline force-quit persistence with Android back-button lock checking:

```bash
maestro test .maestro/
```
