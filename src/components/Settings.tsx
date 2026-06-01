import React, { useState, useRef } from 'react';
import { useAppContext } from '../context';
import { Trash2, Plus, ChevronRight, CreditCard, RefreshCw, Download, Upload, Shield, LogIn, LogOut, CheckCircle2 } from 'lucide-react';
import { CardSettings } from './CardSettings';
import { Card } from '../types';

export const Settings: React.FC = () => {
  const { 
    categories, 
    cards, 
    transactions, 
    addCategory, 
    deleteCategory, 
    currentUser, 
    authLoading, 
    loginWithGoogle, 
    logout, 
    importBackup 
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<'categories' | 'cards' | 'logic' | 'data'>('categories');
  const [newCatName, setNewCatName] = useState('');
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [authConnecting, setAuthConnecting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const data = { categories, cards, transactions, exportDate: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `whichcard_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (!data.cards || !data.categories) throw new Error('Invalid format');

        await importBackup(data);

        setImportStatus('success');
        setTimeout(() => setImportStatus('idle'), 3000);
      } catch (err) {
        console.error('Import failed:', err);
        setImportStatus('error');
        setTimeout(() => setImportStatus('idle'), 3000);
      }
    };
    reader.readAsText(file);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCatName.trim()) {
      addCategory(newCatName.trim());
      setNewCatName('');
    }
  };

  const executeGoogleLogin = async () => {
    setAuthConnecting(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error(err);
    } finally {
      setAuthConnecting(false);
    }
  };

  if (editingCard) {
    return <CardSettings card={editingCard} onClose={() => setEditingCard(null)} />;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Dynamic Firebase Account Status Section */}
      <div className="glass-card p-5 rounded-2xl border border-white/20 shadow-md">
        {authLoading ? (
          <div className="flex items-center justify-center p-4">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
          </div>
        ) : currentUser ? (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {currentUser.photoURL ? (
                <img 
                  src={currentUser.photoURL} 
                  alt={currentUser.displayName || 'User Profile'} 
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full border border-indigo-100 object-cover" 
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 text-white flex items-center justify-center font-bold shadow">
                  {currentUser.email?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-bold text-gray-900 text-sm leading-tight">
                    {currentUser.displayName || 'Authorized Member'}
                  </h4>
                  <CheckCircle2 size={14} className="text-emerald-500 fill-emerald-50" />
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{currentUser.email}</p>
                <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <RefreshCw size={10} className="animate-spin-slow" /> Cloud Backup Active
                </span>
              </div>
            </div>
            
            <button 
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 border border-gray-100 hover:bg-gray-100 text-gray-600 hover:text-red-600 text-xs font-bold rounded-xl transition-all shadow-sm"
            >
              <LogOut size={14} />
              <span>Out</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="bg-indigo-50/50 p-3 rounded-2xl text-indigo-600 self-start">
                <Shield size={24} />
              </div>
              <div>
                <h4 className="font-bold text-gray-900 text-sm">Secure Cross-Device Sync</h4>
                <p className="text-xs text-gray-500 leading-relaxed mt-1">
                  Access your spend optimizer instantly on your phone or any computer. Log in to sync settings.
                </p>
              </div>
            </div>
            <button 
              onClick={executeGoogleLogin}
              disabled={authConnecting}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-extrabold py-3.5 px-4 rounded-xl text-xs tracking-wide transition-all shadow-lg active:scale-[0.99] cursor-pointer"
            >
              <LogIn size={16} />
              <span>{authConnecting ? 'Connecting authentication...' : 'Sign In with Google'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex glass-card p-1 rounded-xl">
        <button
          onClick={() => setActiveTab('categories')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'categories' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Categories
        </button>
        <button
          onClick={() => setActiveTab('cards')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'cards' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Cards
        </button>
        <button
          onClick={() => setActiveTab('logic')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'logic' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Engine
        </button>
        <button
          onClick={() => setActiveTab('data')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'data' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Data
        </button>
      </div>

      {activeTab === 'categories' && (
        <div className="glass-card p-6 rounded-2xl space-y-5">
          {!currentUser && (
            <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl space-y-3">
              <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-2">
                <RefreshCw size={14} className="animate-spin-slow" /> Local Mode Active
              </h4>
              <p className="text-xs text-amber-700 leading-relaxed">
                Changes are stored safely on this device. Sign in to sync your custom reward categories to your telephone or other browsers instantly!
              </p>
            </div>
          )}

          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              placeholder="New category name"
              className="flex-1 bg-white/50 border border-indigo-100 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
            />
            <button type="submit" className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 shadow-lg active:scale-95 transition-all">
              <Plus size={24} />
            </button>
          </form>

          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1 custom-scrollbar">
            {categories.map(cat => (
              <div key={cat.id} className="flex justify-between items-center p-4 bg-white/40 rounded-xl border border-white/40 group hover:bg-white/60 transition-all">
                <span className="text-sm font-bold text-gray-700">{cat.name}</span>
                <button onClick={() => deleteCategory(cat.id)} className="text-gray-300 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-white">
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'cards' && (
        <div className="space-y-3">
          {cards.map(card => (
            <button
              key={card.id}
              onClick={() => setEditingCard(card)}
              className="w-full flex justify-between items-center glass-card p-5 rounded-2xl transition-all hover:bg-white/90 active:scale-[0.98] text-left"
            >
              <div>
                <h4 className="font-bold text-gray-900 text-lg leading-tight">{card.name}</h4>
                <div className="flex gap-3 mt-1.5">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    {Object.keys(card.categoryRates).length} categories 
                  </p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    • {card.tiers.length} tiers
                  </p>
                </div>
              </div>
              <div className="bg-indigo-50 p-2 rounded-xl text-indigo-400">
                <ChevronRight size={20} />
              </div>
            </button>
          ))}
        </div>
      )}

      {activeTab === 'data' && (
        <div className="glass-card p-6 rounded-2xl space-y-6">
          <div className="bg-indigo-50 border border-indigo-100 p-5 rounded-2xl flex gap-4">
            <div className="bg-white p-3 rounded-xl shadow-sm self-start">
              <Shield className="text-indigo-600" size={24} />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-1">Backup & Portability</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                Take full control of your configurations. Export card settings and logged history, or restore them onto any profile instantly.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={handleExport}
              className="flex flex-col items-center justify-center gap-3 p-6 bg-white border border-gray-100 rounded-2xl hover:border-indigo-300 hover:bg-indigo-50/30 transition-all group"
            >
              <div className="bg-indigo-50 p-3 rounded-full text-indigo-600 group-hover:scale-110 transition-transform">
                <Download size={24} />
              </div>
              <span className="text-sm font-bold text-gray-700">Export All Data</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-3 p-6 bg-white border border-gray-100 rounded-2xl hover:border-indigo-300 hover:bg-indigo-50/30 transition-all group"
            >
              <div className="bg-indigo-50 p-3 rounded-full text-indigo-600 group-hover:scale-110 transition-transform">
                <Upload size={24} />
              </div>
              <span className="text-sm font-bold text-gray-700">Import Backup</span>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImport} 
                accept=".json" 
                className="hidden" 
              />
            </button>
          </div>

          {importStatus === 'success' && (
            <div className="bg-green-50 text-green-700 p-4 rounded-xl text-center text-sm font-bold animate-in slide-in-from-bottom-2">
              Import Successful! Configurations Applied.
            </div>
          )}
          {importStatus === 'error' && (
            <div className="bg-red-50 text-red-700 p-4 rounded-xl text-center text-sm font-bold animate-in slide-in-from-bottom-2">
              Invalid backup file format. Please check and retry.
            </div>
          )}

          <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Connection Telemetry</span>
            <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
              <div className={`w-2.5 h-2.5 rounded-full ${currentUser ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400 animate-pulse'}`} />
              <span className="text-[10px] uppercase font-bold tracking-wider">{currentUser ? 'Secure Cloud Sync' : 'Offline Local Backup'}</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'logic' && (
        <div className="glass-card p-6 rounded-2xl space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <CreditCard size={120} strokeWidth={1} />
          </div>
          <h3 className="text-lg font-black text-gray-900 border-b border-indigo-100 pb-3 tracking-tight">Recommendation Engine Logic</h3>
          <div className="space-y-5 text-sm text-gray-700 leading-relaxed relative z-10">
            <div className="flex gap-4">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">1</span>
              <div>
                <p className="font-black text-indigo-600 uppercase tracking-wider text-[10px] mb-1">High Priority (Shopee, McDonald, Grab)</p>
                <p>UOB is prioritized if configured rate offers <strong>8.33%</strong> (beating Maybank's maximum).</p>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">2</span>
              <div>
                <p className="font-black text-gray-900 uppercase tracking-wider text-[10px] mb-1">Standard Check (Maybank)</p>
                <p>Prioritizes Maybank if category is eligible and within your custom <strong>monthly spend cap</strong>.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">3</span>
              <div>
                <p className="font-black text-gray-900 uppercase tracking-wider text-[10px] mb-1">General High Rate (UOB)</p>
                <p>If Maybank is capped or ineligible, UOB is selected if rate is <strong>&gt; 7.5%</strong>.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">4</span>
              <div>
                <p className="font-black text-gray-900 uppercase tracking-wider text-[10px] mb-1">Target Hitting (Bonus Saver)</p>
                <p>Prioritizes SCB if total spend is <strong>&le; $1,000</strong> to help hit minimum spend targets.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">5</span>
              <div>
                <p className="font-black text-gray-900 uppercase tracking-wider text-[10px] mb-1">Fallback (Citibank)</p>
                <p>Default card for general spend when no high-cashback targets are met.</p>
              </div>
            </div>
          </div>
          <p className="text-[10px] font-bold text-gray-400 italic pt-4 border-t border-indigo-50 uppercase tracking-widest">
            Dynamically configured by user settings
          </p>
        </div>
      )}
    </div>
  );
};
