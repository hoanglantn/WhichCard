import React, { useState } from 'react';
import { Card, Tier, TierRuleType } from '../types';
import { useAppContext } from '../context';
import { Trash2, Plus, Save, ChevronLeft } from 'lucide-react';

interface Props {
  card: Card;
  onClose: () => void;
}

export const CardSettings: React.FC<Props> = ({ card: initialCard, onClose }) => {
  const { categories, updateCard } = useAppContext();
  const [card, setCard] = useState<Card>(initialCard);

  const handleSave = () => {
    updateCard(card);
    onClose();
  };

  const updateCategoryRate = (catId: string, field: 'rate' | 'cap', value: string) => {
    const numValue = value === '' ? null : parseFloat(value);
    setCard(prev => ({
      ...prev,
      categoryRates: {
        ...prev.categoryRates,
        [catId]: {
          ...(prev.categoryRates[catId] || { rate: 0, cap: null }),
          [field]: numValue
        }
      }
    }));
  };

  const addTier = () => {
    const newTier: Tier = {
      id: Math.random().toString(36).substring(2, 9),
      minSpend: 0,
      maxSpend: null,
      ruleType: 'none',
      ruleValue: 0
    };
    setCard(prev => ({ ...prev, tiers: [...prev.tiers, newTier] }));
  };

  const updateTier = (id: string, field: keyof Tier, value: any) => {
    setCard(prev => ({
      ...prev,
      tiers: prev.tiers.map(t => t.id === id ? { ...t, [field]: value } : t)
    }));
  };

  const removeTier = (id: string) => {
    setCard(prev => ({ ...prev, tiers: prev.tiers.filter(t => t.id !== id) }));
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-10 duration-500 pb-10">
      <div className="flex items-center justify-between glass-card p-3 px-4 rounded-2xl">
        <button onClick={onClose} className="flex items-center gap-2 text-gray-500 hover:text-indigo-600 font-bold transition-all px-2 py-1 rounded-lg hover:bg-indigo-50">
          <ChevronLeft size={20} />
          <span className="text-sm">Back</span>
        </button>
        <button onClick={handleSave} className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-black hover:bg-indigo-700 shadow-lg shadow-indigo-200 active:scale-95 transition-all">
          <Save size={18} />
          Save Changes
        </button>
      </div>

      <div className="glass-card p-6 rounded-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-600"></div>
        <h3 className="text-2xl font-black text-gray-900 mb-6 tracking-tight">{card.name}</h3>
        
        <div className="space-y-8">
          <div>
            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Cashback Categories</h4>
            <div className="grid gap-4">
              {categories.map(cat => {
                const config = card.categoryRates[cat.id] || { rate: 0, cap: null };
                return (
                  <div key={cat.id} className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-white/40 border border-white/40">
                    <div className="sm:w-1/3 text-sm font-bold text-gray-700">{cat.name}</div>
                    <div className="flex gap-3 flex-1">
                      <div className="relative flex-1">
                        <label className="text-[8px] font-bold text-gray-400 uppercase tracking-widest absolute -top-2 left-2 bg-white px-1">Rate</label>
                        <input 
                          type="number" 
                          value={config.rate || ''} 
                          onChange={e => updateCategoryRate(cat.id, 'rate', e.target.value)}
                          placeholder="0"
                          className="w-full bg-white/60 border border-indigo-50 rounded-xl pl-4 pr-10 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold"
                        />
                        <span className="absolute right-4 top-3 text-gray-400 font-bold text-sm">%</span>
                      </div>
                      <div className="relative flex-1">
                        <label className="text-[8px] font-bold text-gray-400 uppercase tracking-widest absolute -top-2 left-2 bg-white px-1">Cap</label>
                        <span className="absolute left-4 top-3 text-gray-400 font-bold text-sm">$</span>
                        <input 
                          type="number" 
                          value={config.cap === null ? '' : config.cap} 
                          onChange={e => updateCategoryRate(cat.id, 'cap', e.target.value)}
                          placeholder="None"
                          className="w-full bg-white/60 border border-indigo-50 rounded-xl pl-8 pr-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-8 border-t border-indigo-100/50">
            <div className="flex items-center justify-between mb-6">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Spend Tiers</h4>
            <button onClick={addTier} className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all active:scale-95">
                <Plus size={16} strokeWidth={3} /> Add Tier
              </button>
            </div>
            
            <div className="space-y-4">
              {card.tiers.length === 0 ? (
                <div className="p-10 text-center bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                  <p className="text-sm text-gray-400 font-medium italic">No spending tiers defined.</p>
                </div>
              ) : (
                card.tiers.map((tier, index) => (
                  <div key={tier.id} className="bg-white/40 p-5 rounded-2xl border border-white/40 space-y-5 relative group transition-all hover:bg-white/60 shadow-sm">
                    <button onClick={() => removeTier(tier.id)} className="absolute top-4 right-4 text-gray-300 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-all">
                      <Trash2 size={18} />
                    </button>
                    
                    <div className="flex gap-4 pr-10">
                      <div className="flex-1 relative">
                        <label className="text-[8px] font-black text-gray-400 uppercase tracking-widest absolute -top-2 left-2 bg-white px-1">Min ($)</label>
                        <input 
                          type="number" 
                          value={tier.minSpend} 
                          onChange={e => updateTier(tier.id, 'minSpend', parseFloat(e.target.value) || 0)}
                          className="w-full bg-white/60 border border-indigo-50 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                      <div className="flex-1 relative">
                        <label className="text-[8px] font-black text-gray-400 uppercase tracking-widest absolute -top-2 left-2 bg-white px-1">Max ($)</label>
                        <input 
                          type="number" 
                          value={tier.maxSpend === null ? '' : tier.maxSpend} 
                          onChange={e => updateTier(tier.id, 'maxSpend', e.target.value === '' ? null : parseFloat(e.target.value))}
                          placeholder="∞"
                          className="w-full bg-white/60 border border-indigo-50 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-[2] relative">
                        <label className="text-[8px] font-black text-gray-400 uppercase tracking-widest absolute -top-2 left-2 bg-white px-1">Cashback Rule</label>
                        <select 
                          value={tier.ruleType} 
                          onChange={e => updateTier(tier.id, 'ruleType', e.target.value as TierRuleType)}
                          className="w-full bg-white/60 border border-indigo-50 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none appearance-none"
                        >
                          <option value="none">No cashback</option>
                          <option value="fixed_amount">Fixed dollar amount</option>
                          <option value="fixed_rate">Fixed rate for eligible</option>
                          <option value="individual_rate">Individual category rate</option>
                        </select>
                      </div>
                      {['fixed_amount', 'fixed_rate'].includes(tier.ruleType) && (
                        <div className="flex-1 relative">
                          <label className="text-[8px] font-black text-gray-400 uppercase tracking-widest absolute -top-2 left-2 bg-white px-1">
                            {tier.ruleType === 'fixed_amount' ? 'Value ($)' : 'Rate (%)'}
                          </label>
                          <div className="relative">
                            {tier.ruleType === 'fixed_amount' && <span className="absolute left-4 top-3 text-gray-400 font-bold text-sm">$</span>}
                            <input 
                              type="number" 
                              value={tier.ruleValue} 
                              onChange={e => updateTier(tier.id, 'ruleValue', parseFloat(e.target.value) || 0)}
                              className={`w-full bg-white/60 border border-indigo-50 rounded-xl py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none ${tier.ruleType === 'fixed_amount' ? 'pl-8 pr-4' : 'pl-4 pr-10'}`}
                            />
                            {tier.ruleType === 'fixed_rate' && <span className="absolute right-4 top-3 text-gray-400 font-bold text-sm">%</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
