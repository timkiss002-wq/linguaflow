import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { envIssues } from '@/lib/supabase';
import SetupRequiredPage from '@/pages/SetupRequiredPage';
import { Providers } from './app/providers';
import { router } from './app/router';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource-variable/bricolage-grotesque/wght.css';
import '@fontsource/noto-serif-sc/700.css';
import '@fontsource/gowun-batang/700.css';
import './index.css';

const root = createRoot(document.getElementById('root')!);

root.render(
  <StrictMode>
    {envIssues.length > 0 ? (
      <SetupRequiredPage issues={envIssues} />
    ) : (
      <Providers>
        <RouterProvider router={router} />
      </Providers>
    )}
  </StrictMode>,
);
