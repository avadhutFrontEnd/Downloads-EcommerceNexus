import { Handlers } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../../../server/storage.ts";
import { type CartItem } from "@shared/schema.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { productId } = await req.json();
      
      if (!productId) {
        return new Response(
          JSON.stringify({ error: "Product ID is required" }),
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

      // Find and remove item
      const itemIndex = cartItems.findIndex(item => item.productId === productId);
      if (itemIndex < 0) {
        return new Response(
          JSON.stringify({ error: "Item not found in cart" }),
          { status: 404, headers: { "Content-Type": "application/json" } }
        );
      }

      const removedItem = cartItems[itemIndex];
      cartItems.splice(itemIndex, 1);

      // Release reserved inventory
      const product = await storage.getProduct(productId);
      if (product) {
        await storage.updateProductStock(productId, product.stock + removedItem.quantity);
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
      console.error("Remove from cart API error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to remove item from cart" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};
