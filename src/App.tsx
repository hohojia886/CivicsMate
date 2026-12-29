import { AppShell } from './components/AppShell';
import { AppProvider, useApp } from './context/AppContext';
import { EnglishPage } from './pages/EnglishPage';
import { ExamPage } from './pages/ExamPage';
import { HomePage } from './pages/HomePage';
import { SettingsPage } from './pages/SettingsPage';
import { StudyPage } from './pages/StudyPage';

function ActiveRouteView() {
  const { route } = useApp();
  switch (route) {
    case 'study':
      return <StudyPage />;
    case 'exam':
      return <ExamPage />;
    case 'english':
      return <EnglishPage />;
    case 'settings':
      return <SettingsPage />;
    case 'home':
    default:
      return <HomePage />;
  }
}

export function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActiveRouteView />
      </AppShell>
    </AppProvider>
  );
}

export default App;
