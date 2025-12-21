import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { Recruiter, CampaignConfig } from './types';
import { getStoredData, getStoredConfig, saveLocalData, decodeShareData } from './services/storage';

export default function App() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUser, setCurrentUser] = useState<Recruiter | null>(null);
  const [recruiters, setRecruiters] = useState<Recruiter[]>(getStoredData());
  const [config, setConfig] = useState<CampaignConfig>(getStoredConfig());
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [sharedNotice, setSharedNotice] = useState(false);

  useEffect(() => {
    // 1. Check shared data in URL
    const shared = decodeShareData(window.location.hash);
    if (shared) {
        setRecruiters(shared.r);
        setConfig(shared.c);
        saveLocalData(shared.r, shared.c);
        setSharedNotice(true);
        // Clear hash to prevent accidental re-imports or long URLs
        window.history.replaceState(null, '', window.location.pathname);
        setTimeout(() => setSharedNotice(false), 5000);
    }

    // 2. Check admin session
    const savedAdmin = sessionStorage.getItem('is_admin');
    if (savedAdmin === 'true') setIsAdmin(true);
  }, []);

  const handleUpdateData = (newRecruiters: Recruiter[], newConfig: CampaignConfig) => {
      setRecruiters(newRecruiters);
      setConfig(newConfig);
      saveLocalData(newRecruiters, newConfig);
  };

  const handleAdminLogin = () => {
      sessionStorage.setItem('is_admin', 'true');
      setIsAdmin(true);
      setCurrentUser(null);
      setIsLoginOpen(false);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('is_admin');
    setIsAdmin(false);
    setCurrentUser(null);
  };

  return (
    <Layout 
      isAdmin={isAdmin} 
      onLoginClick={() => setIsLoginOpen(true)} 
      onLogout={handleLogout}
      currentUserName={currentUser?.name}
      recruiters={recruiters}
      config={config}
    >
      {sharedNotice && (
          <div className="bg-green-600 text-white text-center py-2 font-bold animate-pulse">
              ✓ Successfully loaded shared leaderboard data!
          </div>
      )}
      
      <Dashboard 
          currentUser={currentUser}
          isAdmin={isAdmin}
          allRecruiters={recruiters}
          config={config}
          onUpdate={handleUpdateData}
      />

      {isLoginOpen && (
        <Login 
          recruiters={recruiters}
          onRecruiterSelect={(r) => { setCurrentUser(r); setIsAdmin(false); setIsLoginOpen(false); }}
          onAdminLogin={handleAdminLogin}
          onCancel={() => setIsLoginOpen(false)}
        />
      )}
    </Layout>
  );
}
