// GUARDRAIL — single source of truth for every generated image in this project.
//
// Three tracks. Do not blend them, and do not add a fourth without updating this file
// (and the relevant script(s)) deliberately, not as a side effect of some other change:
//
// 1. CHARACTER track — the 8 mascots (momo/sora/hana/koko/yui/toki/mitsu/kazu) and any
//    future mascot. Cute 3D chibi style, exactly matching the 8 that already exist. See
//    generate-character-portraits.mjs.
//
// 2. EVERYTHING ELSE (realistic) track — word-bank flashcards, and any future asset that
//    teaches a child what a real thing actually looks like (an object to count, an icon
//    for a new category, etc) — recognizing the object correctly is the whole point, so
//    accuracy beats cuteness here. Concretely: no anthropomorphizing (an apple should not
//    have a face or eyes), no anatomically wrong proportions (a giraffe needs its actual
//    long neck), no stylization that could teach a wrong mental model of the real object.
//    See generate-word-images.mjs and REALISTIC_STYLE_GUARDRAIL below.
//
// 3. DECORATION track — celebratory/UI reward graphics that aren't teaching content and
//    aren't a character (a medal, a star, a sparkle for the results-screen reward burst).
//    Neither of the above rules applies: not realism (nobody needs to learn what a real
//    trophy looks like), not the character template (no face/eyes/proportions rules). Cute,
//    glossy, polished 3D-rendered objects matching the app's overall warm aesthetic. See
//    generate-reward-images.mjs and DECORATION_STYLE_GUARDRAIL below.
//
// 4. SCENE track — まちがいさがし (spot-the-difference) scenes: one picture starring two of the
//    mascots in their own polished pastel 3D style, with ten clearly separated things around
//    them that can be repainted one by one. Made by hand in the web version of Gemini, so no
//    script here writes its prompts; see build-spot-pictures.py for how a pair is made.
//
// Model policy (docs/architecture.md, ADR "画像生成のモデル"): the Gemini API is used for
// CHARACTER DESIGN ONLY — the mascots are the face of the app and the local models can't
// reach that quality. Pictures WITH the mascots (closed-eye portraits, まちがいさがし scenes)
// are made by hand in the web version of Gemini, within its free allowance, and cut by
// build-blink-portraits.py / build-spot-pictures.py. Every other track (word flashcards,
// decorations) is generated on-device with the SDXL-family scripts (*-local.py), which cost
// nothing per image. The Gemini API versions of the non-character scripts are kept only as
// a record of how the existing assets were first made and refuse to run — see
// assertGeminiAllowed below.
//
// CHARACTER_MODEL must always resolve to a model that (a) is currently generally available
// and (b) has no publicly announced EOS/shutdown date — check
// https://ai.google.dev/gemini-api/docs/models before changing it.

export const CHARACTER_MODEL = process.env.GEMINI_CHARACTER_MODEL ?? 'gemini-3.1-flash-image'
export const NON_CHARACTER_MODEL = process.env.GEMINI_IMAGE_MODEL ?? 'gemini-3.1-flash-lite-image'

/** Stops a Gemini script for any track other than character design (see the model policy
 * above). Called first thing in each Gemini script's main(). */
export function assertGeminiAllowed(track, localAlternative) {
  if (track === 'character') return
  console.error(
    `Gemini image generation is reserved for character design (docs/architecture.md). ` +
      `The "${track}" track is generated locally instead` +
      (localAlternative ? `: ${localAlternative}` : ' — no local script exists for it yet.'),
  )
  process.exit(1)
}

/** Appended to every non-character image prompt. Keeps the "teach the real thing"
 * requirement from silently drifting per-prompt as new asset types get added. */
export const REALISTIC_STYLE_GUARDRAIL =
  'Accurate natural anatomy, proportions, texture and coloring — true to life, not ' +
  'stylized, not cartoonish, not a toy, not 3D-animated, not an illustration. Do not ' +
  'anthropomorphize: no faces, eyes, or expressions added to objects that do not have ' +
  'them in reality (e.g. no eyes on an apple). Do not alter real anatomy for cuteness ' +
  '(e.g. a giraffe keeps its real long neck, not a shortened one). No text, no letters, ' +
  'no watermark, no logos.'

/** Appended to every reward-decoration prompt (see generate-reward-images.mjs). Distinct
 * from REALISTIC_STYLE_GUARDRAIL on purpose — these are celebratory UI accents, not
 * teaching content, so the polished-toy look that would be wrong for a flashcard is exactly
 * right here. */
export const DECORATION_STYLE_GUARDRAIL =
  'Polished 3D-rendered object, extremely glossy and premium, warm bright pastel colors ' +
  'matching a cute children\'s app aesthetic, soft studio lighting from the upper front ' +
  'with bright specular highlights and jewel-like shine, smooth rounded stylized shapes, ' +
  'high-quality 3D animation rendering — like a premium mobile game reward icon. Avoid: ' +
  'realistic textures, dark shadows, muted colors, any face, eyes, or character. No text, ' +
  'no letters, no watermark, no logos.'
