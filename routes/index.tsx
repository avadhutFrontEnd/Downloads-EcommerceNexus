import { Handlers, PageProps } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../server/storage.ts";
import { type Product } from "@shared/schema.ts";
import ProductCatalog from "@islands/ProductCatalog.tsx";

interface Data {
  products: Product[];
  user?: { id: number; email: string; fullName: string };
}

export const handler: Handlers<Data> = {
  async GET(req, ctx) {
    const cookies = getCookies(req.headers);
    const sessionId = cookies.session;
    
    let user;
    if (sessionId) {
      try {
        const userId = parseInt(sessionId);
        user = await storage.getUser(userId);
      } catch {
        // Invalid session
      }
    }

    const products = await storage.getProducts();

    return ctx.render({ 
      products,
      user: user ? { id: user.id, email: user.email, fullName: user.fullName } : undefined
    });
  },
};

export default function Home({ data }: PageProps<Data>) {
  return (
    <div class="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div class="bg-white shadow-sm">
        <div class="max-w-7xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
          <div class="text-center">
            <h1 class="text-4xl font-bold text-gray-900 sm:text-5xl">
              Welcome to Our Store
            </h1>
            <p class="mt-4 text-xl text-gray-600">
              Discover amazing products at great prices
            </p>
          </div>
        </div>
      </div>

      {/* Featured Products */}
      <div class="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div class="text-center mb-8">
          <h2 class="text-3xl font-bold text-gray-900">Featured Products</h2>
          <p class="mt-2 text-gray-600">Check out our latest collection</p>
        </div>
        
        <ProductCatalog 
          products={data.products.slice(0, 8)} 
          user={data.user}
        />

        <div class="text-center mt-8">
          <a 
            href="/products" 
            class="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            View All Products
            <svg class="ml-2 -mr-1 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
