import { Handlers } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../../../server/storage.ts";
import { type CartItem } from "@shared/schema.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { productId, quantity, notes } = await req.json();
      
      if (!productId || quantity < 0) {
        return new Response(
          JSON.stringify({ error: "Valid product ID and quantity are required" }),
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
        guestSessionId = cookies.guestSession;
      }

      // Get cart
      const cart = await storage.getCart(userId, guestSessionId);
      if (!cart) {
        return new Response(
          JSON.stringify({ error: "Cart not found" }),
          { status: 404, headers: { "Content-Type": "application/json" } }
        );
      }

      let cartItems: CartItem[] = [];
      if (cart.items) {
        try {
          cartItems = JSON.parse(cart.items as string) as CartItem[];
        } catch {
          cartItems = [];
        }
      }

      // Find and update item
      const itemIndex = cartItems.findIndex(item => item.productId === productId);
      if (itemIndex < 0) {
        return new Response(
          JSON.stringify({ error: "Item not found in cart" }),
          { status: 404, headers: { "Content-Type": "application/json" } }
        );
      }

      const oldQuantity = cartItems[itemIndex].quantity;
      
      if (quantity === 0) {
        // Remove item from cart
        cartItems.splice(itemIndex, 1);
      } else {
        // Check stock availability
        const product = await storage.getProduct(productId);
        if (!product) {
          return new Response(
            JSON.stringify({ error: "Product not found" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        // Calculate available stock (current stock + what was reserved in cart)
        const availableStock = product.stock + oldQuantity;
        if (availableStock < quantity) {
          return new Response(
            JSON.stringify({ error: "Insufficient stock available" }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        }

        // Update item
        cartItems[itemIndex].quantity = quantity;
        if (notes !== undefined) {
          cartItems[itemIndex].notes = notes || undefined;
        }

        // Update inventory
        const stockChange = quantity - oldQuantity;
        await storage.updateProductStock(productId, product.stock - stockChange);
      }

      // Calculate new total
      const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

      // Update cart
      const updatedCart = await storage.updateCart(cart.id, cartItems, totalAmount);

      return new Response(
        JSON.stringify({ 
          success: true,
          cart: updatedCart,
          cartItems
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    } catch (error) {
      console.error("Update cart API error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to update cart item" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};
