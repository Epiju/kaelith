import { render } from 'preact';
import '@fontsource/pixelify-sans/500.css';
import '@fontsource/pixelify-sans/600.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/500.css';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/400-italic.css';
import './lab.css';
import { Lab } from './Lab.tsx';

render(<Lab />, document.getElementById('lab')!);
