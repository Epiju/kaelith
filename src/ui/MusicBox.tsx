import { useEffect, useState } from 'preact/hooks';
import { bandFor } from '../audio/bands.ts';
import { getPrefs, music, onSoundChange, setPrefs, setVoicing, type TrackId } from '../audio/sound.ts';
import { ISLANDS, type ThemeId } from '../data.ts';

interface Song {
  name: string;
  track: TrackId;
  band?: ThemeId;
}

const SONGS: Song[] = [
  { name: 'La ballade de la taverne', track: 'tavern' },
  { name: 'Les Kawaii Wizards', track: 'title' },
  { name: 'La berceuse du parchemin', track: 'lullaby' },
  ...ISLANDS.map(({ id, name }) => ({ name, band: id, track: 'tavern' as const })),
];

export function MusicBox({ encore }: { encore: boolean }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [enabled, setEnabled] = useState(getPrefs().music);
  useEffect(() => onSoundChange(p => setEnabled(p.music)), []);
  useEffect(() => {
    const song = encore ? SONGS[0]! : SONGS[index]!;
    setVoicing(song.band ? bandFor(song.band, 1, 1) : null);
    music(playing || encore ? song.track : null, { intro: true, restart: true });
    return () => {
      setVoicing(null);
      music(null);
    };
  }, [index, playing, encore]);
  const move = (step: number) => setIndex(i => (i + step + SONGS.length) % SONGS.length);
  return (
    <section class="music-box" aria-label="Boîte à musique">
      <label>Boîte à musique
        <select value={index} onChange={e => setIndex(Number(e.currentTarget.value))}>
          {SONGS.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
        </select>
      </label>
      <div>
        <button type="button" aria-label="Morceau précédent" onClick={() => move(-1)}>‹</button>
        <button type="button" class="music-play" aria-pressed={playing && enabled} onClick={() => {
          if (!enabled) setPrefs({ music: true });
          setPlaying(!enabled || !playing);
        }}>
          {!enabled ? 'Activer la musique' : playing ? 'Arrêter' : 'Écouter'}
        </button>
        <button type="button" aria-label="Morceau suivant" onClick={() => move(1)}>›</button>
      </div>
    </section>
  );
}
