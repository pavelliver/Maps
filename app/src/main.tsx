import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './theme.css';
import './home/pages.css';
createRoot(document.getElementById('app')!).render(<App />);
