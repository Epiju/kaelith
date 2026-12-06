import { useEffect, useState } from 'preact/hooks';
import { ISLANDS } from './data.ts';
import { loadSave, resetSave, withIsland, writeSave, type Save } from './engine/progress.ts';
import { Intro } from './ui/Intro.tsx';
import { MapScreen } from './ui/MapScreen.tsx';
import { PuzzleScreen } from './ui/PuzzleScreen.tsx';
import { Finale } from './ui/Finale.tsx';

/** Views live in the hash (#carte, #tapis, #perles, #grimoire, #fin) so the back button works. */
type View = 'intro' | 'carte' | 'fin' | string;

const ATELIER = 'atelier';

function readView(): View {
  const h = location.hash.replace('#', '');
  return h === ATELIER ? 'carte' : h || 'intro';
}

export function App() {
  const [save, setSave] = useState<Save>(() => loadSave());
  const [view, setView] = useState<View>(readView);
  // #atelier opens every island (for testing); it lasts until the tab is closed
  const [atelier, setAtelier] = useState(() => location.hash === `#${ATELIER}` || sessionStorageGet('atelier'));

  useEffect(() => {
    const onHash = () => {
      if (location.hash === `#${ATELIER}`) {
        sessionStorageSet('atelier');
        setAtelier(true);
        history.replaceState(null, '', '#carte');
      }
      setView(readView());
    };
    onHash();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (v: View) => {
    if (v === 'intro') history.pushState(null, '', location.pathname + location.search);
    else location.hash = v;
    setView(v);
    window.scrollTo(0, 0);
  };

  const done = (i: number) => !!save.islands[ISLANDS[i]!.id]?.doneAt;
  const unlocked = (i: number) => atelier || i === 0 || done(i - 1);
  const allDone = atelier || ISLANDS.every((_, i) => done(i));

  const idx = ISLANDS.findIndex((x) => x.id === view);
  if (idx >= 0 && unlocked(idx)) {
    const island = ISLANDS[idx]!;
    const next = ISLANDS[idx + 1];
    return (
      <PuzzleScreen
        key={island.id}
        island={island}
        saved={save.islands[island.id]}
        onSave={(st, d) =>
          setSave((s) => {
            const n = withIsland(s, island.id, st, d);
            writeSave(n);
            return n;
          })
        }
        onBack={() => go('carte')}
        onNext={() => go(next ? 'carte' : 'fin')}
        nextLabel={next ? `Cap sur ${next.name}` : 'Ouvrir le grimoire'}
      />
    );
  }
  if (view === 'fin' && allDone) return <Finale onBack={() => go('carte')} />;
  if (view === 'carte' || idx >= 0 || view === 'fin') {
    return (
      <MapScreen
        islands={ISLANDS}
        save={save}
        unlocked={unlocked}
        allDone={allDone}
        atelier={atelier}
        onOpen={(id) => go(id)}
        onFinale={() => go('fin')}
        onReset={() => setSave(resetSave())}
      />
    );
  }
  const started = Object.values(save.islands).some((x) => x.entries.some(Boolean));
  return <Intro started={started} onStart={() => go('carte')} />;
}

function sessionStorageGet(k: string) {
  try {
    return sessionStorage.getItem(`kaelith:${k}`) === '1';
  } catch {
    return false;
  }
}
function sessionStorageSet(k: string) {
  try {
    sessionStorage.setItem(`kaelith:${k}`, '1');
  } catch {
    /* ignore */
  }
}
