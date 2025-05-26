import { Handlers } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../../../server/storage.ts";
import { type CartItem } from "@shared/schema.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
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

      // Release all reserved inventory
      for (const item of cartItems) {
        const product = await storage.getProduct(item.productId);
        if (product) {
          await storage.updateProductStock(item.productId, product.stock + item.quantity);
        }
      }

      // Clear cart
      await storage.deleteCart(cart.id);

      return new Response(
        JSON.stringify({ 
          success: true,
          message: "Cart cleared successfully"
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    } catch (error) {
      console.error("Clear cart API error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to clear cart" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};
