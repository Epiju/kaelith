import { render } from 'preact';
import '@fontsource/pixelify-sans/500.css';
import '@fontsource/pixelify-sans/600.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/600.css';
import '@fontsource/im-fell-french-canon/400.css';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/600.css';
import '@fontsource/newsreader/400-italic.css';
import '@fontsource/shantell-sans/500.css';
import '@fontsource/kalam/400.css';
import '@fontsource/kalam/700.css';
import '@fontsource/bagel-fat-one/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/900.css';
import './styles/app.css';
import './styles/game.css';
import './styles/dusk.css';
import { App } from './app.tsx';
import { installUnlock } from './audio/sound.ts';

installUnlock();
// iOS only shows :active styles (the keys sinking) when a touch listener exists
document.addEventListener('touchstart', () => {}, { passive: true });

render(<App />, document.getElementById('app')!);
