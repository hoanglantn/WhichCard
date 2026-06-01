import React, { createContext, useContext, useState, useEffect } from 'react';
import { Category, Card, Transaction } from './types';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot 
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { auth, db } from './firebase';

const defaultCategories: Category[] = [
  { id: 'c1', name: 'Groceries' },
  { id: 'c2', name: 'McDonald' },
  { id: 'c3', name: 'Dining & restaurants' },
  { id: 'c4', name: 'Shopee' },
  { id: 'c5', name: 'Online shopping' },
  { id: 'c6', name: 'Grab' },
  { id: 'c7', name: 'Transportation' },
  { id: 'c8', name: 'Entertainment' },
  { id: 'c9', name: 'Utilities' },
  { id: 'c10', name: 'Others' },
];

const defaultCards: Card[] = [
  {
    id: 'maybank',
    name: 'Maybank Family & Friend',
    categoryRates: {},
    tiers: []
  },
  {
    id: 'scb',
    name: 'SCB Bonus Saver',
    categoryRates: {},
    tiers: []
  },
  {
    id: 'uob',
    name: 'UOB One card',
    categoryRates: {},
    tiers: []
  },
  {
    id: 'citi',
    name: 'Citibank',
    categoryRates: {},
    tiers: []
  }
];

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface AppContextType {
  categories: Category[];
  cards: Card[];
  transactions: Transaction[];
  addTransaction: (t: Omit<Transaction, 'id'> & { date?: string }) => Promise<void>;
  addCategory: (name: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  updateCard: (card: Card) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  currentUser: User | null;
  authLoading: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  importBackup: (data: { categories: Category[]; cards: Card[]; transactions: Transaction[] }) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [categories, setCategories] = useState<Category[]>(defaultCategories);
  const [cards, setCards] = useState<Card[]>(defaultCards);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Monitor Authentication Session
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  // Sync Categories
  useEffect(() => {
    if (authLoading) return;

    if (!currentUser) {
      const localCats = localStorage.getItem('wc_categories');
      if (localCats) {
        setCategories(JSON.parse(localCats));
      } else {
        setCategories(defaultCategories);
      }
      return;
    }

    const path = `users/${currentUser.uid}/categories`;
    const unsubscribe = onSnapshot(
      collection(db, path),
      (snapshot) => {
        const list: Category[] = [];
        snapshot.forEach((doc) => {
          list.push(doc.data() as Category);
        });
        if (list.length === 0) {
          // Sync defaults to cloud
          defaultCategories.forEach(async (cat) => {
            try {
              await setDoc(doc(db, `users/${currentUser.uid}/categories`, cat.id), cat);
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/categories/${cat.id}`);
            }
          });
          setCategories(defaultCategories);
        } else {
          setCategories(list);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsubscribe;
  }, [currentUser, authLoading]);

  // Sync Cards
  useEffect(() => {
    if (authLoading) return;

    if (!currentUser) {
      const localCards = localStorage.getItem('wc_cards');
      if (localCards) {
        setCards(JSON.parse(localCards));
      } else {
        setCards(defaultCards);
      }
      return;
    }

    const path = `users/${currentUser.uid}/cards`;
    const unsubscribe = onSnapshot(
      collection(db, path),
      (snapshot) => {
        const list: Card[] = [];
        snapshot.forEach((doc) => {
          list.push(doc.data() as Card);
        });
        if (list.length === 0) {
          defaultCards.forEach(async (card) => {
            try {
              await setDoc(doc(db, `users/${currentUser.uid}/cards`, card.id), card);
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/cards/${card.id}`);
            }
          });
          setCards(defaultCards);
        } else {
          setCards(list);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsubscribe;
  }, [currentUser, authLoading]);

  // Sync Transactions
  useEffect(() => {
    if (authLoading) return;

    if (!currentUser) {
      const localTxns = localStorage.getItem('wc_transactions');
      if (localTxns) {
        setTransactions(JSON.parse(localTxns));
      } else {
        setTransactions([]);
      }
      return;
    }

    const path = `users/${currentUser.uid}/transactions`;
    const unsubscribe = onSnapshot(
      collection(db, path),
      (snapshot) => {
        const list: Transaction[] = [];
        snapshot.forEach((doc) => {
          list.push(doc.data() as Transaction);
        });
        list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setTransactions(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsubscribe;
  }, [currentUser, authLoading]);

  // Update Offline Backups in local mode
  useEffect(() => {
    if (!currentUser && !authLoading) {
      localStorage.setItem('wc_transactions', JSON.stringify(transactions));
      localStorage.setItem('wc_cards', JSON.stringify(cards));
      localStorage.setItem('wc_categories', JSON.stringify(categories));
    }
  }, [transactions, cards, categories, currentUser, authLoading]);

  // Migrate offline data to newly logged in user accounts
  const migrateLocalDataToCloud = async (userId: string) => {
    try {
      const localTxns = localStorage.getItem('wc_transactions');
      const localCards = localStorage.getItem('wc_cards');
      const localCats = localStorage.getItem('wc_categories');

      const parsedTxns = localTxns ? JSON.parse(localTxns) : [];
      const parsedCards = localCards ? JSON.parse(localCards) : [];
      const parsedCats = localCats ? JSON.parse(localCats) : [];

      const hasCustomCats = parsedCats.length > 0 && JSON.stringify(parsedCats) !== JSON.stringify(defaultCategories);
      const hasCustomCards = parsedCards.some((c: Card) => Object.keys(c.categoryRates).length > 0 || c.tiers.length > 0);
      const hasTxns = parsedTxns.length > 0;

      if (hasCustomCats || hasCustomCards || hasTxns) {
        console.log('Migrating local database entries to Cloud Firestore...');
        for (const cat of parsedCats) {
          await setDoc(doc(db, `users/${userId}/categories`, cat.id), cat);
        }
        for (const card of parsedCards) {
          await setDoc(doc(db, `users/${userId}/cards`, card.id), card);
        }
        for (const txn of parsedTxns) {
          await setDoc(doc(db, `users/${userId}/transactions`, txn.id), txn);
        }
        console.log('Migration complete');
      }
    } catch (err) {
      console.error('Data migration failed:', err);
    }
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const result = await signInWithPopup(auth, provider);
      if (result.user) {
        await setDoc(doc(db, 'users', result.user.uid), {
          uid: result.user.uid,
          email: result.user.email || ''
        }, { merge: true });
        
        await migrateLocalDataToCloud(result.user.uid);
      }
    } catch (error) {
      console.error("Google Auth failed: ", error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed: ", error);
    }
  };

  const importBackup = async (data: { categories: Category[]; cards: Card[]; transactions: Transaction[] }) => {
    if (currentUser) {
      for (const cat of data.categories) {
        await setDoc(doc(db, `users/${currentUser.uid}/categories`, cat.id), cat);
      }
      for (const card of data.cards) {
        await setDoc(doc(db, `users/${currentUser.uid}/cards`, card.id), card);
      }
      for (const txn of data.transactions) {
        await setDoc(doc(db, `users/${currentUser.uid}/transactions`, txn.id), txn);
      }
    } else {
      setCategories(data.categories);
      setCards(data.cards);
      setTransactions(data.transactions);
    }
  };

  const addTransaction = async (t: Omit<Transaction, 'id'> & { date?: string }) => {
    const newTxn: Transaction = {
      ...t,
      id: Math.random().toString(36).substring(2, 9),
      date: t.date || new Date().toISOString()
    };
    if (!currentUser) {
      setTransactions(prev => [newTxn, ...prev]);
      return;
    }

    const path = `users/${currentUser.uid}/transactions/${newTxn.id}`;
    try {
      await setDoc(doc(db, `users/${currentUser.uid}/transactions`, newTxn.id), newTxn);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const addCategory = async (name: string) => {
    const newCat = { id: Math.random().toString(36).substring(2, 9), name };
    if (!currentUser) {
      setCategories(prev => [...prev, newCat]);
      return;
    }

    const path = `users/${currentUser.uid}/categories/${newCat.id}`;
    try {
      await setDoc(doc(db, `users/${currentUser.uid}/categories`, newCat.id), newCat);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteCategory = async (id: string) => {
    if (!currentUser) {
      setCategories(prev => prev.filter(c => c.id !== id));
      return;
    }

    const path = `users/${currentUser.uid}/categories/${id}`;
    try {
      await deleteDoc(doc(db, `users/${currentUser.uid}/categories`, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const updateCard = async (card: Card) => {
    if (!currentUser) {
      setCards(prev => prev.map(c => c.id === card.id ? card : c));
      return;
    }

    const path = `users/${currentUser.uid}/cards/${card.id}`;
    try {
      await setDoc(doc(db, `users/${currentUser.uid}/cards`, card.id), card);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteTransaction = async (id: string) => {
    if (!currentUser) {
      setTransactions(prev => prev.filter(t => t.id !== id));
      return;
    }

    const path = `users/${currentUser.uid}/transactions/${id}`;
    try {
      await deleteDoc(doc(db, `users/${currentUser.uid}/transactions`, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  return (
    <AppContext.Provider value={{ 
      categories, 
      cards, 
      transactions, 
      addTransaction, 
      addCategory, 
      deleteCategory, 
      updateCard, 
      deleteTransaction,
      currentUser,
      authLoading,
      loginWithGoogle,
      logout,
      importBackup
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
};
