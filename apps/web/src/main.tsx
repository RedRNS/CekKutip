import '@fontsource-variable/manrope'
import '@fontsource-variable/geist-mono'
import '@fontsource/newsreader/500.css'
import '@fontsource/newsreader/600.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/components.css'
import './styles/workbench.css'
import './styles/format.css'
import './styles/docs.css'
import './styles/print.css'

import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { I18nProvider } from './i18n'
import { startKeySync } from './lib/apiKey'

// Listen for the browser extension (if any) before the first paint, so a saved key is seen at once.
startKeySync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      {/* "user": people who ask their system for less motion get no transform animations at all. */}
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </MotionConfig>
    </I18nProvider>
  </StrictMode>,
)
