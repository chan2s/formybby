import React from 'react';
import { createRoot } from 'react-dom/client';
import Celebration from './Celebration.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Celebration />
  </React.StrictMode>,
);
