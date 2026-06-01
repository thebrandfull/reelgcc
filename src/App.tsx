import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useApp } from './store/app';
import { ToastHost } from './components/Toast';
import { BottomNav } from './components/BottomNav';
import { Splash } from './components/Splash';

import FeedPage from './pages/FeedPage';
import ExplorePage from './pages/ExplorePage';
import CreatePage from './pages/CreatePage';
import InboxPage from './pages/InboxPage';
import ChatPage from './pages/ChatPage';
import ActivityPage from './pages/ActivityPage';
import ProfilePage from './pages/ProfilePage';
import ReelPage from './pages/ReelPage';
import AuthPage from './pages/AuthPage';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const user = useApp((s) => s.user);
  const location = useLocation();
  if (!user) return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

export default function App() {
  const { lang, booted, boot, user } = useApp();
  const location = useLocation();

  useEffect(() => {
    boot();
  }, [boot]);

  // Drive document direction + lang from app state (RTL for Arabic).
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  if (!booted) return <Splash />;

  const hideNav = location.pathname === '/auth' || location.pathname.startsWith('/inbox/');

  return (
    <div className="min-h-[100dvh] w-full bg-ink-950 flex justify-center">
      <div className="relative w-full max-w-lg min-h-[100dvh] bg-ink-950 overflow-hidden">
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/" element={<RequireAuth><FeedPage /></RequireAuth>} />
          <Route path="/explore" element={<RequireAuth><ExplorePage /></RequireAuth>} />
          <Route path="/create" element={<RequireAuth><CreatePage /></RequireAuth>} />
          <Route path="/inbox" element={<RequireAuth><InboxPage /></RequireAuth>} />
          <Route path="/inbox/:id" element={<RequireAuth><ChatPage /></RequireAuth>} />
          <Route path="/activity" element={<RequireAuth><ActivityPage /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
          <Route path="/u/:username" element={<RequireAuth><ProfilePage /></RequireAuth>} />
          <Route path="/reel/:id" element={<RequireAuth><ReelPage /></RequireAuth>} />
          <Route path="*" element={<Navigate to={user ? '/' : '/auth'} replace />} />
        </Routes>

        {!hideNav && user && <BottomNav />}
        <ToastHost />
      </div>
    </div>
  );
}
