import '@/lib/sentry';
import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ErrorBusProvider } from '@/components/ErrorBus';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import { WorkflowPlaceholders } from '@/components/WorkflowPlaceholders';
import AdminPage from '@/pages/AdminPage';
import StammdatenPage from '@/pages/StammdatenPage';
import AngebotserstellungPage from '@/pages/AngebotserstellungPage';
import PublicFormStammdaten from '@/pages/public/PublicForm_Stammdaten';
import PublicFormAngebotserstellung from '@/pages/public/PublicForm_Angebotserstellung';
// <public:imports>
// </public:imports>
// <custom:imports>
// </custom:imports>

export default function App() {
  return (
    <ErrorBoundary>
      <ErrorBusProvider>
        <HashRouter>
          <ActionsProvider>
            <Routes>
              <Route path="public/69f323f123ebf5651c7528e5" element={<PublicFormStammdaten />} />
              <Route path="public/69f323f5b914ad865158bdf9" element={<PublicFormAngebotserstellung />} />
              {/* <public:routes> */}
              {/* </public:routes> */}
              <Route element={<Layout />}>
                <Route index element={<><div className="mb-8"><WorkflowPlaceholders /></div><DashboardOverview /></>} />
                <Route path="stammdaten" element={<StammdatenPage />} />
                <Route path="angebotserstellung" element={<AngebotserstellungPage />} />
                <Route path="admin" element={<AdminPage />} />
                {/* <custom:routes> */}
                {/* </custom:routes> */}
              </Route>
            </Routes>
          </ActionsProvider>
        </HashRouter>
      </ErrorBusProvider>
    </ErrorBoundary>
  );
}
