import { Handlers, PageProps } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../../server/storage.ts";
import { type Product } from "@shared/schema.ts";
import ProductCatalog from "@islands/ProductCatalog.tsx";
import ProductFilter from "@components/ProductFilter.tsx";

interface Data {
  products: Product[];
  user?: { id: number; email: string; fullName: string };
  filters: {
    category?: string;
    priceMin?: number;
    priceMax?: number;
  };
  categories: string[];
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

    const url = new URL(req.url);
    const category = url.searchParams.get("category") || undefined;
    const priceMin = url.searchParams.get("priceMin") 
      ? parseFloat(url.searchParams.get("priceMin")!) 
      : undefined;
    const priceMax = url.searchParams.get("priceMax") 
      ? parseFloat(url.searchParams.get("priceMax")!) 
      : undefined;

    const products = await storage.getProducts(category, priceMin, priceMax);
    
    // Get all categories for filter
    const allProducts = await storage.getProducts();
    const categories = [...new Set(allProducts.map(p => p.category))];

    return ctx.render({ 
      products,
      user: user ? { id: user.id, email: user.email, fullName: user.fullName } : undefined,
      filters: { category, priceMin, priceMax },
      categories
    });
  },
};

export default function Products({ data }: PageProps<Data>) {
  return (
    <div class="min-h-screen bg-gray-50">
      <div class="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div class="mb-8">
          <h1 class="text-3xl font-bold text-gray-900">Products</h1>
          <p class="mt-2 text-gray-600">
            Showing {data.products.length} products
            {data.filters.category && ` in ${data.filters.category}`}
          </p>
        </div>

        <div class="lg:grid lg:grid-cols-4 lg:gap-8">
          {/* Filters Sidebar */}
          <div class="lg:col-span-1">
            <ProductFilter 
              categories={data.categories}
              currentFilters={data.filters}
            />
          </div>

          {/* Products Grid */}
          <div class="lg:col-span-3">
            {data.products.length > 0 ? (
              <ProductCatalog 
                products={data.products} 
                user={data.user}
                showPagination={true}
              />
            ) : (
              <div class="text-center py-12">
                <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2M4 13h2m13-5v2a1 1 0 01-1 1h-2m-3-3v2a1 1 0 01-1 1h-2m-3-3h.01M9 7h.01M15 4h.01M21 4h.01" />
                </svg>
                <h3 class="mt-2 text-sm font-medium text-gray-900">No products found</h3>
                <p class="mt-1 text-sm text-gray-500">
                  Try adjusting your filters or browse all products.
                </p>
                <div class="mt-6">
                  <a
                    href="/products"
                    class="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                  >
                    View All Products
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
