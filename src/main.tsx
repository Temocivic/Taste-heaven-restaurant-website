import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { Providers } from './context';
import { applyLang } from './lib/i18n';
import './index.css';

applyLang();

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter useTransitions={false}><Providers><App /></Providers></BrowserRouter></StrictMode>);
