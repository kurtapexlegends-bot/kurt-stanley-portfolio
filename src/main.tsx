import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortfolioProvider } from './context/PortfolioContext';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <PortfolioProvider>
        <App />
      </PortfolioProvider>
    </ErrorBoundary>
  </StrictMode>
);
