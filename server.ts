import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  adjustProductQuantity,
  authenticateWithPassword,
  bootstrapInitialAdmin,
  createEmployeeUser,
  createProduct,
  deleteEmployeeUser,
  deleteProduct,
  getAuthStatus,
  getDashboardData,
  issueProductToRecipient,
  listActivityLogs,
  listLoans,
  listProducts,
  listUsers,
  returnLoanToWarehouse,
  syncFirebaseUser,
  updateProduct,
} from './src/db/queries.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { createSessionToken } from './src/lib/security.ts';
import { type AuthRequest, requireAdmin, requireAuth } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Auth status (checks if initial admin setup is needed)
app.get('/api/auth/status', async (_req: Request, res: Response) => {
  try {
    const status = await getAuthStatus();
    res.json(status);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to check auth status' });
  }
});

// One-time initial admin setup (locked once an admin exists or env admin is configured)
app.post('/api/auth/setup-admin', async (req: Request, res: Response) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || username.trim().length < 3 || username.trim().length > 40) {
    return res.status(400).json({ error: 'Username must be between 3 and 40 characters.' });
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
  }

  try {
    const admin = await bootstrapInitialAdmin(username, password);
    const token = createSessionToken({
      userId: admin.id,
      username: admin.username,
      role: admin.role,
    });
    res.status(201).json({ token, user: admin });
  } catch (error: any) {
    if (
      error?.message === 'ADMIN_ALREADY_EXISTS' ||
      error?.message === 'ADMIN_ALREADY_CONFIGURED'
    ) {
      return res.status(409).json({ error: 'Administrator account is already configured.' });
    }
    res.status(500).json({ error: error.message || 'Failed to set up administrator account.' });
  }
});

// Username & password login
app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const user = await authenticateWithPassword(username, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    const token = createSessionToken({
      userId: user.id,
      username: user.username,
      role: user.role,
    });
    res.json({ token, user });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Login failed.' });
  }
});

// Firebase Google Sign-In verification & user sync
app.post('/api/auth/firebase', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Firebase token.' });
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const user = await syncFirebaseUser(decoded.uid, decoded.email, decoded.name);
    res.json({ user });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED_GOOGLE_ACCOUNT') {
      return res.status(403).json({
        error: 'Access denied. Only authorized warehouse employees can access AMANAH.',
      });
    }
    res.status(401).json({ error: 'Failed to verify Google sign-in.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ user: req.authUser });
});

// Employee accounts management (Admin only)
app.get('/api/users', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const staff = await listUsers();
    res.json({ users: staff });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load staff list.' });
  }
});

app.post('/api/users', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const { username, password, email, role } = req.body ?? {};
  if (typeof username !== 'string' || username.trim().length < 3 || username.trim().length > 40) {
    return res.status(400).json({ error: 'Username must be between 3 and 40 characters.' });
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
  }
  if (email !== undefined && email !== null && typeof email !== 'string') {
    return res.status(400).json({ error: 'Invalid email format.' });
  }

  try {
    const created = await createEmployeeUser({
      username,
      password,
      email: typeof email === 'string' && email.trim() ? email : undefined,
      role: role === 'admin' ? 'admin' : 'employee',
    });
    res.status(201).json({ user: created });
  } catch (error: any) {
    if (error?.message === 'DUPLICATE_USER') {
      return res.status(409).json({ error: 'Username or email already exists.' });
    }
    res.status(500).json({ error: error.message || 'Failed to create employee account.' });
  }
});

app.delete('/api/users/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }

  try {
    await deleteEmployeeUser(id, req.authUser!.id);
    res.json({ ok: true });
  } catch (error: any) {
    if (error?.message === 'CANNOT_DELETE_SELF') {
      return res.status(400).json({ error: 'You cannot delete your own active account.' });
    }
    if (error?.message === 'LAST_ADMIN') {
      return res.status(400).json({ error: 'Cannot delete the last administrator account.' });
    }
    if (error?.message === 'USER_NOT_FOUND') {
      return res.status(404).json({ error: 'Employee account not found.' });
    }
    res.status(500).json({ error: error.message || 'Failed to delete account.' });
  }
});

// Dashboard summary
app.get('/api/dashboard', requireAuth, async (_req: AuthRequest, res: Response) => {
  try {
    const summary = await getDashboardData();
    res.json(summary);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load dashboard.' });
  }
});

// Products CRUD & Quantity Management
app.get('/api/products', requireAuth, async (req: AuthRequest, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  try {
    const data = await listProducts(search, category);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch products.' });
  }
});

app.post('/api/products', requireAuth, async (req: AuthRequest, res: Response) => {
  const { nameAr, nameEn, category, quantity, unit, description, imageUrl } = req.body ?? {};
  const cleanAr = typeof nameAr === 'string' ? nameAr.trim() : '';
  const cleanEn = typeof nameEn === 'string' ? nameEn.trim() : '';

  if (!cleanAr && !cleanEn) {
    return res.status(400).json({ error: 'Product name is required.' });
  }
  const parsedQty = Number(quantity ?? 0);
  if (!Number.isFinite(parsedQty) || parsedQty < 0) {
    return res.status(400).json({ error: 'Quantity cannot be negative.' });
  }

  try {
    const created = await createProduct(
      {
        nameAr: cleanAr || cleanEn,
        nameEn: cleanEn || cleanAr,
        category: typeof category === 'string' && category.trim() ? category : 'General',
        quantity: Math.floor(parsedQty),
        unit: typeof unit === 'string' && unit.trim() ? unit : 'Piece',
        description: typeof description === 'string' ? description : '',
        imageUrl: typeof imageUrl === 'string' ? imageUrl : '',
      },
      { id: req.authUser!.id, username: req.authUser!.username }
    );
    res.status(201).json({ product: created });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create product.' });
  }
});

app.put('/api/products/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid product ID.' });
  }

  const { nameAr, nameEn, category, quantity, unit, description, imageUrl } = req.body ?? {};
  const cleanAr = typeof nameAr === 'string' ? nameAr.trim() : '';
  const cleanEn = typeof nameEn === 'string' ? nameEn.trim() : '';

  if (!cleanAr && !cleanEn) {
    return res.status(400).json({ error: 'Product name is required.' });
  }
  const parsedQty = Number(quantity);
  if (!Number.isFinite(parsedQty) || parsedQty < 0) {
    return res.status(400).json({ error: 'Quantity cannot be negative.' });
  }

  try {
    const updated = await updateProduct(
      id,
      {
        nameAr: cleanAr || cleanEn,
        nameEn: cleanEn || cleanAr,
        category: typeof category === 'string' && category.trim() ? category : 'General',
        quantity: Math.floor(parsedQty),
        unit: typeof unit === 'string' && unit.trim() ? unit : 'Piece',
        description: typeof description === 'string' ? description : '',
        imageUrl: typeof imageUrl === 'string' ? imageUrl : '',
      },
      { id: req.authUser!.id, username: req.authUser!.username }
    );
    res.json({ product: updated });
  } catch (error: any) {
    if (error?.message === 'NEGATIVE_QUANTITY') {
      return res.status(400).json({ error: 'Quantity cannot be negative.' });
    }
    if (error?.message === 'PRODUCT_NOT_FOUND') {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.status(500).json({ error: error.message || 'Failed to update product.' });
  }
});

app.patch('/api/products/:id/quantity', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid product ID.' });
  }

  const delta = Number(req.body?.delta);
  if (!Number.isInteger(delta) || delta === 0) {
    return res.status(400).json({ error: 'Quantity change must be a non-zero integer.' });
  }

  try {
    const updated = await adjustProductQuantity(id, delta, {
      id: req.authUser!.id,
      username: req.authUser!.username,
    });
    res.json({ product: updated });
  } catch (error: any) {
    if (error?.message === 'NEGATIVE_QUANTITY') {
      return res.status(400).json({ error: 'Quantity cannot become negative.' });
    }
    if (error?.message === 'PRODUCT_NOT_FOUND') {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.status(500).json({ error: error.message || 'Failed to adjust quantity.' });
  }
});

// Issue product to a recipient/client (with name, phone, usage duration)
app.post('/api/products/:id/issue', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid product ID.' });
  }

  const { quantity, recipientName, recipientPhone, usageDuration, notes } = req.body ?? {};
  const parsedQty = Number(quantity ?? 1);
  if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
    return res.status(400).json({ error: 'Issued quantity must be at least 1.' });
  }
  if (typeof recipientName !== 'string' || recipientName.trim().length < 2 || recipientName.trim().length > 120) {
    return res.status(400).json({ error: 'Client name is required.' });
  }
  if (typeof recipientPhone !== 'string' || recipientPhone.trim().length < 5 || recipientPhone.trim().length > 40) {
    return res.status(400).json({ error: 'Valid phone number is required.' });
  }
  if (typeof usageDuration !== 'string' || !usageDuration.trim() || usageDuration.trim().length > 80) {
    return res.status(400).json({ error: 'Usage duration is required.' });
  }

  try {
    const result = await issueProductToRecipient(
      id,
      {
        quantity: parsedQty,
        recipientName,
        recipientPhone,
        usageDuration,
        notes: typeof notes === 'string' ? notes.slice(0, 300) : '',
      },
      { id: req.authUser!.id, username: req.authUser!.username }
    );
    res.status(201).json(result);
  } catch (error: any) {
    if (error?.message === 'INSUFFICIENT_QUANTITY') {
      return res.status(400).json({ error: 'Requested quantity exceeds available stock.' });
    }
    if (error?.message === 'PRODUCT_NOT_FOUND') {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.status(500).json({ error: error.message || 'Failed to issue product.' });
  }
});

// Loans / Issued items list & return
app.get('/api/loans', requireAuth, async (req: AuthRequest, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  try {
    const items = await listLoans(status, search);
    res.json({ loans: items });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load issued items.' });
  }
});

app.post('/api/loans/:id/return', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid loan ID.' });
  }

  const { quantity, returnNotes } = req.body ?? {};
  const parsedQty = quantity !== undefined ? Number(quantity) : undefined;
  if (parsedQty !== undefined && (!Number.isInteger(parsedQty) || parsedQty <= 0)) {
    return res.status(400).json({ error: 'Returned quantity must be at least 1.' });
  }

  try {
    const updated = await returnLoanToWarehouse(
      id,
      {
        quantity: parsedQty,
        returnNotes: typeof returnNotes === 'string' ? returnNotes.slice(0, 300) : '',
      },
      {
        id: req.authUser!.id,
        username: req.authUser!.username,
      }
    );
    res.json({ loan: updated });
  } catch (error: any) {
    if (error?.message === 'LOAN_NOT_FOUND') {
      return res.status(404).json({ error: 'Record not found.' });
    }
    if (error?.message === 'LOAN_ALREADY_RETURNED') {
      return res.status(400).json({ error: 'Item was already returned.' });
    }
    if (error?.message === 'INVALID_RETURN_QUANTITY') {
      return res.status(400).json({ error: 'Returned quantity exceeds active loan quantity.' });
    }
    res.status(500).json({ error: error.message || 'Failed to return item.' });
  }
});

app.delete('/api/products/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid product ID.' });
  }

  try {
    await deleteProduct(id, {
      id: req.authUser!.id,
      username: req.authUser!.username,
    });
    res.json({ ok: true });
  } catch (error: any) {
    if (error?.message === 'PRODUCT_NOT_FOUND') {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.status(500).json({ error: error.message || 'Failed to delete product.' });
  }
});

// Activity Logs
app.get('/api/activities', requireAuth, async (_req: AuthRequest, res: Response) => {
  try {
    const activities = await listActivityLogs(100);
    res.json({ activities });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load activity log.' });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
  const port = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API route not found' });
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AMANAH Warehouse server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
