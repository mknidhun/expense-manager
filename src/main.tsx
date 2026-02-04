import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/display.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/flex-utils.css';

import './theme/variables.css';
import './app.css';

import { setupIonicReact } from '@ionic/react';
import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App';
import { registerPwa } from './pwa';

setupIonicReact();
registerPwa();

// Improves Capacitor plugin UX on web (e.g., Camera prompts).
// eslint-disable-next-line @typescript-eslint/no-floating-promises
import('@ionic/pwa-elements/loader')
  .then(({ defineCustomElements }) => defineCustomElements(window))
  .catch(() => {});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
