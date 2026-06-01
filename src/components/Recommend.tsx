import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context';
import { Card } from '../types';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export const Recommend: React.FC = () => {
  const { categories, cards, transactions, addTransaction } = useAppContext();
  const [amount, setAmount] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>(categories[0]?.id || '');
  const [details, setDetails] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [recordedCardId, setRecordedCardId] = useState<string | null>(null);

  const parsedAmount = parseFloat(amount) || 0;

  const recommendations = useMemo(() => {
    if (!parsedAmount || !categoryId) return [];

    const results: { card: Card; reason: string }[] = [];
    const addedCardIds = new Set<string>();

    const addRec = (card: Card | undefined, reason: string) => {
      if (card && !addedCardIds.has(card.id)) {
        results.push({ card, reason });
        addedCardIds.add(card.id);
      }
    };

    const maybank = cards.find(c => c.id === 'maybank' || c.name.toLowerCase().includes('maybank'));
    const uob = cards.find(c => c.id === 'uob' || c.name.toLowerCase().includes('uob'));
    const scb = cards.find(c => c.id === 'scb' || c.name.toLowerCase().includes('scb') || c.name.toLowerCase().includes('bonus saver'));
    const citi = cards.find(c => c.id === 'citi' || c.name.toLowerCase().includes('citi'));

    const transactionDate = new Date(date);
    const currentMonthTxns = transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === transactionDate.getMonth() && d.getFullYear() === transactionDate.getFullYear();
    });

    const getSpend = (cardId: string) => currentMonthTxns.filter(t => t.cardId === cardId).reduce((sum, t) => sum + t.amount, 0);
    const getCatSpend = (cardId: string, catId: string) => currentMonthTxns.filter(t => t.cardId === cardId && t.categoryId === catId).reduce((sum, t) => sum + t.amount, 0);

    // 0. Super Priority: UOB for Shopee, McDonald, and Grab (High Rate)
    const currentCategory = categories.find(c => c.id === categoryId);
    const catName = currentCategory?.name.toLowerCase() || '';
    const isUobPriorityCategory = catName === 'shopee' || catName === 'grab' || catName === 'mcdonald';
    
    if (isUobPriorityCategory && uob) {
      const rateConfig = uob.categoryRates[categoryId];
      if (rateConfig && rateConfig.rate > 7.5) {
        addRec(uob, `Shopee/McDonald/Grab Priority: High category cashback rate (${rateConfig.rate}%).`);
      }
    }

    // 1. Prioritize Maybank if categories are eligible and under cap
    if (maybank) {
      const rateConfig = maybank.categoryRates[categoryId];
      if (rateConfig && rateConfig.rate > 0) {
        const catSpend = getCatSpend(maybank.id, categoryId);
        if (!rateConfig.cap || (catSpend + parsedAmount <= rateConfig.cap)) {
          addRec(maybank, `Eligible category (${rateConfig.rate}%) and under monthly cap.`);
        }
      }
    }

    // 2. else prioritize UOB if category above 7.5% (for other categories)
    if (uob && !isUobPriorityCategory) {
      const rateConfig = uob.categoryRates[categoryId];
      if (rateConfig && rateConfig.rate > 7.5) {
        addRec(uob, `High category cashback rate (${rateConfig.rate}% > 7.5%).`);
      }
    }

    // 3. else prioritize Bonus Saver until 1000
    if (scb) {
      const spend = getSpend(scb.id);
      if (spend + parsedAmount <= 1000) {
        addRec(scb, `Hitting Bonus Saver minimum spend ($${spend + parsedAmount} / $1000).`);
      }
    }

    // 4. else Citi
    if (citi) {
      addRec(citi, `Fallback card for general spend.`);
    }

    // Add any remaining cards
    cards.forEach(c => {
      if (!addedCardIds.has(c.id)) {
        const rateConfig = c.categoryRates[categoryId];
        const rateStr = rateConfig && rateConfig.rate > 0 ? ` (${rateConfig.rate}% cashback)` : '';
        addRec(c, `Alternative option${rateStr}.`);
      }
    });

    return results;
  }, [parsedAmount, categoryId, cards, transactions]);

  const handleRecord = (cardId: string) => {
    if (!parsedAmount) return;
    addTransaction({
      categoryId,
      amount: parsedAmount,
      details,
      cardId,
      date: new Date(date).toISOString()
    });
    setAmount('');
    setDetails('');
    // setDate(new Date().toISOString().split('T')[0]); // Optional: reset date or keep it
    setRecordedCardId(cardId);
    setTimeout(() => setRecordedCardId(null), 3000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="glass-card p-6 rounded-2xl space-y-5">
        <h2 className="text-xl font-bold text-gray-900 tracking-tight">New Purchase</h2>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
          <select 
            value={categoryId} 
            onChange={e => setCategoryId(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Transaction Date</label>
          <input 
            type="date" 
            value={date} 
            onChange={e => setDate(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Spend Amount ($)</label>
          <input 
            type="number" 
            inputMode="decimal"
            value={amount} 
            onChange={e => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Transaction Details (Optional)</label>
          <input 
            type="text" 
            value={details} 
            onChange={e => setDetails(e.target.value)}
            placeholder="e.g., Dinner at McDonald's"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {recommendations.length > 0 && parsedAmount > 0 && (
        <div className="space-y-4">
          <div className="bg-indigo-600 p-6 rounded-2xl shadow-xl shadow-indigo-200 space-y-4">
            <div className="flex items-start gap-4">
              <div className="bg-white/20 text-white p-2 rounded-xl backdrop-blur-sm">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-indigo-100 uppercase tracking-[0.2em]">Best Card to Use</h3>
                <p className="text-2xl font-black text-white leading-tight mt-1">{recommendations[0].card.name}</p>
                <p className="text-sm text-indigo-100/90 mt-2 leading-relaxed">{recommendations[0].reason}</p>
              </div>
            </div>
            
            <button 
              onClick={() => handleRecord(recommendations[0].card.id)}
              className="w-full bg-white hover:bg-gray-100 text-indigo-600 font-bold py-4 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg"
            >
              {recordedCardId === recommendations[0].card.id ? 'Recorded!' : 'Confirm & Record Transaction'}
            </button>
          </div>

          {recommendations.length > 1 && (
            <div className="space-y-3">
              <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] px-1 mt-6">Alternative Options</h3>
              {recommendations.slice(1).map(rec => (
                <div key={rec.card.id} className="glass-card p-5 rounded-2xl flex flex-col gap-4">
                  <div>
                    <p className="font-bold text-gray-900 text-lg">{rec.card.name}</p>
                    <p className="text-sm text-gray-500 mt-1 leading-relaxed">{rec.reason}</p>
                  </div>
                  <button 
                    onClick={() => handleRecord(rec.card.id)}
                    className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold py-3 rounded-xl transition-all active:scale-95 text-sm"
                  >
                    {recordedCardId === rec.card.id ? 'Recorded!' : 'Use this card instead'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {recommendations.length === 0 && parsedAmount > 0 && (
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 flex items-center gap-3 text-amber-800">
          <AlertCircle size={20} />
          <p className="text-sm">Please add cards in settings to get recommendations.</p>
        </div>
      )}
    </div>
  );
};
