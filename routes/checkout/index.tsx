import { Handlers, PageProps } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../../server/storage.ts";
import { type Cart, type CartItem, type Address } from "@shared/schema.ts";
import CheckoutForm from "@islands/CheckoutForm.tsx";

interface Data {
  cart?: Cart;
  cartItems: CartItem[];
  user?: { id: number; email: string; fullName: string };
  addresses: Address[];
  error?: string;
}

export const handler: Handlers<Data> = {
  async GET(req, ctx) {
    const cookies = getCookies(req.headers);
    const sessionId = cookies.session;
    
    let user;
    let cart;
    let cartItems: CartItem[] = [];
    let addresses: Address[] = [];

    if (sessionId) {
      try {
        const userId = parseInt(sessionId);
        user = await storage.getUser(userId);
        if (user) {
          cart = await storage.getCart(userId);
          addresses = await storage.getUserAddresses(userId);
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

    // Redirect to cart if empty
    if (cartItems.length === 0) {
      return new Response("", {
        status: 302,
        headers: { Location: "/cart" },
      });
    }

    return ctx.render({ 
      cart,
      cartItems,
      user: user ? { id: user.id, email: user.email, fullName: user.fullName } : undefined,
      addresses
    });
  },
};

export default function Checkout({ data }: PageProps<Data>) {
  // Redirect to login if not authenticated
  if (!data.user) {
    return (
      <div class="min-h-screen bg-gray-50 flex items-center justify-center">
        <div class="max-w-md w-full">
          <div class="text-center">
            <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <h3 class="mt-2 text-sm font-medium text-gray-900">Login Required</h3>
            <p class="mt-1 text-sm text-gray-500">
              Please log in to proceed with checkout.
            </p>
            <div class="mt-6 space-x-4">
              <a
                href={`/auth/login?redirect=${encodeURIComponent("/checkout")}`}
                class="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                Sign In
              </a>
              <a
                href="/auth/register"
                class="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                Create Account
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div class="min-h-screen bg-gray-50">
      <div class="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div class="mb-8">
          <h1 class="text-3xl font-bold text-gray-900">Checkout</h1>
        </div>

        <CheckoutForm 
          cart={data.cart}
          cartItems={data.cartItems}
          user={data.user}
          addresses={data.addresses}
        />
      </div>
    </div>
  );
}
