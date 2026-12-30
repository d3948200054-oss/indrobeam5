import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import jwt from 'jsonwebtoken';
import { optionalAuth, requireAuth } from './src/middleware/auth.js';
import {
  RepositoryError,
  countItemsOwnedByUser,
  createCategory,
  createItem,
  deleteCategory,
  deleteItem,
  getItemById,
  getOrCreateUser,
  listCategories,
  listItems,
  updateItem,
} from './src/db/repository.js';
import {
  createCategorySchema,
  createItemSchema,
  formatZodIssues,
  idParamSchema,
  listItemsQuerySchema,
  patchItemSchema,
  updateItemSchema,
} from './src/shared/validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

function handleRouteError(res, error, fallbackMessage) {
  if (error instanceof RepositoryError) {
    res.status(error.statusCode).json({ error: error.code, message: error.message });
    return;
  }
  console.error(fallbackMessage, error);
  res.status(500).json({ error: 'INTERNAL_SERVER_ERROR', message: fallbackMessage });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // JSON parse error handler
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'INVALID_JSON', message: 'Request body must be valid JSON.' });
      return;
    }
    next(err);
  });

  // ─── Auth: issue a JWT token ─────────────────────────────────────────────────
  // POST /api/auth/login  { uid, email, displayName? }  → { token }
  app.post('/api/auth/login', (req, res) => {
    const { uid, email, displayName } = req.body ?? {};
    if (!uid || typeof uid !== 'string' || !email || typeof email !== 'string') {
      return res.status(400).json({ error: 'BAD_REQUEST', message: 'uid and email are required.' });
    }
    const payload = { uid, email, ...(displayName ? { name: displayName } : {}) };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token });
  });

  // ─── Health ───────────────────────────────────────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'catalog-api' });
  });

  // ─── User profile ─────────────────────────────────────────────────────────────
  app.get('/api/me', requireAuth, async (req, res) => {
    try {
      const { uid, email, name: displayName } = req.user;
      const user = await getOrCreateUser(uid, email, typeof displayName === 'string' ? displayName : undefined);
      const ownedItemCount = await countItemsOwnedByUser(user.id);
      res.json({ id: user.id, uid: user.uid, email: user.email, displayName: user.displayName, ownedItemCount });
    } catch (error) {
      handleRouteError(res, error, 'Failed to sync user profile.');
    }
  });

  // ─── Categories ───────────────────────────────────────────────────────────────
  app.get('/api/categories', async (_req, res) => {
    try {
      const rows = await listCategories();
      res.json({ data: rows });
    } catch (error) {
      handleRouteError(res, error, 'Failed to list categories.');
    }
  });

  app.post('/api/categories', requireAuth, async (req, res) => {
    const parsed = createCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid category payload.', issues: formatZodIssues(parsed.error) });
      return;
    }
    try {
      const category = await createCategory(parsed.data);
      res.status(201).json({ data: category });
    } catch (error) {
      handleRouteError(res, error, 'Failed to create category.');
    }
  });

  app.delete('/api/categories/:id', requireAuth, async (req, res) => {
    const params = idParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid category ID parameter.', issues: formatZodIssues(params.error) });
      return;
    }
    try {
      await deleteCategory(params.data.id);
      res.status(204).send();
    } catch (error) {
      handleRouteError(res, error, 'Failed to delete category.');
    }
  });

  // ─── Items ────────────────────────────────────────────────────────────────────
  app.get('/api/items', optionalAuth, async (req, res) => {
    const parsed = listItemsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid query parameters.', issues: formatZodIssues(parsed.error) });
      return;
    }
    try {
      const result = await listItems(parsed.data, req.user?.uid);
      res.json(result);
    } catch (error) {
      handleRouteError(res, error, 'Failed to fetch items.');
    }
  });

  app.get('/api/items/:id', optionalAuth, async (req, res) => {
    const params = idParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid item ID parameter.', issues: formatZodIssues(params.error) });
      return;
    }
    try {
      const item = await getItemById(params.data.id, req.user?.uid);
      if (!item) {
        res.status(404).json({ error: 'NOT_FOUND', message: `Item ${params.data.id} was not found.` });
        return;
      }
      res.json({ data: item });
    } catch (error) {
      handleRouteError(res, error, 'Failed to fetch item.');
    }
  });

  app.post('/api/items', requireAuth, async (req, res) => {
    const parsed = createItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid item payload.', issues: formatZodIssues(parsed.error) });
      return;
    }
    try {
      const { uid, email, name: displayName } = req.user;
      const user = await getOrCreateUser(uid, email, typeof displayName === 'string' ? displayName : undefined);
      const item = await createItem(parsed.data, user.id);
      res.status(201).json({ data: item });
    } catch (error) {
      handleRouteError(res, error, 'Failed to create item.');
    }
  });

  app.put('/api/items/:id', requireAuth, async (req, res) => {
    const params = idParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid item ID parameter.', issues: formatZodIssues(params.error) });
      return;
    }
    const parsed = updateItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid item payload.', issues: formatZodIssues(parsed.error) });
      return;
    }
    try {
      const { uid, email, name: displayName } = req.user;
      const user = await getOrCreateUser(uid, email, typeof displayName === 'string' ? displayName : undefined);
      const item = await updateItem(params.data.id, parsed.data, user.id);
      res.json({ data: item });
    } catch (error) {
      handleRouteError(res, error, 'Failed to replace item.');
    }
  });

  app.patch('/api/items/:id', requireAuth, async (req, res) => {
    const params = idParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid item ID parameter.', issues: formatZodIssues(params.error) });
      return;
    }
    const parsed = patchItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid patch payload.', issues: formatZodIssues(parsed.error) });
      return;
    }
    try {
      const { uid, email, name: displayName } = req.user;
      const user = await getOrCreateUser(uid, email, typeof displayName === 'string' ? displayName : undefined);
      const item = await updateItem(params.data.id, parsed.data, user.id);
      res.json({ data: item });
    } catch (error) {
      handleRouteError(res, error, 'Failed to update item.');
    }
  });

  app.delete('/api/items/:id', requireAuth, async (req, res) => {
    const params = idParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid item ID parameter.', issues: formatZodIssues(params.error) });
      return;
    }
    try {
      const { uid, email, name: displayName } = req.user;
      const user = await getOrCreateUser(uid, email, typeof displayName === 'string' ? displayName : undefined);
      await deleteItem(params.data.id, user.id);
      res.status(204).send();
    } catch (error) {
      handleRouteError(res, error, 'Failed to delete item.');
    }
  });

  // Unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'NOT_FOUND', message: 'API endpoint not found.' });
  });

  // Vite in dev, static in production
  if (!isProduction) {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CatalogAPI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
