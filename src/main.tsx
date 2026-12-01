import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortfolioProvider } from './context/PortfolioContext';
import App from './App';

const googleFontsLink = document.getElementById('google-fonts-css');
if (googleFontsLink instanceof HTMLLinkElement && googleFontsLink.media !== 'all') {
  const activateFonts = () => {
    googleFontsLink.media = 'all';
  };
  if (googleFontsLink.sheet) {
    activateFonts();
  } else {
    googleFontsLink.addEventListener('load', activateFonts, { once: true });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <PortfolioProvider>
        <App />
      </PortfolioProvider>
    </ErrorBoundary>
  </StrictMode>
);
