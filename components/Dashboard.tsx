import React, { useState, useMemo } from 'react';
import { Recruiter, CampaignConfig, Applicant, ApplicantCategory } from '../types';
import { getRecruiterSplitScore } from '../services/storage';
import { analyzePortalData } from '../services/gemini';

interface DashboardProps {
  currentUser: Recruiter | null;
  isAdmin: boolean;
  allRecruiters: Recruiter[];
  config: CampaignConfig;
  onUpdate: (recs: Recruiter[], conf: CampaignConfig) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ currentUser, isAdmin, allRecruiters, config, onUpdate }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'UPDATE' | 'CREATE' | 'CAMPAIGN'>('UPDATE');
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formDrops, setFormDrops] = useState(0);
  const [formConsentM, setFormConsentM] = useState(0);
  const [formConsentNM, setFormConsentNM] = useState(0);
  const [formMandarinApply, setFormMandarinApply] = useState(0);
  
  const [portalText, setPortalText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const leaderboard = useMemo(() => {
    return [...allRecruiters]
      .map(r => ({ ...r, stats: getRecruiterSplitScore(r, config) }))
      .sort((a, b) => b.stats.mandarinApply - a.stats.mandarinApply);
  }, [allRecruiters, config]);

  const handleOpenUpdate = (recruiter: Recruiter) => {
    const s = getRecruiterSplitScore(recruiter, config);
    setSelectedId(recruiter.id);
    setFormName(recruiter.name);
    setFormDrops(s.drops);
    setFormConsentM(s.consentMandarin);
    setFormConsentNM(s.consentNonMandarin);
    setFormMandarinApply(s.mandarinApply);
    setPortalText('');
    setModalType('UPDATE');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let nextRecruiters = [...allRecruiters];
    let nextConfig = { ...config };

    if (modalType === 'CREATE') {
        nextRecruiters.push({
            id: `recruiter-${Date.now()}`,
            name: formName,
            company: 'Talent Team',
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(formName)}`,
            applicants: [],
            weeklyCount: 0
        });
    } else if (modalType === 'UPDATE' && selectedId) {
        const idx = nextRecruiters.findIndex(r => r.id === selectedId);
        if (idx !== -1) {
            nextRecruiters[idx].name = formName;
            
            const createBatch = (qty: number, cat: ApplicantCategory): Applicant[] => {
                return Array.from({ length: Math.max(0, qty) }).map((_, i) => ({
                    id: `app-${cat}-${Date.now()}-${i}`,
                    email: `v@v.com`,
                    name: 'Virtual',
                    appliedDate: new Date().toISOString(),
                    source: 'Manual Entry',
                    category: cat
                }));
            };

            nextRecruiters[idx].applicants = [
                ...createBatch(formDrops, 'DROP'),
                ...createBatch(formConsentM, 'MANDARIN_RESUME'),
                ...createBatch(formConsentNM, 'NON_MANDARIN_RESUME'),
                ...createBatch(formMandarinApply, 'MANDARIN_APPLY')
            ];
        }
    } else if (modalType === 'CAMPAIGN') {
        const formData = new FormData(e.target as HTMLFormElement);
        nextConfig = {
            startDate: formData.get('start') as string,
            endDate: formData.get('end') as string
        };
    }

    onUpdate(nextRecruiters, nextConfig);
    setIsModalOpen(false);
  };

  const handleAnalyze = async () => {
      if (!portalText.trim()) return;
      setIsAnalyzing(true);
      const res = await analyzePortalData(portalText);
      setFormDrops(res.drops);
      setFormConsentM(res.consentMandarin);
      setFormConsentNM(res.consentNonMandarin);
      setFormMandarinApply(res.mandarinApply);
      setIsAnalyzing(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h2 className="text-4xl font-black text-[#0c0f74] italic uppercase tracking-tighter">The Race</h2>
          <p className="text-slate-400 font-bold text-sm tracking-widest uppercase">Performance Leaderboard</p>
        </div>
        <div className="flex flex-col items-end gap-2 w-full md:w-auto">
            {isAdmin && (
              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <button onClick={() => { setModalType('CAMPAIGN'); setIsModalOpen(true); }} className="bg-slate-200 text-slate-700 px-6 py-2 rounded-full font-bold hover:bg-slate-300 transition-colors text-sm">
                  Race Settings
                </button>
                <button onClick={() => { setFormName(''); setModalType('CREATE'); setIsModalOpen(true); }} className="bg-[#0c0f74] text-white px-6 py-2 rounded-full font-bold shadow-xl hover:scale-105 transition-transform text-sm">
                  + New Recruiter
                </button>
              </div>
            )}
            {!isAdmin && (
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-3 py-1 rounded-full">
                    ⚠️ View-Only Mode. Changes require Admin sharing.
                </p>
            )}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-6 text-xs font-black uppercase text-slate-400">Rank</th>
                <th className="p-6 text-xs font-black uppercase text-slate-400">Recruiter</th>
                <th className="p-6 text-xs font-black uppercase text-slate-400 text-right">Drop Resume (Consent)</th>
                <th className="p-6 text-xs font-black uppercase text-slate-400 text-right">Consent Mandarin (Resume)</th>
                <th className="p-6 text-xs font-black uppercase text-slate-400 text-right">Consent Non-Mandarin (Resume)</th>
                <th className="p-6 text-xs font-black uppercase text-slate-400 text-right">Mandarin Apply</th>
                {isAdmin && <th className="p-6 text-xs font-black uppercase text-slate-400 text-center">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaderboard.map((r, i) => (
                <tr key={r.id} className={`${currentUser?.id === r.id ? 'bg-indigo-50/50' : 'hover:bg-slate-50/50'} transition-colors`}>
                  <td className="p-6 font-black text-2xl text-slate-300">#{i + 1}</td>
                  <td className="p-6">
                    <div className="flex items-center gap-4">
                      <img src={r.avatar} className="w-12 h-12 rounded-2xl bg-slate-100 shadow-sm" />
                      <span className="font-bold text-slate-800 text-lg">{r.name}</span>
                    </div>
                  </td>
                  <td className="p-6 text-right font-medium text-slate-500">{r.stats.drops}</td>
                  <td className="p-6 text-right font-medium text-slate-500">{r.stats.consentMandarin}</td>
                  <td className="p-6 text-right font-medium text-slate-500">{r.stats.consentNonMandarin}</td>
                  <td className="p-6 text-right font-medium text-slate-500">{r.stats.mandarinApply}</td>
                  {isAdmin && (
                    <td className="p-6 text-center">
                      <button onClick={() => handleOpenUpdate(r)} className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-lg font-bold text-xs uppercase hover:bg-indigo-100 transition-colors">Edit</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
          <div className="bg-white rounded-3xl w-full max-w-xl p-8 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h3 className="text-2xl font-black text-[#0c0f74] mb-6 uppercase tracking-tight">
                {modalType === 'UPDATE' ? 'Recruiter Profile' : (modalType === 'CAMPAIGN' ? 'Race Dates' : 'New Entry')}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {modalType === 'CAMPAIGN' ? (
                <div className="grid grid-cols-2 gap-4">
                   <div>
                       <label className="block text-xs font-black uppercase text-slate-400 mb-2">Start Date</label>
                       <input name="start" type="date" defaultValue={config.startDate} className="w-full bg-slate-100 rounded-xl p-3 font-bold" />
                   </div>
                   <div>
                       <label className="block text-xs font-black uppercase text-slate-400 mb-2">End Date</label>
                       <input name="end" type="date" defaultValue={config.endDate} className="w-full bg-slate-100 rounded-xl p-3 font-bold" />
                   </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-400 mb-2">Recruiter Name</label>
                    <input required value={formName} onChange={e => setFormName(e.target.value)} className="w-full bg-slate-100 border-none rounded-2xl px-5 py-3 font-bold text-slate-800 focus:ring-2 focus:ring-[#0c0f74]" />
                  </div>

                  {modalType === 'UPDATE' && (
                    <div className="space-y-6">
                      <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                        <label className="block text-xs font-black uppercase text-indigo-400 mb-2">Quick Portal Analysis</label>
                        <textarea value={portalText} onChange={e => setPortalText(e.target.value)} className="w-full h-24 text-xs p-3 rounded-xl border-none focus:ring-2 focus:ring-indigo-400 mb-2" placeholder="Paste recruiter data..." />
                        <button type="button" onClick={handleAnalyze} disabled={isAnalyzing} className="w-full py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg disabled:opacity-50">
                            {isAnalyzing ? 'Processing...' : 'Auto-Fill Stats'}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-bold text-slate-400 block mb-1">Drop Resume (Consent)</label>
                            <input type="number" value={formDrops} onChange={e => setFormDrops(+e.target.value)} className="w-full bg-slate-100 rounded-xl p-3 font-bold" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-400 block mb-1">Mandarin Apply</label>
                            <input type="number" value={formMandarinApply} onChange={e => setFormMandarinApply(+e.target.value)} className="w-full bg-slate-100 rounded-xl p-3 font-bold" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-bold text-slate-400 block mb-1">Consent Mandarin (Resume)</label>
                            <input type="number" value={formConsentM} onChange={e => setFormConsentM(+e.target.value)} className="w-full bg-slate-100 rounded-xl p-3 font-bold text-indigo-700" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-400 block mb-1">Consent Non-Mandarin (Resume)</label>
                            <input type="number" value={formConsentNM} onChange={e => setFormConsentNM(+e.target.value)} className="w-full bg-slate-100 rounded-xl p-3 font-bold text-indigo-700" />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 font-bold text-slate-400">Cancel</button>
                <button type="submit" className="flex-1 py-4 bg-[#0c0f74] text-white rounded-2xl font-black shadow-xl">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
