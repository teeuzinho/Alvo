import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { unpack } from './domain/calendar';
import { AgendaPage } from './features/notify';
import './ui/styles.css';

const entry = location.hash.startsWith('#agenda=') ? unpack(location.hash) : null;
createRoot(document.getElementById('root')!).render(entry ? <AgendaPage e={entry} /> : <App />);
