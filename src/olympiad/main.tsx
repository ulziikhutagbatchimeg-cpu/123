import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { OlympiadApp } from './OlympiadApp';
import { watchForNewBuild } from '../lib/freshBuild';

// The olympiad page (/123/olympiad/), built from the same code as the Study Hub: it loads the newest build as the hub does
watchForNewBuild();
document.documentElement.dataset.course = 'olympiad';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <OlympiadApp />
  </StrictMode>
);
