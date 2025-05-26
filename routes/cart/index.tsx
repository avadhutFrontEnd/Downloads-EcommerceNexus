import { Handlers, PageProps } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../../server/storage.ts";
import { type Cart, type CartItem } from "@shared/schema.ts";
import CartManager from "@islands/CartManager.tsx";

interface Data {
  cart?: Cart;
  cartItems: CartItem[];
  user?: { id: number; email: string; fullName: string };
}

export const handler: Handlers<Data> = {
  async GET(req, ctx) {
    const cookies = getCookies(req.headers);
    const sessionId = cookies.session;
    
    let user;
    let cart;
    let cartItems: CartItem[] = [];

    if (sessionId) {
      try {
        const userId = parseInt(sessionId);
        user = await storage.getUser(userId);
        if (user) {
          cart = await storage.getCart(userId);
        }
      } catch {
        // Invalid session, try guest cart
        cart = await storage.getCart(undefined, sessionId);
      }
    } else {
      // Guest user - get cart by session ID from browser
      const guestSessionId = cookies.guestSession;
      if (guestSessionId) {
        cart = await storage.getCart(undefined, guestSessionId);
      }
    }

    if (cart && cart.items) {
      try {
        cartItems = JSON.parse(cart.items as string) as CartItem[];
      } catch {
        cartItems = [];
      }
    }

    return ctx.render({ 
      cart,
      cartItems,
      user: user ? { id: user.id, email: user.email, fullName: user.fullName } : undefined
    });
  },
};

export default function Cart({ data }: PageProps<Data>) {
  return (
    <div class="min-h-screen bg-gray-50">
      <div class="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div class="mb-8">
          <h1 class="text-3xl font-bold text-gray-900">Shopping Cart</h1>
        </div>

        {data.cartItems.length > 0 ? (
          <CartManager 
            cart={data.cart}
            cartItems={data.cartItems}
            user={data.user}
          />
        ) : (
          <div class="text-center py-12">
            <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.5 1.5M7 13l-1.5 1.5m0 0L7 16.5m0 0l4.5-4.5m0 0L16 7m0 0l4.5 4.5" />
            </svg>
            <h3 class="mt-2 text-sm font-medium text-gray-900">Your cart is empty</h3>
            <p class="mt-1 text-sm text-gray-500">
              Add some products to your cart to get started.
            </p>
            <div class="mt-6">
              <a
                href="/products"
                class="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                Start Shopping
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
