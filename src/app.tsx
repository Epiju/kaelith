import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BOOK, ISLANDS } from './data.ts';
import { loadSave, markSeen, readSnapshot, resetSave, saveGrid, SAVE_KEY, wipeAll, withIsland, withStats, writeSave, type Save } from './engine/progress.ts';
import { stopVoice } from './audio/voice.ts';
import { BADGES, freshBadges, MAX_STARS, totalStars } from './game/badges.ts';
import { shareText } from './game/share.ts';
import { applyCode, readCode, travelCode } from './game/passcode.ts';
import { MINI } from './game/mini.ts';
import { fitSaves, fitsGrid } from './engine/regrid.ts';
import { applyWaitingUpdate } from './offline.ts';
import { HowTo } from './ui/HowTo.tsx';
import { MapScreen } from './ui/MapScreen.tsx';
import { PuzzleScreen, type PlayEvent } from './ui/PuzzleScreen.tsx';
import { Souvenirs } from './ui/Souvenirs.tsx';
import { homeRewards } from './scenes/home.ts';
import { Title } from './ui/Title.tsx';
import { Toast, Wipe } from './ui/Toasts.tsx';
import { Prologue } from './ui/Prologue.tsx';
import { Finale } from './ui/Finale.tsx';
import { DELIVERY_PAGE, FINALE, LETTER_PAGE } from './story/text.ts';
import { VoyagePreview } from './ui/VoyagePreview.tsx';

/**
 * Views live in the hash (#lettre, #regles, #souvenirs, #carte, #tapis, #perles, #grimoire, #fin) so the
 * back button works. No hash is the title screen.
 */
type View = 'intro' | 'lettre' | 'regles' | 'souvenirs' | 'carte' | 'fin' | string;

const ATELIER = 'atelier';

function readView(): View {
  const h = location.hash.replace('#', '');
  return h === ATELIER ? 'carte' : h || 'intro';
}

export function App() {
  // (a save made on an older version of a grid is fitted to the grid of today: see engine/regrid.ts)
  const snapshot = useRef<string | null>(null);
  const [save, setSave] = useState<Save>(() => {
    snapshot.current = readSnapshot();
    return fitSaves(loadSave(snapshot.current), ISLANDS);
  });
  const home = useMemo(() => homeRewards(save), [save.islands, save.badges, save.stats?.finale, save.seen]);
  const externalVersion = useRef(0);
  const version = externalVersion.current;
  const [view, setView] = useState<View>(readView);
  // Development only. Ignore stale session flags on a production origin.
  const [atelier, setAtelier] = useState(
    () => import.meta.env.DEV && (location.hash === `#${ATELIER}` || sessionStorageGet('atelier')),
  );
  // the island just finished: the map plays Diddy's journey to the next one
  const [voyage, setVoyage] = useState<number | undefined>(undefined);
  // badges just earned, shown one after the other
  const [toasts, setToasts] = useState<string[]>([]);
  const [titleBusy, setTitleBusy] = useState(false);
  // where the rules lead: back to the menu, or on to the map the first time
  const [afterRules, setAfterRules] = useState<View>('intro');
  const [wipe, setWipe] = useState(0);
  const firstView = useRef(true);
  // a new version of the book is put in place on the map, where nothing is lost by a reload
  useEffect(() => {
    if (view === 'carte') applyWaitingUpdate();
  }, [view]);
  useEffect(() => {
    if (firstView.current) firstView.current = false;
    else setWipe((w) => w + 1);
  }, [view]);

  // A link and a typed code both need confirmation before they change progress.
  const [pending, setPending] = useState<number[] | null>(null);
  const preview = (text: string) => {
    const stars = readCode(text, ISLANDS.length);
    setPending(stars);
    return !!stars;
  };
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3800);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    const onHash = () => {
      const sent = /^#voyage=(.*)$/.exec(location.hash);
      if (sent) {
        let code = '';
        try {
          code = decodeURIComponent(sent[1]!);
        } catch {
          // A truncated escape sequence is an invalid link.
        }
        if (!preview(code)) setNotice('Ce lien de voyage est illisible');
        history.replaceState(null, '', location.pathname + location.search);
      } else setPending(null);
      if (import.meta.env.DEV && location.hash === `#${ATELIER}`) {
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

  // Always read the current value: a queued storage event may already be obsolete.
  // Remount only a changed grid. Mail, badges and other islands must not interrupt a fragment.
  const sync = () => {
    const raw = readSnapshot();
    if (raw === snapshot.current) return false;
    const previous = loadSave(snapshot.current);
    snapshot.current = raw;
    const latest = fitSaves(loadSave(raw), ISLANDS);
    const id = readView();
    const grid = (s: Save) => id === MINI.id ? s.bonus : s.islands[id];
    const changedGrid = JSON.stringify(grid(previous)) !== JSON.stringify(grid(latest));
    if (changedGrid) externalVersion.current++;
    wasDone.current = ISLANDS.map(({ id }) => !!latest.islands[id]?.doneAt);
    setSave(latest);
    return changedGrid;
  };
  useEffect(() => {
    const changed = (e: StorageEvent) => {
      if (e.key === SAVE_KEY || e.key === null) sync();
    };
    window.addEventListener('storage', changed);
    window.addEventListener('pageshow', sync);
    sync();
    return () => {
      window.removeEventListener('storage', changed);
      window.removeEventListener('pageshow', sync);
    };
  }, []);

  const update = (f: (s: Save) => Save) => {
    // A suspended tab can receive input before its storage event is delivered.
    if (sync()) return;
    setSave((s) => {
      const n = f(s);
      if (n !== s) snapshot.current = writeSave(n);
      return n;
    });
  };

  // a badge deserved is a badge given, and announced
  useEffect(() => {
    const fresh = freshBadges(save);
    if (!fresh.length) return;
    const now = new Date().toString();
    update((s) => ({
      ...s,
      badges: {
        ...s.badges,
        ...Object.fromEntries(fresh.map((b) => [b.id, now])),
      },
    }));
    setToasts((t) => [...t, ...fresh.map((b) => b.id)]);
  }, [save]);

  const onEvent = (e: PlayEvent) =>
    e.type === 'gold'
      ? update((s) => markSeen(s, 'gold'))
      : update((s) =>
      withStats(s, (st) => {
        if (e.type === 'wrong') return { wrong: st.wrong + 1 };
        if (e.type === 'hint') return { hints: st.hints + 1 };
        if (e.type === 'secret') return { secrets: (st.secrets ?? 0) + 1 };
        const h = new Date().getHours();
        return {
          words: st.words + 1,
          bestCombo: Math.max(st.bestCombo, e.combo),
          night: st.night || h < 5,
        };
      }),
    );

  const go = (v: View) => {
    // whoever was speaking stops when the page turns
    stopVoice();
    if (v === 'intro') history.pushState(null, '', location.pathname + location.search);
    else location.hash = v;
    setView(v);
    window.scrollTo(0, 0);
  };

  const done = (i: number) => !!save.islands[ISLANDS[i]!.id]?.doneAt;
  const unlocked = (i: number) => atelier || i === 0 || done(i - 1);
  const allDone = atelier || ISLANDS.every((_, i) => done(i));
  const seen = (k: string) => !!save.seen?.includes(k);
  const bookmark = save.finalePage ?? 0;
  const page = bookmark === 'delivery' ? DELIVERY_PAGE : bookmark === FINALE.length ? LETTER_PAGE
    : Number.isInteger(bookmark) && bookmark >= 0 && bookmark < FINALE.length ? bookmark : 0;
  const rememberPage = (i: number) => update((s) => ({
    ...(i === DELIVERY_PAGE ? markSeen(s, 'mail-enfers') : s),
    finalePage: i === DELIVERY_PAGE ? 'delivery' : i === LETTER_PAGE ? FINALE.length : i,
  }));

  // remember which islands were already finished, to notice the moment one is
  const wasDone = useRef(ISLANDS.map((_, i) => done(i)));

  /** A travel code (typed in the options, or brought by a link): the voyage it holds joins this one. */
  const restore = (stars: number[]) => {
    update((s) => applyCode(s, ISLANDS, stars));
    wasDone.current = ISLANDS.map((_, i) => i < stars.length || done(i));
    setPending(null);
    go('carte');
  };

  const toast = toasts[0] && !(view === 'intro' && titleBusy) ? <Toast key={toasts[0]} id={toasts[0]} onDone={() => setToasts((t) => t.slice(1))} /> : null;
  const overlay = (
    <>
      {toast}
      {pending && <VoyagePreview stars={pending} onConfirm={() => restore(pending)} onCancel={() => setPending(null)} />}
      {notice && (
        <div class="toast voyage-notice" role="status">
          <span class="toast-text">
            <span class="toast-kicker">Code de voyage</span>
            <span class="toast-name">{notice}</span>
          </span>
        </div>
      )}
      {wipe > 0 && <Wipe key={wipe} onDone={() => setWipe(0)} />}
    </>
  );
  return (
    <>
      {screen()}
      {overlay}
    </>
  );

  function screen() {
    const idx = ISLANDS.findIndex((x) => x.id === view);
    if (idx >= 0 && unlocked(idx)) {
      const island = ISLANDS[idx]!;
      const next = ISLANDS[idx + 1];
      return (
        <PuzzleScreen
          key={`${island.id}-${version}`}
          island={island}
          saved={save.islands[island.id]}
          seenIntro={seen(island.id)}
          onIntroSeen={() => update((s) => markSeen(s, island.id))}
          onSave={(st, d) => {
            if (version !== externalVersion.current) return;
            if (d && !wasDone.current[idx]) {
              wasDone.current[idx] = true;
              setVoyage(idx);
            }
            update((s) => withIsland(s, island.id, st, d, island.puzzle));
          }}
          onEvent={(e) => {
            if (version === externalVersion.current) onEvent(e);
          }}
          goldSeen={seen('gold')}
          onBack={() => go('carte')}
          onNext={() => go(next ? 'carte' : 'fin')}
          nextLabel={next ? `Cap sur ${next.name}` : 'Lire le chapitre 11'}
          code={travelCode(save, ISLANDS)}
        />
      );
    }
    if (view === 'lettre')
      return (
        <Prologue
          onDone={() => {
            update((s) => markSeen(s, 'prologue'));
            if (seen('howto')) go('carte');
            else (setAfterRules('carte'), go('regles'));
          }}
        />
      );
    if (view === 'regles')
      return (
        <HowTo
          quick={afterRules === 'carte'}
          doneLabel={afterRules === 'carte' ? 'Vers l’archipel' : 'Compris !'}
          onDone={() => {
            update((s) => markSeen(s, 'howto'));
            go(afterRules);
            setAfterRules('intro');
          }}
        />
      );
    const openBonus = () => go(MINI.id);
    if (view === MINI.id && seen('dessin')) {
      const leave = () => go('souvenirs');
      const saved = save.bonus && fitsGrid(MINI.puzzle, save.bonus) ? save.bonus : undefined;
      return (
        <PuzzleScreen key={`mini-${version}`} island={MINI} home={home} saved={saved}
          onSave={(st, done) => {
            if (version !== externalVersion.current) return;
            update(s => ({ ...s, bonus: saveGrid(saved, st, done, MINI.puzzle) }));
          }}
          seenIntro={seen(MINI.id)} onIntroSeen={() => update(s => markSeen(s, MINI.id))}
          onBack={leave} onNext={leave} nextLabel="Retour aux souvenirs" />
      );
    }
    if (view === 'souvenirs' || view === MINI.id)
      return <Souvenirs save={save} home={home} islands={ISLANDS} onBack={() => go('intro')} onBonus={openBonus} />;
    if (view === 'fin' && allDone)
      return (
        <Finale
          pageIndex={page}
          onDiscover={() => update(s => markSeen(s, 'dessin'))}
          onBonus={openBonus}
          onPage={rememberPage}
          onBack={() => go('carte')}
          onEnd={() => update((s) => (s.stats?.finale ? s : withStats(s, () => ({ finale: true }))))}
          share={() => shareText(save, ISLANDS, `Les Aventures des Kawaii Wizards · ${BOOK.chapter}`)}
        />
      );
    if (view === 'carte' || idx >= 0 || view === 'fin') {
      return (
        <MapScreen
          islands={ISLANDS}
          save={save}
          unlocked={unlocked}
          allDone={allDone}
          atelier={atelier}
          voyage={voyage}
          onVoyageDone={() => setVoyage(undefined)}
          onOpen={(id) => go(id)}
          bookmark={page}
          onFinale={(restart) => {
            if (restart) rememberPage(0);
            go('fin');
          }}
          onLetter={() => go('lettre')}
          onMenu={() => go('intro')}
          onSeen={(k) => update((s) => markSeen(s, k))}
        />
      );
    }
    const started = Object.values(save.islands).some((x) => !!x.doneAt || x.entries.some(Boolean));
    return (
      <Title
        home={home}
        started={started}
        code={travelCode(save, ISLANDS)}
        openingSeen={seen('opening')}
        badges={Object.keys(save.badges ?? {}).length}
        badgeTotal={BADGES.length}
        stars={totalStars(save)}
        maxStars={MAX_STARS}
        onPhase={(p) => setTitleBusy(p !== 'menu')}
        onPlay={() => go(seen('prologue') ? 'carte' : 'lettre')}
        onHowTo={() => (setAfterRules('intro'), go('regles'))}
        onSouvenirs={() => go('souvenirs')}
        onLetter={() => go('lettre')}
        onOpeningSeen={() => update((s) => markSeen(s, 'opening'))}
        onPet={() => update((s) => withStats(s, (st) => ({ pets: st.pets + 1 })))}
        onPoke={() => update((s) => withStats(s, (st) => ({ pokes: (st.pokes ?? 0) + 1 })))}
        onReset={() => {
          wasDone.current = ISLANDS.map(() => false);
          update(resetSave);
        }}
        onWipe={() => void wipeAll().then(() => location.reload())}
        onCode={preview}
      />
    );
  }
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
