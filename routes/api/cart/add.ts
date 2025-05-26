import { Handlers } from "$fresh/server.ts";
import { getCookies, setCookie } from "$std/http/cookie.ts";
import { storage } from "../../../server/storage.ts";
import { type CartItem } from "@shared/schema.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { productId, quantity = 1, notes } = await req.json();
      
      if (!productId || quantity <= 0) {
        return new Response(
          JSON.stringify({ error: "Valid product ID and quantity are required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Get product details
      const product = await storage.getProduct(productId);
      if (!product) {
        return new Response(
          JSON.stringify({ error: "Product not found" }),
          { status: 404, headers: { "Content-Type": "application/json" } }
        );
      }

      // Check stock
      if (product.stock < quantity) {
        return new Response(
          JSON.stringify({ error: "Insufficient stock available" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      const cookies = getCookies(req.headers);
      const sessionId = cookies.session;
      let userId: number | undefined;
      let guestSessionId: string | undefined;

      // Determine user or guest session
      if (sessionId) {
        try {
          userId = parseInt(sessionId);
          const user = await storage.getUser(userId);
          if (!user) {
            userId = undefined;
          }
        } catch {
          userId = undefined;
        }
      }

      if (!userId) {
        guestSessionId = cookies.guestSession || crypto.randomUUID();
      }

      // Get or create cart
      let cart = await storage.getCart(userId, guestSessionId);
      let cartItems: CartItem[] = [];

      if (cart && cart.items) {
        try {
          cartItems = JSON.parse(cart.items as string) as CartItem[];
        } catch {
          cartItems = [];
        }
      }

      // Add or update item in cart
      const existingItemIndex = cartItems.findIndex(item => item.productId === productId);
      
      if (existingItemIndex >= 0) {
        // Update existing item
        cartItems[existingItemIndex].quantity += quantity;
        if (notes) {
          cartItems[existingItemIndex].notes = notes;
        }
      } else {
        // Add new item
        cartItems.push({
          productId: product.id,
          name: product.name,
          price: parseFloat(product.price),
          quantity,
          imageUrl: product.imageUrl || undefined,
          category: product.category,
          notes: notes || undefined
        });
      }

      // Calculate total
      const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

      // Calculate expiration date
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + (userId ? 30 : 7)); // 30 days for users, 7 for guests

      const headers = new Headers({ "Content-Type": "application/json" });

      if (cart) {
        // Update existing cart
        cart = await storage.updateCart(cart.id, cartItems, totalAmount);
      } else {
        // Create new cart
        cart = await storage.createCart({
          userId: userId || null,
          sessionId: guestSessionId || null,
          items: JSON.stringify(cartItems),
          totalAmount: totalAmount.toString(),
          discountAmount: "0",
          expiresAt
        });

        // Set guest session cookie if needed
        if (!userId && guestSessionId) {
          setCookie(headers, {
            name: "guestSession",
            value: guestSessionId,
            httpOnly: true,
            secure: true,
            sameSite: "Lax",
            maxAge: 60 * 60 * 24 * 7, // 7 days
          });
        }
      }

      // Reserve inventory temporarily
      await storage.updateProductStock(productId, product.stock - quantity);

      return new Response(
        JSON.stringify({ 
          success: true,
          cart,
          cartItems
        }),
        { status: 200, headers }
      );
    } catch (error) {
      console.error("Add to cart API error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to add item to cart" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};
