import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';
import '@bv/scenario-black-vault/theme.css';
import { Lobby } from './pages/Lobby.tsx';
import { ScenarioEntry } from './pages/ScenarioEntry.tsx';
import { Join } from './pages/Join.tsx';
import { HostPanel } from './pages/HostPanel.tsx';
import { TeamDevice } from './pages/TeamDevice.tsx';
import { BigScreen } from './pages/BigScreen.tsx';
import { NotFound } from './pages/NotFound.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Lobby />} />
        <Route path="/play/:scenarioId" element={<ScenarioEntry />} />
        <Route path="/join" element={<Join />} />
        <Route path="/join/:code" element={<Join />} />
        <Route path="/host/:code" element={<HostPanel />} />
        <Route path="/team/:code" element={<TeamDevice />} />
        <Route path="/screen/:code" element={<BigScreen />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
