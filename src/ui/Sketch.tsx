/** Ashaël's pencil sketch on the folded scrap behind the credits. */
export function Sketch() {
  return (
    <svg class="sketch" viewBox="0 0 320 210" role="img" aria-label="Dessin d’Ashaël. Diddy, de la mousse plein le museau, entre deux tasses de latté.">
      <g fill="none" stroke="#503f41" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
        <path stroke="#ab7850" opacity=".5" d="M14 158q148-5 293 1M38 177l65 1m120-3 71 2M82 188l21 1m15-1h54" />
        {/* Two hats left on their pegs */}
        <g transform="translate(47 50) rotate(-13)">
          <path fill="#efb840" d="M-25 8Q-14-5-12-29q8 7 27 16l12 20"/>
          <path fill="#e5a529" d="M-37 8Q0-4 36 8q18 7-18 9-50 4-55-9Z"/>
          <path d="m-5-14 4 5 6-1-4 5 3 5" stroke="#fff5ce"/>
        </g>
        <g transform="translate(268 52) rotate(13)">
          <path fill="#43968b" d="M-23 6Q-8-2 11-27Q8-6 23 6"/>
          <path fill="#318077" d="M-31 6Q2-1 32 6q9 9-31 10Q-42 15-31 6Z"/>
          <path d="M-12 1q6-6 17-6" stroke="#fff5ce"/>
        </g>
        {/* A curled tail, ears, cheeks and a white moustache */}
        <path fill="#d98142" d="M197 152q50-24 24-49-14-11-14 7 11-7 7 6-11 12-22 5"/>
        <path fill="#e29454" d="M100 91Q95 56 106 38q4-8 31 16 21-7 45-1 29-28 33-17 7 29 2 57 15 41-57 44-68-3-60-46Z"/>
        <path fill="#edbc9f" stroke="none" d="m110 68 1-19 14 11Zm84-9 14-13 2 22Z"/>
        <path fill="#fff4d7" stroke="none" d="M102 90q10-17 38 2 16-17 36 0 24-20 40-5 9 40-55 47-68-4-59-44Z"/>
        <path d="M120 86q7-10 14-1m48 0q7-11 15 0m-67-15 4 1m51 0 5-2" stroke-width="3.3"/>
        <path fill="#e18d87" d="M150 107q10 39 19 0"/>
        <path fill="#fffdf4" d="M135 101q-4-13 12-10 2-9 12-3 12-7 16 4 17-1 9 11 0 11-14 6-6 4-11-3-9 8-16 2-15 4-8-7Z"/>
        <path fill="#503f41" d="M152 97q8-5 16 0-7 12-16 0Z"/>
        <path fill="#e29454" d="M123 130q-12 12-12 28h93q0-17-11-28-31 15-70 0Z"/>
        <path fill="#fff4d7" d="M113 160q-2-24 22-13 10 5 3 14Zm62 0q-6-22 19-15 14 5 9 16Z"/>
        <path d="m124 157 1 3m5-4 1 4m55-4 1 4m6-4 1 4"/>
        {[0, 1].map(i => (
          <g key={i} transform={i ? 'translate(318 2) scale(-1 1)' : 'translate(1 0)'}>
            <path d="M36 125q-30-13-21 8 4 10 24 11" stroke-width="5"/>
            <path fill={i ? '#83b4ac' : '#f0bb47'} d="M32 118q0 46 33 46 31 2 34-45"/>
            <ellipse cx="65" cy="119" rx="33" ry="8" fill="#ba804e"/>
            <path fill="#fff8e5" stroke="none" d="M65 124q-25-8-9-8l9 2q20-7 0 6"/>
            <path d="M53 105c10-9-10-11 2-22m16 20q6-5 0-12" stroke="#bc8d65"/>
          </g>
        ))}
        <path fill="#d85b57" stroke="none" d="M157 34q-24-12-12-20 6-4 11 5 5-10 12-6 9 7-11 21Z"/>
        <path stroke="#bc8d65" d="m83 84 5 3m-6-17 7 8m139 8 7-7m-5 13 7-2"/>
      </g>
      <text x="238" y="200" fill="#336c67" font-family="Kalam, cursive" font-size="19" transform="rotate(-5 238 200)">Ashaël</text>
    </svg>
  );
}
