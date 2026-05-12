import { AuthProvider, useAuth } from './lib/auth';
import { useState } from 'react';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Campaigns from './pages/Campaigns';
import RiskAssessment from './pages/RiskAssessment';
import Training from './pages/Training';
import Sidebar from './components/Sidebar';

type Page = 'dashboard' | 'campaigns' | 'risk' | 'training';

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center flex-col gap-4">
        <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
        <p className="text-slate-400 text-sm">Loading application...</p>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  if (!profile?.organization_id) {
    return <Onboarding />;
  }

  function renderPage() {
    switch (currentPage) {
      case 'dashboard': return <Dashboard />;
      case 'campaigns': return <Campaigns />;
      case 'risk': return <RiskAssessment />;
      case 'training': return <Training />;
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex">
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
      <main className="flex-1 min-h-screen lg:pt-0 pt-14">
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
