import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortfolioProvider } from './context/PortfolioContext';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <PortfolioProvider>
        <App />
        {import.meta.env.PROD && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </PortfolioProvider>
    </ErrorBoundary>
  </StrictMode>
);
