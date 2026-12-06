import { StitchG } from '../art/Stitched.tsx';
import { BOOK } from '../data.ts';

/** Opening card: the three Kawaii Wizards embroidered in a hoop. */
export function Intro({ started, onStart }: { started: boolean; onStart: () => void }) {
  return (
    <main class="screen intro">
      <svg class="hoop" viewBox="0 0 320 340" role="img" aria-label="Ashaël, Diddy et Jorren brodés dans un tambour">
        <rect x="146" y="2" width="28" height="22" rx="4" class="hoop-screw" />
        <circle cx="160" cy="178" r="150" class="hoop-outer" />
        <circle cx="160" cy="178" r="140" class="hoop-cloth" />
        <circle cx="160" cy="178" r="140" class="hoop-inner" />
        <StitchG name="ashael" s={5} x={44} y={108} />
        <StitchG name="jorren" s={5} x={186} y={108} />
        <StitchG name="diddy" s={3.4} x={126} y={196} />
        <StitchG name="heart" s={3} x={150} y={84} />
        <StitchG name="crystal" s={3} x={60} y={250} />
        <StitchG name="crystal" s={3} x={246} y={250} />
      </svg>
      <div class="intro-text">
        <p class="series">{BOOK.title}</p>
        <h1>
          {BOOK.chapter}
          <span>{BOOK.chapterName}</span>
        </h1>
        <p class="lede">Trois îles, trois grilles. Chaque mot retrouvé ravive un bout de leur histoire.</p>
        <button type="button" class="btn big" onClick={onStart}>
          {started ? 'Reprendre le voyage' : 'Commencer le voyage'}
        </button>
        {BOOK.placeholder && <p class="quiet">Grilles d’exemple, en attendant les vrais mots.</p>}
      </div>
    </main>
  );
}
