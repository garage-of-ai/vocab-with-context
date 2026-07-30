import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { CollectionDetailPage } from './pages/CollectionDetailPage';
import { CollectionFormPage } from './pages/CollectionFormPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { DataPage } from './pages/DataPage';
import { HomePage } from './pages/HomePage';
import { LearnPage } from './pages/LearnPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TestPage } from './pages/TestPage';
import { VocabWizardPage } from './pages/VocabWizardPage';
import { CollectionProvider } from './store/CollectionProvider';
import { VocabProvider } from './store/VocabProvider';

export function App() {
  return (
    // CollectionProvider ở ngoài: xoá từ vựng cần gỡ nó khỏi các bộ sưu tập.
    <CollectionProvider>
      <VocabProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/test" element={<TestPage />} />
              <Route path="/data" element={<DataPage />} />

              <Route path="/collections" element={<CollectionsPage />} />
              <Route path="/collections/new" element={<CollectionFormPage mode="create" />} />
              <Route path="/collections/:id" element={<CollectionDetailPage />} />
              <Route path="/collections/:id/edit" element={<CollectionFormPage mode="edit" />} />

              <Route path="/create" element={<Navigate to="/create/step-1" replace />} />
              <Route path="/create/:stepId" element={<VocabWizardPage mode="create" />} />

              <Route path="/vocab/:id/edit" element={<Navigate to="step-1" replace />} />
              <Route path="/vocab/:id/edit/:stepId" element={<VocabWizardPage mode="edit" />} />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </VocabProvider>
    </CollectionProvider>
  );
}
