import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { normalizeKey } from '../engine/normalize.ts';
import { currentWord, gotoWord, selectCell, selectWord, toggleDir, type PlayState, type Puzzle } from '../engine/puzzle.ts';
import { useComfort, useKeyRows } from './prefs.ts';

/**
 * A key of the on-screen keyboard: a plain button (for the keyboard and screen readers), with a transparent pad over
 * it that holds a hidden switch. On iPhone, a finger tapping a switch gives a small haptic tick, the only one a web
 * page can get (since iOS 26.5, only from a real tap like this one). The letter is typed on touch-down, at once;
 * the pad reaches into the gaps between keys, so a slightly-off tap still lands, and a bubble shows the letter.
 */
function Key({ wide, label, onPress, children, k }: { wide?: boolean; label?: string; onPress: () => void; children: ComponentChildren; k?: string }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const tick = useComfort('haptics');
  const up = () => wrap.current?.classList.remove('down');
  return (
    <span class={wide ? 'keywrap wide' : 'keywrap'} ref={wrap} data-k={k}>
      <label
        class="hpad"
        aria-hidden="true"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          wrap.current?.classList.add('down');
          onPress();
        }}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
      >
        {tick && <input type="checkbox" class="haptic" {...{ switch: true }} tabIndex={-1} />}
      </label>
      <button type="button" class="key" tabIndex={-1} aria-label={label} onClick={(e) => e.detail === 0 && onPress()}>
        {children}
      </button>
    </span>
  );
}

/** On a computer: every clue at once, across and down; a click goes to the word. The keyboard does the typing. */
function ClueList({ pz, st, current, onPick }: { pz: Puzzle; st: PlayState; current: string; onPick: (id: string) => void }) {
  const list = useRef<HTMLDivElement>(null);
  // keep the clue being played in view
  useEffect(() => {
    list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [current]);
  return (
    <div class="clue-list" ref={list} aria-label="Toutes les définitions">
      {(['across', 'down'] as const).map((dir) => (
        <section key={dir}>
          <h3>{dir === 'across' ? 'Horizontal' : 'Vertical'}</h3>
          <ol>
            {pz.words
              .filter((w) => w.dir === dir)
              .sort((a, b) => a.number - b.number)
              .map((w) => {
                const solved = st.solved.includes(w.id);
                return (
                  <li key={w.id} class={`${w.id === current ? 'on' : ''} ${solved ? 'solved' : ''}`}>
                    <button type="button" onClick={() => onPick(w.id)} aria-current={w.id === current ? 'true' : undefined}>
                      <span class="cl-num">{w.number}</span>
                      <span class="cl-text">
                        {w.clue} <span class="enum">{w.enumeration}</span>
                        {solved && <span class="cl-answer">{w.display}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </div>
  );
}

interface Controls {
  pz: Puzzle;
  act: (change: (state: PlayState) => PlayState) => void;
  type: (key: string) => void;
  erase: () => void;
}

export function usePuzzleKeys({ pz, act, type, erase }: Controls, paused: boolean) {
  // Escape switches between crossword shortcuts and native keyboard navigation.
  const browsing = useRef(false);
  useLayoutEffect(() => {
    if (paused) return;
    const resumeTyping = () => { browsing.current = false; };
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') {
        if (e.repeat) return;
        e.preventDefault();
        browsing.current = !browsing.current;
        const target = browsing.current ? '.puzzle .bar button' : '.puzzle .cursor';
        document.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
        return;
      }
      if (browsing.current) {
        if (!normalizeKey(e.key) && e.key !== 'Backspace') return;
        resumeTyping();
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        erase();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const horiz = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? pz.width : -pz.width;
        act((s) => {
          if ((horiz ? 'across' : 'down') !== s.dir) {
            const t = toggleDir(pz, s);
            if (t !== s) return t;
          }
          let i = s.cursor + step;
          while (i >= 0 && i < pz.cells.length && !pz.cells[i]) {
            if (horiz && Math.floor(i / pz.width) !== Math.floor(s.cursor / pz.width)) return s;
            i += step;
          }
          if (horiz && Math.floor(i / pz.width) !== Math.floor(s.cursor / pz.width)) return s;
          return pz.cells[i] ? selectCell(pz, s, i, 'arrow') : s;
        });
      } else if (e.key === 'Tab') {
        e.preventDefault();
        act((s) => gotoWord(pz, s, e.shiftKey ? -1 : 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        act((s) => toggleDir(pz, s));
      } else {
        const ch = normalizeKey(e.key);
        if (ch) type(ch);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', resumeTyping);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', resumeTyping);
    };
  }, [pz, paused, act, type, erase]);
}

interface KeyboardProps extends Controls {
  st: PlayState;
  physical: boolean;
  desk: boolean;
}

export function PuzzleKeyboard({ pz, act, type, erase, st, physical, desk }: KeyboardProps) {
  const rows = useKeyRows();
  const word = currentWord(pz, st);
  return physical ? (
    <div class="physical-panel">
      <p class="cl-help"><kbd>↔ ↕</kbd> Case · <kbd>Espace</kbd> Sens · <kbd>Tab</kbd> Suite · <kbd>Maj + Tab</kbd> Retour · <kbd>Échap</kbd> Commandes</p>
      {desk && <ClueList pz={pz} st={st} current={word.id} onPick={(id) => act((s) => selectWord(pz, s, id))} />}
    </div>
  ) : (
    <div class="keyboard" role="group" aria-label="Clavier">
      {rows.map((row, r) => (
        <div class="krow" key={row}>
          {r === 2 && (
            <Key wide label="Changer de sens" onPress={() => act((s) => toggleDir(pz, s))}>
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                {st.dir === 'across' ? <path d="M3 11h15M14 7l4 4-4 4" /> : <path d="M11 3v15M7 14l4 4 4-4" />}
              </svg>
            </Key>
          )}
          {[...row].map((k) => (
            <Key key={k} k={k} onPress={() => type(k)}>
              {k}
            </Key>
          ))}
          {r === 2 && (
            <Key wide label="Effacer" onPress={erase}>
              <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true">
                <path d="M8 4h13v14H8l-6-7z M11 8l6 6 M17 8l-6 6" />
              </svg>
            </Key>
          )}
        </div>
      ))}
    </div>
  );
}
