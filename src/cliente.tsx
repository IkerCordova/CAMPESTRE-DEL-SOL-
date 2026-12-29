import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/estilo.css';

const raiz = document.getElementById('raiz')!;
if (raiz.firstElementChild) hydrateRoot(raiz, <App />);
else createRoot(raiz).render(<App />);
