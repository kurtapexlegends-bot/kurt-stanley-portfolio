import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortfolioProvider } from './context/PortfolioContext';
import App from './App';

const LazyTelemetry = import.meta.env.PROD
  ? lazy(() => import('./components/Telemetry').then((m) => ({ default: m.Telemetry })))
  : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <PortfolioProvider>
        <App />
        {LazyTelemetry && (
          <Suspense fallback={null}>
            <LazyTelemetry />
          </Suspense>
        )}
      </PortfolioProvider>
    </ErrorBoundary>
  </StrictMode>
);
