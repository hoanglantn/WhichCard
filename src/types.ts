export interface Category {
  id: string;
  name: string;
}

export type TierRuleType = 'none' | 'fixed_amount' | 'fixed_rate' | 'individual_rate';

export interface Tier {
  id: string;
  minSpend: number;
  maxSpend: number | null; // null means no upper limit
  ruleType: TierRuleType;
  ruleValue: number;
}

export interface CategoryRate {
  rate: number;
  cap: number | null; // null means no cap
}

export interface Card {
  id: string;
  name: string;
  categoryRates: Record<string, CategoryRate>; // categoryId -> rate config
  tiers: Tier[];
}

export interface Transaction {
  id: string;
  date: string; // ISO string
  categoryId: string;
  amount: number;
  details: string;
  cardId: string;
}
