import { useState } from 'react';
import { AppProvider } from './context';
import { Recommend } from './components/Recommend';
import { Progress } from './components/Progress';
import { Settings } from './components/Settings';
import { CreditCard, BarChart3, Settings as SettingsIcon } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'recommend' | 'progress' | 'settings'>('recommend');

  return (
    <AppProvider>
      <div className="min-h-screen bg-atmospheric text-gray-900 pb-20 font-sans selection:bg-indigo-100 selection:text-indigo-900 overflow-x-hidden">
        {/* Background Texture/Image Overlay */}
        <div 
          className="fixed inset-0 pointer-events-none opacity-40 mix-blend-overlay"
          style={{ 
            backgroundImage: `url('https://images.unsplash.com/photo-1614850523296-d8c1af93d400?q=80&w=2070&auto=format&fit=crop')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />

        <header className="bg-white/70 backdrop-blur-md border-b border-white/20 px-4 py-6 sticky top-0 z-10">
          <div className="max-w-lg mx-auto">
            <h1 className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600 text-center tracking-tight">Which Card</h1>
            <p className="text-[10px] text-gray-400 text-center uppercase tracking-[0.2em] font-bold mt-1">Smart Spend Optimizer</p>
          </div>
        </header>

        <main className="p-4 max-w-lg mx-auto relative z-0">
          {activeTab === 'recommend' && <Recommend />}
          {activeTab === 'progress' && <Progress />}
          {activeTab === 'settings' && <Settings />}
        </main>

        <nav className="fixed bottom-0 w-full glass-nav flex justify-around p-3 pb-safe max-w-lg left-1/2 -translate-x-1/2 z-20">
          <button onClick={() => setActiveTab('recommend')} className={`flex flex-col items-center group transition-all duration-300 ${activeTab === 'recommend' ? 'text-indigo-600 scale-110' : 'text-gray-400 hover:text-gray-600'}`}>
            <div className={`p-2 rounded-xl transition-colors ${activeTab === 'recommend' ? 'bg-indigo-50' : ''}`}>
              <CreditCard size={24} strokeWidth={activeTab === 'recommend' ? 2.5 : 2} />
            </div>
            <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">Recommend</span>
          </button>
          <button onClick={() => setActiveTab('progress')} className={`flex flex-col items-center group transition-all duration-300 ${activeTab === 'progress' ? 'text-indigo-600 scale-110' : 'text-gray-400 hover:text-gray-600'}`}>
            <div className={`p-2 rounded-xl transition-colors ${activeTab === 'progress' ? 'bg-indigo-50' : ''}`}>
              <BarChart3 size={24} strokeWidth={activeTab === 'progress' ? 2.5 : 2} />
            </div>
            <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">Progress</span>
          </button>
          <button onClick={() => setActiveTab('settings')} className={`flex flex-col items-center group transition-all duration-300 ${activeTab === 'settings' ? 'text-indigo-600 scale-110' : 'text-gray-400 hover:text-gray-600'}`}>
            <div className={`p-2 rounded-xl transition-colors ${activeTab === 'settings' ? 'bg-indigo-50' : ''}`}>
              <SettingsIcon size={24} strokeWidth={activeTab === 'settings' ? 2.5 : 2} />
            </div>
            <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">Settings</span>
          </button>
        </nav>
      </div>
    </AppProvider>
  );
}
