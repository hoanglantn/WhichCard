import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { JSONFilePreset } from 'lowdb/node';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const defaultData = {
  categories: [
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
  ],
  cards: [
    { id: 'maybank', name: 'Maybank Family & Friend', categoryRates: {}, tiers: [] },
    { id: 'scb', name: 'SCB Bonus Saver', categoryRates: {}, tiers: [] },
    { id: 'uob', name: 'UOB One card', categoryRates: {}, tiers: [] },
    { id: 'citi', name: 'Citibank', categoryRates: {}, tiers: [] }
  ],
  transactions: []
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  console.log(`Starting server. NODE_ENV: ${process.env.NODE_ENV}`);

  // Health check - ABSOLUTELY TOP
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'ok', 
      time: new Date().toISOString(),
      env: process.env.NODE_ENV,
      cwd: process.cwd()
    });
  });

  app.use(express.json());

  let db;
  try {
    const dbPath = path.resolve(process.cwd(), 'db.json');
    db = await JSONFilePreset(dbPath, defaultData);
  } catch (error) {
    console.error('DB init failed:', error);
    db = { data: defaultData, write: async () => {} };
  }

  // API Routes
  app.get('/api/data', (_req, res) => res.json(db.data));
  app.post('/api/transactions', async (req, res) => {
    db.data.transactions.unshift(req.body);
    await db.write();
    res.json(req.body);
  });
  app.delete('/api/transactions/:id', async (req, res) => {
    db.data.transactions = db.data.transactions.filter(t => t.id !== req.params.id);
    await db.write();
    res.sendStatus(200);
  });
  app.post('/api/categories', async (req, res) => {
    db.data.categories.push(req.body);
    await db.write();
    res.json(req.body);
  });
  app.delete('/api/categories/:id', async (req, res) => {
    db.data.categories = db.data.categories.filter(c => c.id !== req.params.id);
    await db.write();
    res.sendStatus(200);
  });
  app.put('/api/cards/:id', async (req, res) => {
    db.data.cards = db.data.cards.map(c => c.id === req.params.id ? req.body : c);
    await db.write();
    res.json(req.body);
  });
  app.post('/api/sync', async (req, res) => {
    const { categories, cards, transactions } = req.body;
    if (categories) db.data.categories = categories;
    if (cards) db.data.cards = cards;
    if (transactions) db.data.transactions = transactions;
    await db.write();
    res.json({ status: 'synced' });
  });

  const distPath = path.resolve(process.cwd(), 'dist');
  const indexExists = fs.existsSync(path.join(distPath, 'index.html'));
  
  console.log(`indexExists: ${indexExists}`);

  if (indexExists) {
    console.log(`Production mode: Serving static files from ${distPath}`);
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api')) {
        return res.status(404).json({ error: `API route ${req.path} not found` });
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    console.log('Development mode: Starting Vite middleware');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    // Fallback for SPA routing in dev mode
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
