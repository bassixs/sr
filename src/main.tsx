import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/inter'; // локальный вариативный Inter (кириллица + латиница, без внешних запросов)
import App from './App';
import './styles.css';

const rootElement = document.getElementById('root')!;
const initialDateKey = rootElement.dataset.buildDate || undefined;

if (rootElement.hasChildNodes()) {
  ReactDOM.hydrateRoot(
    rootElement,
    <React.StrictMode>
      <App initialDateKey={initialDateKey} />
    </React.StrictMode>,
  );
} else {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
