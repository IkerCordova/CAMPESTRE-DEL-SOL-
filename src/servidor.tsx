import { renderToString } from 'react-dom/server';
import { App } from './ui/App';
export { negocio, urlMapa } from './lib/negocio';
export const html = () => renderToString(<App />);
