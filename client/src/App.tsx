import { AppProvider } from './contexts/AppContext';
import { Layout } from './components/layout/Layout';
import { AppRoutes } from './routes/AppRoutes';
import { ErrorBoundary } from './components/ui/ErrorBoundary';

export function App() {
  return (
    <AppProvider>
      <Layout>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </Layout>
    </AppProvider>
  );
}

export default App;
