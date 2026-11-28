import crypto from 'node:crypto';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { activityLogs, loans, products, users } from './schema.ts';
import { hashPassword, sanitizeImageUrl, verifyPassword } from '../lib/security.ts';

export type ActionType =
  | 'PRODUCT_ADDED'
  | 'PRODUCT_UPDATED'
  | 'QUANTITY_INCREASED'
  | 'QUANTITY_DECREASED'
  | 'PRODUCT_DELETED'
  | 'PRODUCT_ISSUED'
  | 'PRODUCT_RETURNED';

export interface PublicUser {
  id: number;
  username: string;
  email: string | null;
  role: string;
  createdAt: Date;
}

export interface ProductInput {
  nameAr: string;
  nameEn: string;
  category: string;
  quantity: number;
  unit: string;
  description?: string;
  imageUrl?: string;
}

export interface IssueProductInput {
  quantity: number;
  recipientName: string;
  recipientPhone: string;
  usageDuration: string;
  notes?: string;
}

const INITIAL_PRODUCTS = [
  {
    nameEn: 'Oxygen Cylinder',
    nameAr: 'أنبوبة أكسجين',
    category: 'Medical Equipment',
    quantity: 15,
    unit: 'Piece',
    description: 'أنبوبة أكسجين طبية.',
    imageUrl: '/src/assets/images/oxygen_cylinder_1795817577689.jpg',
  },
  {
    nameEn: 'Medical Wheelchair',
    nameAr: 'كرسي طبي متحرك',
    category: 'Medical Equipment',
    quantity: 8,
    unit: 'Piece',
    description: 'كرسي طبي متحرك للمرضى.',
    imageUrl: '/src/assets/images/medical_wheelchair_1795817577836.jpg',
  },
];

let seededChecked = false;

export async function ensureInitialProductsSeeded(): Promise<void> {
  if (seededChecked) return;
  try {
    const [{ totalProducts }] = await db.select({ totalProducts: count() }).from(products);
    const [{ totalLogs }] = await db.select({ totalLogs: count() }).from(activityLogs);

    if (Number(totalProducts) === 0 && Number(totalLogs) === 0) {
      await db.transaction(async (tx) => {
        const [{ totalProductsInTx }] = await tx.select({ totalProductsInTx: count() }).from(products);
        if (Number(totalProductsInTx) > 0) return;

        for (const item of INITIAL_PRODUCTS) {
          await tx.insert(products).values(item);
          await tx.insert(activityLogs).values({
            userId: null,
            usernameSnapshot: 'النظام',
            productName: item.nameAr,
            actionType: 'PRODUCT_ADDED',
            quantityChange: item.quantity,
            details: '',
          });
        }
      });
    }
    seededChecked = true;
  } catch (error) {
    console.error('Database seed check failed:', error);
    throw new Error('Failed to initialize warehouse catalog.', { cause: error });
  }
}

export async function getAuthStatus(): Promise<{
  needsInitialSetup: boolean;
  envAdminConfigured: boolean;
}> {
  try {
    const envUser = process.env.ADMIN_USERNAME?.trim();
    const envPass = process.env.ADMIN_PASSWORD?.trim();
    const envAdminConfigured = Boolean(envUser && envPass);

    const existingAdmins = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'))
      .limit(1);

    return {
      needsInitialSetup: !envAdminConfigured && existingAdmins.length === 0,
      envAdminConfigured,
    };
  } catch (error) {
    console.error('Auth status query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function bootstrapInitialAdmin(
  username: string,
  password: string
): Promise<PublicUser> {
  try {
    const envPass = process.env.ADMIN_PASSWORD?.trim();
    if (envPass) {
      throw new Error('ADMIN_ALREADY_CONFIGURED');
    }

    const passwordHash = await hashPassword(password);

    const created = await db.transaction(async (tx) => {
      const existingAdmins = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.role, 'admin'))
        .limit(1);

      if (existingAdmins.length > 0) {
        throw new Error('ADMIN_ALREADY_EXISTS');
      }

      const [inserted] = await tx
        .insert(users)
        .values({
          username: username.trim(),
          password: passwordHash,
          role: 'admin',
        })
        .returning({
          id: users.id,
          username: users.username,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
        });

      return inserted;
    });

    return created;
  } catch (error: any) {
    if (
      error?.message === 'ADMIN_ALREADY_EXISTS' ||
      error?.message === 'ADMIN_ALREADY_CONFIGURED'
    ) {
      throw error;
    }
    console.error('Failed to bootstrap initial admin:', error);
    throw new Error('Failed to create administrator account.', { cause: error });
  }
}

function timingSafeTextMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function authenticateWithPassword(
  username: string,
  password: string
): Promise<PublicUser | null> {
  try {
    const cleanUsername = username.trim();
    const envAdminUser = process.env.ADMIN_USERNAME?.trim();
    const envAdminPass = process.env.ADMIN_PASSWORD;

    if (
      envAdminUser &&
      envAdminPass &&
      timingSafeTextMatch(cleanUsername, envAdminUser) &&
      timingSafeTextMatch(password, envAdminPass)
    ) {
      const [upserted] = await db
        .insert(users)
        .values({
          username: envAdminUser,
          role: 'admin',
        })
        .onConflictDoUpdate({
          target: users.username,
          set: { role: 'admin' },
        })
        .returning({
          id: users.id,
          username: users.username,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
        });
      return upserted;
    }

    const [found] = await db
      .select()
      .from(users)
      .where(eq(users.username, cleanUsername))
      .limit(1);

    if (!found || !found.password) {
      return null;
    }

    const valid = await verifyPassword(password, found.password);
    if (!valid) {
      return null;
    }

    return {
      id: found.id,
      username: found.username,
      email: found.email,
      role: found.role,
      createdAt: found.createdAt,
    };
  } catch (error) {
    console.error('Authentication query failed:', error);
    throw new Error('Authentication service unavailable.', { cause: error });
  }
}

export async function getUserById(id: number): Promise<PublicUser | null> {
  try {
    const [found] = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return found ?? null;
  } catch (error) {
    console.error('Failed to get user by id:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function syncFirebaseUser(
  uid: string,
  email: string | undefined,
  displayName: string | undefined
): Promise<PublicUser> {
  try {
    const normalizedEmail = email?.trim().toLowerCase() || null;

    const [byUid] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (byUid) {
      const [updated] = await db
        .insert(users)
        .values({
          uid,
          email: normalizedEmail,
          username: byUid.username,
          role: byUid.role,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: normalizedEmail ?? byUid.email,
          },
        })
        .returning({
          id: users.id,
          username: users.username,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
        });
      return updated;
    }

    if (normalizedEmail) {
      const [byEmail] = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      if (byEmail) {
        const [linked] = await db
          .update(users)
          .set({ uid })
          .where(eq(users.id, byEmail.id))
          .returning({
            id: users.id,
            username: users.username,
            email: users.email,
            role: users.role,
            createdAt: users.createdAt,
          });
        return linked;
      }
    }

    const existingAdmins = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'))
      .limit(1);

    if (existingAdmins.length === 0) {
      const baseUsername =
        (displayName?.trim() || normalizedEmail?.split('@')[0] || 'admin').slice(0, 32);
      const uniqueUsername = baseUsername || `admin_${uid.slice(0, 6)}`;

      const [createdAdmin] = await db
        .insert(users)
        .values({
          uid,
          email: normalizedEmail,
          username: uniqueUsername,
          role: 'admin',
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: normalizedEmail,
          },
        })
        .returning({
          id: users.id,
          username: users.username,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
        });
      return createdAdmin;
    }

    throw new Error('UNAUTHORIZED_GOOGLE_ACCOUNT');
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED_GOOGLE_ACCOUNT') {
      throw error;
    }
    console.error('Failed to sync Firebase user:', error);
    throw new Error('Failed to verify Google account access.', { cause: error });
  }
}

export async function listUsers(): Promise<PublicUser[]> {
  try {
    return await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(users.createdAt);
  } catch (error) {
    console.error('Failed to list users:', error);
    throw new Error('Failed to load staff accounts.', { cause: error });
  }
}

export async function createEmployeeUser(input: {
  username: string;
  password: string;
  email?: string;
  role?: 'admin' | 'employee';
}): Promise<PublicUser> {
  try {
    const cleanUsername = input.username.trim();
    const cleanEmail = input.email?.trim().toLowerCase() || null;
    const role = input.role === 'admin' ? 'admin' : 'employee';
    const passwordHash = await hashPassword(input.password);

    const [created] = await db
      .insert(users)
      .values({
        username: cleanUsername,
        password: passwordHash,
        email: cleanEmail,
        role,
      })
      .returning({
        id: users.id,
        username: users.username,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });

    return created;
  } catch (error: any) {
    if (error?.code === '23505') {
      throw new Error('DUPLICATE_USER');
    }
    console.error('Failed to create employee:', error);
    throw new Error('Failed to create employee account.', { cause: error });
  }
}

export async function deleteEmployeeUser(targetId: number, currentUserId: number): Promise<void> {
  try {
    if (targetId === currentUserId) {
      throw new Error('CANNOT_DELETE_SELF');
    }

    await db.transaction(async (tx) => {
      const [target] = await tx.select().from(users).where(eq(users.id, targetId)).limit(1);
      if (!target) {
        throw new Error('USER_NOT_FOUND');
      }
      if (target.role === 'admin') {
        const [{ adminCount }] = await tx
          .select({ adminCount: count() })
          .from(users)
          .where(eq(users.role, 'admin'));
        if (Number(adminCount) <= 1) {
          throw new Error('LAST_ADMIN');
        }
      }
      await tx.delete(users).where(eq(users.id, targetId));
    });
  } catch (error: any) {
    if (
      error?.message === 'CANNOT_DELETE_SELF' ||
      error?.message === 'USER_NOT_FOUND' ||
      error?.message === 'LAST_ADMIN'
    ) {
      throw error;
    }
    console.error('Failed to delete user:', error);
    throw new Error('Failed to remove staff account.', { cause: error });
  }
}

export async function getDashboardData() {
  try {
    await ensureInitialProductsSeeded();

    const [{ totalProductTypes, totalItems }] = await db
      .select({
        totalProductTypes: count(),
        totalItems: sql<number>`coalesce(sum(${products.quantity}), 0)::int`,
      })
      .from(products);

    const [{ activeLoansCount }] = await db
      .select({
        activeLoansCount: sql<number>`coalesce(sum(${loans.quantity}), 0)::int`,
      })
      .from(loans)
      .where(eq(loans.status, 'active'));

    const recentProducts = await db
      .select()
      .from(products)
      .orderBy(desc(products.updatedAt), desc(products.id))
      .limit(4);

    const recentActivities = await db
      .select({
        id: activityLogs.id,
        userId: activityLogs.userId,
        username: sql<string>`coalesce(${users.username}, ${activityLogs.usernameSnapshot})`,
        productName: activityLogs.productName,
        actionType: activityLogs.actionType,
        quantityChange: activityLogs.quantityChange,
        details: activityLogs.details,
        createdAt: activityLogs.createdAt,
      })
      .from(activityLogs)
      .leftJoin(users, eq(activityLogs.userId, users.id))
      .orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
      .limit(6);

    return {
      totalProductTypes: Number(totalProductTypes),
      totalItems: Number(totalItems),
      activeLoansCount: Number(activeLoansCount),
      recentProducts,
      recentActivities,
    };
  } catch (error) {
    console.error('Failed to load dashboard data:', error);
    throw new Error('Failed to load warehouse summary.', { cause: error });
  }
}

export async function listProducts(search?: string, category?: string) {
  try {
    await ensureInitialProductsSeeded();

    const conditions = [];
    const cleanSearch = search?.trim();
    const cleanCategory = category?.trim();

    if (cleanSearch) {
      const pattern = `%${cleanSearch}%`;
      conditions.push(or(ilike(products.nameAr, pattern), ilike(products.nameEn, pattern)));
    }
    if (cleanCategory && cleanCategory !== 'all') {
      conditions.push(eq(products.category, cleanCategory));
    }

    const items = await db
      .select()
      .from(products)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(products.updatedAt), desc(products.id));

    const categoryRows = await db
      .selectDistinct({ category: products.category })
      .from(products)
      .orderBy(products.category);

    const activeLoanRows = await db
      .select({
        productId: loans.productId,
        totalOut: sql<number>`coalesce(sum(${loans.quantity}), 0)::int`,
      })
      .from(loans)
      .where(eq(loans.status, 'active'))
      .groupBy(loans.productId);

    const activeMap = new Map<number, number>();
    for (const row of activeLoanRows) {
      if (row.productId !== null) {
        activeMap.set(row.productId, Number(row.totalOut));
      }
    }

    return {
      products: items.map((p) => ({
        ...p,
        activeLoanQuantity: activeMap.get(p.id) ?? 0,
      })),
      categories: categoryRows.map((c) => c.category),
    };
  } catch (error) {
    console.error('Failed to list products:', error);
    throw new Error('Failed to load inventory products.', { cause: error });
  }
}

export async function createProduct(
  input: ProductInput,
  actor: { id: number; username: string }
) {
  try {
    const qty = Math.max(0, Math.floor(Number(input.quantity) || 0));
    const safeImage = sanitizeImageUrl(input.imageUrl);

    return await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values({
          nameAr: input.nameAr.trim(),
          nameEn: input.nameEn.trim(),
          category: input.category.trim(),
          quantity: qty,
          unit: input.unit.trim() || 'Piece',
          description: input.description?.trim() || '',
          imageUrl: safeImage,
        })
        .returning();

      await tx.insert(activityLogs).values({
        userId: actor.id,
        usernameSnapshot: actor.username,
        productName: created.nameAr,
        actionType: 'PRODUCT_ADDED',
        quantityChange: qty,
        details: '',
      });

      return created;
    });
  } catch (error) {
    console.error('Failed to create product:', error);
    throw new Error('Failed to add product.', { cause: error });
  }
}

export async function updateProduct(
  productId: number,
  input: ProductInput,
  actor: { id: number; username: string }
) {
  try {
    const qty = Math.floor(Number(input.quantity));
    if (!Number.isFinite(qty) || qty < 0) {
      throw new Error('NEGATIVE_QUANTITY');
    }
    const safeImage = sanitizeImageUrl(input.imageUrl);

    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);

      if (!existing) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      const [updated] = await tx
        .update(products)
        .set({
          nameAr: input.nameAr.trim(),
          nameEn: input.nameEn.trim(),
          category: input.category.trim(),
          quantity: qty,
          unit: input.unit.trim() || 'Piece',
          description: input.description?.trim() || '',
          imageUrl: safeImage,
          updatedAt: new Date(),
        })
        .where(eq(products.id, productId))
        .returning();

      const qtyDiff = qty - existing.quantity;

      await tx.insert(activityLogs).values({
        userId: actor.id,
        usernameSnapshot: actor.username,
        productName: updated.nameAr,
        actionType: 'PRODUCT_UPDATED',
        quantityChange: qtyDiff !== 0 ? qtyDiff : null,
        details: '',
      });

      return updated;
    });
  } catch (error: any) {
    if (error?.message === 'NEGATIVE_QUANTITY' || error?.message === 'PRODUCT_NOT_FOUND') {
      throw error;
    }
    console.error('Failed to update product:', error);
    throw new Error('Failed to update product.', { cause: error });
  }
}

export async function adjustProductQuantity(
  productId: number,
  delta: number,
  actor: { id: number; username: string }
) {
  try {
    if (!Number.isInteger(delta) || delta === 0) {
      throw new Error('INVALID_DELTA');
    }

    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);

      if (!existing) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      const nextQty = existing.quantity + delta;
      if (nextQty < 0) {
        throw new Error('NEGATIVE_QUANTITY');
      }

      const [updated] = await tx
        .update(products)
        .set({
          quantity: nextQty,
          updatedAt: new Date(),
        })
        .where(eq(products.id, productId))
        .returning();

      await tx.insert(activityLogs).values({
        userId: actor.id,
        usernameSnapshot: actor.username,
        productName: updated.nameAr,
        actionType: delta > 0 ? 'QUANTITY_INCREASED' : 'QUANTITY_DECREASED',
        quantityChange: delta,
        details: '',
      });

      return updated;
    });
  } catch (error: any) {
    if (
      error?.message === 'INVALID_DELTA' ||
      error?.message === 'PRODUCT_NOT_FOUND' ||
      error?.message === 'NEGATIVE_QUANTITY'
    ) {
      throw error;
    }
    console.error('Failed to adjust quantity:', error);
    throw new Error('Failed to update product quantity.', { cause: error });
  }
}

export async function issueProductToRecipient(
  productId: number,
  input: IssueProductInput,
  actor: { id: number; username: string }
) {
  try {
    const qty = Math.floor(Number(input.quantity));
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error('INVALID_QUANTITY');
    }

    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);

      if (!existing) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      if (existing.quantity < qty) {
        throw new Error('INSUFFICIENT_QUANTITY');
      }

      const [updatedProduct] = await tx
        .update(products)
        .set({
          quantity: existing.quantity - qty,
          updatedAt: new Date(),
        })
        .where(eq(products.id, productId))
        .returning();

      const productLabel = existing.nameAr;
      const cleanName = input.recipientName.trim();
      const cleanPhone = input.recipientPhone.trim();
      const cleanDuration = input.usageDuration.trim();
      const cleanNotes = input.notes?.trim() || '';

      const [createdLoan] = await tx
        .insert(loans)
        .values({
          productId: existing.id,
          productName: productLabel,
          quantity: qty,
          recipientName: cleanName,
          recipientPhone: cleanPhone,
          usageDuration: cleanDuration,
          notes: cleanNotes,
          status: 'active',
          issuedByUserId: actor.id,
          issuedByUsername: actor.username,
        })
        .returning();

      const summaryDetails = `${cleanName} · ${cleanPhone} · ${cleanDuration}`;

      await tx.insert(activityLogs).values({
        userId: actor.id,
        usernameSnapshot: actor.username,
        productName: productLabel,
        actionType: 'PRODUCT_ISSUED',
        quantityChange: -qty,
        details: summaryDetails,
      });

      return { product: updatedProduct, loan: createdLoan };
    });
  } catch (error: any) {
    if (
      error?.message === 'INVALID_QUANTITY' ||
      error?.message === 'PRODUCT_NOT_FOUND' ||
      error?.message === 'INSUFFICIENT_QUANTITY'
    ) {
      throw error;
    }
    console.error('Failed to issue product:', error);
    throw new Error('Failed to issue product to recipient.', { cause: error });
  }
}

export async function listLoans(statusFilter?: string, search?: string) {
  try {
    const conditions = [];
    if (statusFilter === 'active' || statusFilter === 'returned') {
      conditions.push(eq(loans.status, statusFilter));
    }
    const cleanSearch = search?.trim();
    if (cleanSearch) {
      const pattern = `%${cleanSearch}%`;
      conditions.push(
        or(
          ilike(loans.recipientName, pattern),
          ilike(loans.recipientPhone, pattern),
          ilike(loans.productName, pattern)
        )
      );
    }

    return await db
      .select()
      .from(loans)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(loans.issuedAt), desc(loans.id))
      .limit(100);
  } catch (error) {
    console.error('Failed to list loans:', error);
    throw new Error('Failed to load issued items.', { cause: error });
  }
}

export async function returnLoanToWarehouse(
  loanId: number,
  input: { quantity?: number; returnNotes?: string },
  actor: { id: number; username: string }
) {
  try {
    const cleanNotes = input.returnNotes?.trim() || '';

    return await db.transaction(async (tx) => {
      const [existingLoan] = await tx
        .select()
        .from(loans)
        .where(eq(loans.id, loanId))
        .limit(1);

      if (!existingLoan) {
        throw new Error('LOAN_NOT_FOUND');
      }

      if (existingLoan.status === 'returned') {
        throw new Error('LOAN_ALREADY_RETURNED');
      }

      const returnQty =
        input.quantity !== undefined ? Math.floor(Number(input.quantity)) : existingLoan.quantity;

      if (!Number.isFinite(returnQty) || returnQty <= 0 || returnQty > existingLoan.quantity) {
        throw new Error('INVALID_RETURN_QUANTITY');
      }

      let resultLoan;

      if (returnQty === existingLoan.quantity) {
        const [updatedLoan] = await tx
          .update(loans)
          .set({
            status: 'returned',
            returnedAt: new Date(),
            returnedByUsername: actor.username,
            returnNotes: cleanNotes,
          })
          .where(eq(loans.id, loanId))
          .returning();
        resultLoan = updatedLoan;
      } else {
        // Partial return: keep remaining quantity active, record returned portion cleanly
        await tx
          .update(loans)
          .set({
            quantity: existingLoan.quantity - returnQty,
          })
          .where(eq(loans.id, loanId));

        const [returnedSlice] = await tx
          .insert(loans)
          .values({
            productId: existingLoan.productId,
            productName: existingLoan.productName,
            quantity: returnQty,
            recipientName: existingLoan.recipientName,
            recipientPhone: existingLoan.recipientPhone,
            usageDuration: existingLoan.usageDuration,
            notes: existingLoan.notes,
            status: 'returned',
            issuedByUserId: existingLoan.issuedByUserId,
            issuedByUsername: existingLoan.issuedByUsername,
            issuedAt: existingLoan.issuedAt,
            returnedAt: new Date(),
            returnedByUsername: actor.username,
            returnNotes: cleanNotes,
          })
          .returning();
        resultLoan = returnedSlice;
      }

      if (existingLoan.productId) {
        const [prod] = await tx
          .select()
          .from(products)
          .where(eq(products.id, existingLoan.productId))
          .limit(1);

        if (prod) {
          await tx
            .update(products)
            .set({
              quantity: prod.quantity + returnQty,
              updatedAt: new Date(),
            })
            .where(eq(products.id, prod.id));
        }
      }

      const detailsParts = [
        `${existingLoan.recipientName}`,
        `${existingLoan.recipientPhone}`,
      ];
      if (cleanNotes) detailsParts.push(cleanNotes);

      await tx.insert(activityLogs).values({
        userId: actor.id,
        usernameSnapshot: actor.username,
        productName: existingLoan.productName,
        actionType: 'PRODUCT_RETURNED',
        quantityChange: returnQty,
        details: detailsParts.join(' · '),
      });

      return resultLoan;
    });
  } catch (error: any) {
    if (
      error?.message === 'LOAN_NOT_FOUND' ||
      error?.message === 'LOAN_ALREADY_RETURNED' ||
      error?.message === 'INVALID_RETURN_QUANTITY'
    ) {
      throw error;
    }
    console.error('Failed to return loan:', error);
    throw new Error('Failed to return item to warehouse.', { cause: error });
  }
}

export async function deleteProduct(
  productId: number,
  actor: { id: number; username: string }
) {
  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);

      if (!existing) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      await tx.delete(products).where(eq(products.id, productId));

      await tx.insert(activityLogs).values({
        userId: actor.id,
        usernameSnapshot: actor.username,
        productName: existing.nameAr,
        actionType: 'PRODUCT_DELETED',
        quantityChange: existing.quantity > 0 ? -existing.quantity : 0,
        details: '',
      });

      return existing;
    });
  } catch (error: any) {
    if (error?.message === 'PRODUCT_NOT_FOUND') {
      throw error;
    }
    console.error('Failed to delete product:', error);
    throw new Error('Failed to delete product.', { cause: error });
  }
}

export async function listActivityLogs(limitCount = 100) {
  try {
    await ensureInitialProductsSeeded();

    return await db
      .select({
        id: activityLogs.id,
        userId: activityLogs.userId,
        username: sql<string>`coalesce(${users.username}, ${activityLogs.usernameSnapshot})`,
        productName: activityLogs.productName,
        actionType: activityLogs.actionType,
        quantityChange: activityLogs.quantityChange,
        details: activityLogs.details,
        createdAt: activityLogs.createdAt,
      })
      .from(activityLogs)
      .leftJoin(users, eq(activityLogs.userId, users.id))
      .orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
      .limit(limitCount);
  } catch (error) {
    console.error('Failed to list activity logs:', error);
    throw new Error('Failed to load activity log.', { cause: error });
  }
}
