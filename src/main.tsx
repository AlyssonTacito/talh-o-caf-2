import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/big-shoulders-stencil';
import '@fontsource-variable/instrument-sans';
import { App } from './App';
import { readPaymentConfig } from './payments/config';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App config={readPaymentConfig(import.meta.env)} />
  </StrictMode>,
);
