import React from 'react';
import { createRoot } from 'react-dom/client';
import Celebration from './Celebration.jsx';
import './styles.css';

// The celebration is the app's only page; deep links such as /dashboard use the same SPA shell.
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Celebration />
  </React.StrictMode>,
);
