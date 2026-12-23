# JignyaKids — Pending Items & Future Upgrades

> Tracked backlog for upcoming audio, 3D asset, and release-readiness work.

---

## 1. Natural Human Audio, Pre-Baked Voice Pack & Organic SFX

**Goal:** Replace robotic/machine-sounding speech with warm, expressive, human-quality character voices and real non-verbal sound effects while keeping JignyaKids **100% offline, zero-latency, and COPPA/DPDP-safe**.

### Current State & Root Cause
- **Zero bundled audio clips:** Every spoken prompt, story page, rhyme, and buddy reaction currently calls raw OS TTS (`Speech.speak` in `src/services/audio.ts`).
- **Default compact OS voices:** `detectVoiceAvailability()` checks language prefixes only and does **not** select `VoiceQuality.Enhanced` neural voices from `Speech.getAvailableVoicesAsync()`.
- **Pitch-shifting artifacts:** Per-character `ttsPitch` overrides (`0.90`–`1.16` in `src/characters/characterConfig.ts`) run through OS DSP pitch stretching, producing a metallic/robotic tone (especially on Android Emulator AOSP TTS).
- **Literal sound-effect reading:** Expressive cues like `"Yaaawn…"`, `"Hehe"`, and `"Nom nom"` are spelled/read literally by TTS instead of playing real yawns, giggles, and munches.

### Recommended Architecture (Offline & Privacy-Safe)
- **Pre-baked `.m4a` voice pack:** Bundle compact AAC/M4A voice clips (`assets/audio/voices/{buddyId}/{lineKey}.m4a`) for recurring greetings, zone reactions, encouragement lines, Kindness Quests, animal facts, and storybook/rhyme narrations. Play them offline via `playBundledClipOrSpeak()` (`expo-audio`, already scaffolded in `src/services/audio.ts`).
- **Organic non-verbal SFX library:** Add real foley/SFX (`assets/audio/sfx/`) for:
  - Cozy yawns & soft sleeping sighs (Nap Mode)
  - Playful giggles (belly tickle / head pat)
  - Berry munches / crunch (Snack / treat)
  - Gentle pat & hop thuds
  - Soft celebratory chimes (automatically muted in Calm Focus Mode)
- **Voice-source options (decide before building):**
  - [ ] **Build-time neural TTS script** — generate clips offline into `assets/audio/` using a local neural engine (e.g., Kokoro) or a cloud studio API at build time (ElevenLabs, OpenAI Audio API, or Google Cloud Chirp 3 HD) with zero runtime API calls or keys in the app bundle.
  - [ ] **Human voice-actor recording kit** — produce a recording script sheet + clip manifest so real human recordings can drop directly into `assets/audio/voices/{buddyId}/{lineKey}.m4a`.
- **Smart on-device TTS fallback (for dynamic text only):** For dynamic strings (child names, infinite generated math numbers), upgrade `src/services/audio.ts` to:
  - Prefer `VoiceQuality.Enhanced` voices returned by `Speech.getAvailableVoicesAsync()`.
  - Keep `pitch` close to `1.0` to avoid robotic phase-vocoder artifacts.
  - Preserve bilingual offline routing (`en-IN`, `kn-IN`, `hi-IN`, `ta-IN`, `te-IN`, `es-ES`).

### Implementation Checklist
- [ ] Choose voice source (human recordings vs. build-time neural voice pack).
- [ ] Create `assets/audio/sfx/` with cozy yawns, giggles, munches, pats, and Calm-safe chimes.
- [ ] Create `assets/audio/voices/{buddyId}/` manifest & loader mapped to `playBundledClipOrSpeak()`.
- [ ] Upgrade `src/services/audio.ts` fallback to prefer `VoiceQuality.Enhanced` and normalize pitch near `1.0`.
- [ ] Wire `pet-room.tsx` (`Nap`, `Pet`, `Tickle`, `Snack`, `Spin`) and `BuddyStage.tsx` to trigger SFX + voice clip before falling back to TTS.
- [ ] Extend `scripts/validate-assets.js` to enforce audio format/size budgets (e.g., mono `.m4a`, capped total pack size).

---

## 2. Other Pending & Release-Time Items

- [ ] **Optional rigged `.glb` 3D character models:** Auto-swap is ready when `config.modelUrl` is set in `src/characters/characterConfig.ts` (`≤ 5 MB`, `≤ 30,000` triangles per GLB, zero external CDN Draco WASM fetch).
- [ ] **RevenueCat production keys:** Configure `EXPO_PUBLIC_REVENUECAT_IOS_KEY` and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` when enabling live Family Pass checkout.
- [ ] **Physical-device Maestro E2E & Indic TTS check:** Run `.maestro/` flows in Airplane Mode and verify offline Indic voice packs (`hi-IN`, `kn-IN`, `ta-IN`, `te-IN`) on physical iOS and Android devices.
- [ ] **Optional Kannada voice selector:** Add a parent-facing picker (`kn-in-x-knc-local` vs. `kn-in-x-knd-local`) inside Bilingual Bridge / Offline Status.
