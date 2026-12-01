import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleHarakaPayBalance,
  handleHarakaPayCollect,
  handleHarakaPayStatus,
  handleHarakaPayWebhook,
  handleLiveFixtures,
} from './server/backend.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));
  const port = Number(process.env.PORT || 3000);

  app.get('/api/live-fixtures', async (req, res) => {
    await handleLiveFixtures(req, res);
  });

  app.post('/api/payments/harakapay/collect', async (req, res) => {
    await handleHarakaPayCollect(req, res);
  });

  app.get('/api/payments/harakapay/status/:orderId', async (req, res) => {
    await handleHarakaPayStatus(req, res, req.params.orderId);
  });

  app.post('/api/payments/harakapay/webhook', async (req, res) => {
    await handleHarakaPayWebhook(req, res);
  });

  app.get('/api/payments/harakapay/balance', async (req, res) => {
    await handleHarakaPayBalance(req, res);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`OMUHBET server listening on http://0.0.0.0:${port}`);
  });
}

startServer();

