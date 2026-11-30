import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StashErrorBoundary } from '@/components/ui/error-boundary';
import { TipProvider } from '@/components/ui/tooltip';
import { Workbench } from '@/components/workbench/workbench';
import '@/styles/globals.css';

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <StashErrorBoundary scope="Stash">
        <TipProvider>
          <Workbench />
        </TipProvider>
      </StashErrorBoundary>
    </StrictMode>,
  );
}
