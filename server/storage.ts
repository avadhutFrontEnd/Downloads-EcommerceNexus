import { 
  users, 
  products, 
  carts, 
  orders, 
  coupons, 
  addresses,
  type User, 
  type InsertUser,
  type Product,
  type InsertProduct,
  type Cart,
  type InsertCart,
  type Order,
  type InsertOrder,
  type Coupon,
  type Address,
  type InsertAddress,
  type CartItem
} from "@shared/schema.ts";
import { db } from "./db.ts";
import { eq, and, desc, gte, lte } from "drizzle-orm";
import * as bcrypt from "bcrypt";

export interface IStorage {
  // User management
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  validateUser(email: string, password: string): Promise<User | null>;

  // Product management
  getProducts(category?: string, priceMin?: number, priceMax?: number): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  updateProductStock(id: number, quantity: number): Promise<void>;

  // Cart management
  getCart(userId?: number, sessionId?: string): Promise<Cart | undefined>;
  createCart(insertCart: InsertCart): Promise<Cart>;
  updateCart(id: number, items: CartItem[], totalAmount: number, discountAmount?: number, couponCode?: string): Promise<Cart>;
  deleteCart(id: number): Promise<void>;

  // Order management
  createOrder(insertOrder: InsertOrder): Promise<Order>;
  getOrder(id: number): Promise<Order | undefined>;
  getOrderByNumber(orderNumber: string): Promise<Order | undefined>;
  getUserOrders(userId: number): Promise<Order[]>;

  // Coupon management
  getCoupon(code: string): Promise<Coupon | undefined>;
  updateCouponUsage(id: number): Promise<void>;

  // Address management
  getUserAddresses(userId: number): Promise<Address[]>;
  createAddress(insertAddress: InsertAddress): Promise<Address>;
  getAddress(id: number): Promise<Address | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // Hash password before storing
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const [user] = await db
      .insert(users)
      .values({ ...insertUser, password: hashedPassword })
      .returning();
    return user;
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user) return null;

    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : null;
  }

  async getProducts(category?: string, priceMin?: number, priceMax?: number): Promise<Product[]> {
    let query = db.select().from(products).where(eq(products.isActive, true));
    
    if (category) {
      query = query.where(eq(products.category, category));
    }
    
    if (priceMin !== undefined) {
      query = query.where(gte(products.price, priceMin.toString()));
    }
    
    if (priceMax !== undefined) {
      query = query.where(lte(products.price, priceMax.toString()));
    }

    return await query;
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async updateProductStock(id: number, quantity: number): Promise<void> {
    await db
      .update(products)
      .set({ 
        stock: quantity,
        updatedAt: new Date()
      })
      .where(eq(products.id, id));
  }

  async getCart(userId?: number, sessionId?: string): Promise<Cart | undefined> {
    let query;
    
    if (userId) {
      query = db.select().from(carts).where(eq(carts.userId, userId));
    } else if (sessionId) {
      query = db.select().from(carts).where(eq(carts.sessionId, sessionId));
    } else {
      return undefined;
    }

    const [cart] = await query;
    return cart || undefined;
  }

  async createCart(insertCart: InsertCart): Promise<Cart> {
    const [cart] = await db
      .insert(carts)
      .values(insertCart)
      .returning();
    return cart;
  }

  async updateCart(
    id: number, 
    items: CartItem[], 
    totalAmount: number, 
    discountAmount?: number, 
    couponCode?: string
  ): Promise<Cart> {
    const [cart] = await db
      .update(carts)
      .set({
        items: JSON.stringify(items),
        totalAmount: totalAmount.toString(),
        discountAmount: discountAmount?.toString() || "0",
        couponCode: couponCode || null,
        updatedAt: new Date()
      })
      .where(eq(carts.id, id))
      .returning();
    return cart;
  }

  async deleteCart(id: number): Promise<void> {
    await db.delete(carts).where(eq(carts.id, id));
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const [order] = await db
      .insert(orders)
      .values(insertOrder)
      .returning();
    return order;
  }

  async getOrder(id: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order || undefined;
  }

  async getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    return order || undefined;
  }

  async getUserOrders(userId: number): Promise<Order[]> {
    return await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));
  }

  async getCoupon(code: string): Promise<Coupon | undefined> {
    const [coupon] = await db
      .select()
      .from(coupons)
      .where(
        and(
          eq(coupons.code, code),
          eq(coupons.isActive, true),
          lte(coupons.validFrom, new Date()),
          gte(coupons.validUntil, new Date())
        )
      );
    return coupon || undefined;
  }

  async updateCouponUsage(id: number): Promise<void> {
    await db
      .update(coupons)
      .set({ 
        usageCount: (await db.select().from(coupons).where(eq(coupons.id, id)))[0].usageCount + 1,
        updatedAt: new Date()
      })
      .where(eq(coupons.id, id));
  }

  async getUserAddresses(userId: number): Promise<Address[]> {
    return await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, userId));
  }

  async createAddress(insertAddress: InsertAddress): Promise<Address> {
    const [address] = await db
      .insert(addresses)
      .values(insertAddress)
      .returning();
    return address;
  }

  async getAddress(id: number): Promise<Address | undefined> {
    const [address] = await db.select().from(addresses).where(eq(addresses.id, id));
    return address || undefined;
  }
}

export const storage = new DatabaseStorage();
