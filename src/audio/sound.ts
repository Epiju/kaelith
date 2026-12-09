/**
 * Everything audio, from one place: the engine (prefs, unlock), the effects, and the music director.
 * See engine.ts, sfx.ts and music.ts.
 */
export { audioReady, audioWaiting, getPrefs, installUnlock, onSoundChange, setPrefs, setSound, soundOn, unlock, type Prefs, type VoiceMode } from './engine.ts';
export { sfx } from './sfx.ts';
export { music, setVoicing, useMusic, TITLE_BAR_S, TITLE_INTRO_S, type Inst, type TrackId, type Voicing } from './music.ts';
