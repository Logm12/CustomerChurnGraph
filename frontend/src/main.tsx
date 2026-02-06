import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

const rootElement = document.getElementById('root');

if (rootElement) {
  try {
    createRoot(rootElement).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
    console.log('[Main] React app mounted successfully');
  } catch (error) {
    console.error('[Main] Failed to mount React app:', error);
    rootElement.innerHTML = '<div style="color: red; padding: 20px;">Error loading application. Check console for details.</div>';
  }
} else {
  console.error('[Main] Root element not found');
}
