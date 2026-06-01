import React, { useMemo } from 'react';
import { useAppContext } from '../context';
import { Trash2 } from 'lucide-react';

export const Progress: React.FC = () => {
  const { cards, transactions, categories, deleteTransaction } = useAppContext();

  const currentMonthTxns = useMemo(() => {
    const now = new Date();
    return transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  }, [transactions]);

  const getCardSpend = (cardId: string) => currentMonthTxns.filter(t => t.cardId === cardId).reduce((sum, t) => sum + t.amount, 0);
  const getCatSpend = (cardId: string, catId: string) => currentMonthTxns.filter(t => t.cardId === cardId && t.categoryId === catId).reduce((sum, t) => sum + t.amount, 0);

  const totalSpend = currentMonthTxns.reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="glass-card p-8 rounded-2xl text-center relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-violet-500"></div>
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-[0.2em] mb-2">Monthly Spending</h2>
        <p className="text-5xl font-black text-gray-900 tracking-tight">${totalSpend.toFixed(2)}</p>
        <div className="flex justify-center gap-4 mt-6">
          <div className="text-center px-4 py-2 bg-indigo-50 rounded-xl">
             <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Transactions</p>
             <p className="text-lg font-bold text-indigo-600">{currentMonthTxns.length}</p>
          </div>
          <div className="text-center px-4 py-2 bg-emerald-50 rounded-xl">
             <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Avg/Daily</p>
             <p className="text-lg font-bold text-emerald-600">${(totalSpend / Math.max(1, new Date().getDate())).toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] px-1">Card Progress</h3>
        {cards.map(card => {
          const spend = getCardSpend(card.id);
          
          // Find relevant tier targets (e.g., $1000 minimum spend)
          const targetTier = card.tiers.find(t => t.maxSpend !== null && t.maxSpend > 0);
          const target = targetTier ? targetTier.maxSpend : null;
          const progressPercent = target ? Math.min(100, (spend / target) * 100) : 0;

          // Find categories with caps
          const cappedCategories = Object.entries(card.categoryRates)
            .filter(([_, rate]: [string, any]) => rate.cap !== null && rate.cap > 0)
            .map(([catId, rate]: [string, any]) => ({
              catId,
              name: categories.find(c => c.id === catId)?.name || 'Unknown',
              cap: rate.cap,
              spend: getCatSpend(card.id, catId)
            }));

          return (
            <div key={card.id} className="glass-card p-6 rounded-2xl space-y-4 transition-all hover:scale-[1.02]">
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-gray-900">{card.name}</h4>
                <div className="px-3 py-1 bg-indigo-50 rounded-full">
                  <span className="text-sm font-black text-indigo-600">${spend.toFixed(2)}</span>
                </div>
              </div>

              {target && (
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    <span>Tier Target</span>
                    <span>${spend.toFixed(0)} / ${target}</span>
                  </div>
                  <div className="w-full bg-indigo-100/30 rounded-full h-3">
                    <div className="bg-indigo-500 h-3 rounded-full transition-all shadow-[0_0_8px_rgba(99,102,241,0.4)]" style={{ width: `${progressPercent}%` }}></div>
                  </div>
                </div>
              )}

              {cappedCategories.length > 0 && (
                <div className="space-y-2 mt-3 pt-3 border-t border-gray-100">
                  <p className="text-xs font-medium text-gray-500 uppercase">Category Caps</p>
                  {cappedCategories.map(cat => {
                    const catPercent = Math.min(100, (cat.spend / cat.cap) * 100);
                    return (
                      <div key={cat.catId} className="space-y-1">
                        <div className="flex justify-between text-xs text-gray-600">
                          <span>{cat.name}</span>
                          <span>${cat.spend.toFixed(0)} / ${cat.cap}</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full transition-all ${catPercent >= 100 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${catPercent}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] px-1 mt-8">Recent Activity</h3>
        {currentMonthTxns.length === 0 ? (
          <div className="glass-card p-8 rounded-2xl text-center">
            <p className="text-sm text-gray-400">No transactions recorded yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {currentMonthTxns.slice(0, 15).map(txn => {
              const cat = categories.find(c => c.id === txn.categoryId);
              const card = cards.find(c => c.id === txn.cardId);
              return (
                <div key={txn.id} className="glass-card p-4 rounded-2xl flex justify-between items-center group transition-all hover:bg-white/90">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                      {cat?.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{cat?.name || 'Unknown'}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">{card?.name} {txn.details ? `• ${txn.details}` : ''}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-black text-gray-900">${txn.amount.toFixed(2)}</span>
                    <button onClick={() => deleteTransaction(txn.id)} className="text-gray-300 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
