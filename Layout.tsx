import React, { useState } from 'react';
import { generateShareLink } from '../services/storage';
import { Recruiter, CampaignConfig } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  isAdmin: boolean;
  onLoginClick: () => void;
  onLogout: () => void;
  currentUserName?: string;
  recruiters: Recruiter[];
  config: CampaignConfig;
}

export const Layout: React.FC<LayoutProps> = ({ children, isAdmin, onLoginClick, onLogout, currentUserName, recruiters, config }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'SUCCESS' | 'ERROR'>('SUCCESS');

  const handleShare = () => {
    // Check if running from file system
    if (window.location.protocol === 'file:') {
      setToastType('ERROR');
      setToastMessage("⚠️ Cannot share local files. Please upload your files to Netlify or GitHub first!");
      setTimeout(() => setToastMessage(null), 6000);
      return;
    }

    try {
      const link = generateShareLink(recruiters, config);
      navigator.clipboard.writeText(link).then(() => {
          setToastType('SUCCESS');
          setToastMessage("✓ Link Copied! Send this to your team to show updates.");
          setTimeout(() => setToastMessage(null), 4000);
      });
    } catch (e) {
      setToastType('ERROR');
      setToastMessage("❌ Failed to create link. Data might be too large.");
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col relative">
      <nav className="border-b border-indigo-900 bg-[#0c0f74] sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 text-white">
            <div className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-400"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>
              <span className="font-bold text-xl tracking-tight hidden sm:block">Recruitment <span className="text-red-400">Race</span></span>
              <span className="font-bold text-xl tracking-tight block sm:hidden">Recruitment <span className="text-red-400">Race</span></span>
            </div>
            
            <div className="flex items-center gap-4">
              {isAdmin && (
                <button 
                    onClick={handleShare}
                    className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-full text-xs font-black uppercase transition-all shadow-lg shadow-red-500/30"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
                    Share Update
                </button>
              )}

              {currentUserName && (
                  <div className="hidden md:flex items-center gap-2 mr-2">
                      <span className="text-indigo-200 text-sm">Hello,</span>
                      <span className="font-bold">{currentUserName}</span>
                  </div>
              )}

              {isAdmin || currentUserName ? (
                <>
                  <button 
                    onClick={onLogout}
                    className="text-sm bg-indigo-800 hover:bg-indigo-700 text-indigo-100 px-3 py-1.5 rounded-lg transition-colors border border-indigo-700 font-bold"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <button 
                  onClick={onLoginClick}
                  className="flex items-center gap-2 text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg transition-colors font-bold shadow-sm"
                >
                  Admin / Select Profile
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {toastMessage && (
          <div className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] ${toastType === 'SUCCESS' ? 'bg-slate-900' : 'bg-red-600'} text-white px-6 py-3 rounded-2xl shadow-2xl font-bold flex items-center gap-3 animate-bounce max-w-[90vw] text-center`}>
              {toastMessage}
          </div>
      )}

      <main className="flex-grow bg-slate-50">
        {children}
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-slate-400 text-sm bg-white">
        <p>© 2025 Recruitment Race. Note: Changes are local. Use "Share Update" to sync with others.</p>
      </footer>
    </div>
  );
};
