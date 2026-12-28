import { expect, it } from 'vitest'
import { characterThemes, VOICE_CREDITS } from '../characterThemes'

it('credits every voice in use once, as its terms ask', () => {
  const { shapes: _hidden, ...used } = characterThemes
  const names = new Set(Object.values(used).flatMap((theme) => theme.voiceProfile.voicevoxSpeaker?.name ?? []))
  expect(VOICE_CREDITS).toHaveLength(names.size + 1)
  expect(VOICE_CREDITS).toContain('ElevenLabs（elevenlabs.io）')
  expect(VOICE_CREDITS).toContain('VOICEVOX:四国めたん')
  // This one asks for the voice actor's name as well.
  expect(VOICE_CREDITS).toContain('VOICEVOX:もち子(cv 明日葉よもぎ)')
  expect(VOICE_CREDITS.join()).not.toContain('もち子さん')
})
