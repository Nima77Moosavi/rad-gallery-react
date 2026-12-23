import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import '@fontsource-variable/estedad/index.css';
import './index.css';
import { FavoritesProvider } from './context/FavoritesContext';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <FavoritesProvider>
        <App />
        </FavoritesProvider>
    </React.StrictMode>
);