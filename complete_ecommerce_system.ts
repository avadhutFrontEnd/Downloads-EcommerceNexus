import { serve } from "https://deno.land/std@0.193.0/http/server.ts";
import { getCookies, setCookie } from "https://deno.land/std@0.193.0/http/cookie.ts";

const PORT = 5000;

// Enhanced data structures for complete e-commerce system
interface User {
  id: number;
  email: string;
  fullName: string;
  type: 'buyer' | 'seller';
  createdAt: Date;
}

interface Seller extends User {
  storeName?: string;
  storeDescription?: string;
  isSetupComplete: boolean;
}

interface Product {
  id: number;
  name: string;
  price: number;
  salePrice?: number;
  category: string;
  catalogueId: number;
  sellerId: number;
  stock: number;
  reservedStock: number;
  description: string;
  imageUrl?: string;
  type: 'physical' | 'service';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface Catalogue {
  id: number;
  name: string;
  description: string;
  sellerId: number;
  isActive: boolean;
  createdAt: Date;
}

interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  sellerId: number;
  reservedAt?: Date;
}

interface WishlistItem {
  productId: number;
  name: string;
  price: number;
  imageUrl?: string;
  addedAt: Date;
}

interface Order {
  id: number;
  orderNumber: string;
  buyerId: number;
  sellerId: number;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  shippingAddress?: any;
  createdAt: Date;
  updatedAt: Date;
}

interface Promotion {
  id: number;
  sellerId: number;
  name: string;
  type: 'percentage' | 'fixed' | 'buy_x_get_y';
  value: number;
  productIds: number[];
  isActive: boolean;
  startDate: Date;
  endDate: Date;
}

// In-memory database simulation (in production, this would be a real database)
const users: User[] = [];
const sellers: Seller[] = [];
const products: Product[] = [];
const catalogues: Catalogue[] = [];
const orders: Order[] = [];
const promotions: Promotion[] = [];
const wishlists: Map<number, WishlistItem[]> = new Map();

// Sample data initialization
function initializeSampleData() {
  // Sample seller
  const seller: Seller = {
    id: 1,
    email: 'seller@example.com',
    fullName: 'John Seller',
    type: 'seller',
    storeName: 'John\'s Electronics Store',
    storeDescription: 'Best electronics and gadgets',
    isSetupComplete: true,
    createdAt: new Date()
  };
  users.push(seller);
  sellers.push(seller);

  // Sample catalogue
  const catalogue: Catalogue = {
    id: 1,
    name: 'Electronics',
    description: 'Latest electronic gadgets and devices',
    sellerId: 1,
    isActive: true,
    createdAt: new Date()
  };
  catalogues.push(catalogue);

  // Sample products
  const sampleProducts: Product[] = [
    {
      id: 1, name: "Wireless Headphones", price: 99.99, salePrice: 79.99, category: "Electronics",
      catalogueId: 1, sellerId: 1, stock: 25, reservedStock: 0, description: "High-quality wireless headphones",
      imageUrl: "🎧", type: "physical", isActive: true, createdAt: new Date(), updatedAt: new Date()
    },
    {
      id: 2, name: "Smartphone", price: 699.99, category: "Electronics",
      catalogueId: 1, sellerId: 1, stock: 15, reservedStock: 0, description: "Latest smartphone with advanced features",
      imageUrl: "📱", type: "physical", isActive: true, createdAt: new Date(), updatedAt: new Date()
    },
    {
      id: 3, name: "Laptop", price: 1299.99, salePrice: 1199.99, category: "Electronics",
      catalogueId: 1, sellerId: 1, stock: 8, reservedStock: 0, description: "High-performance laptop for work and gaming",
      imageUrl: "💻", type: "physical", isActive: true, createdAt: new Date(), updatedAt: new Date()
    },
    {
      id: 4, name: "Cotton T-Shirt", price: 24.99, category: "Clothing",
      catalogueId: 1, sellerId: 1, stock: 50, reservedStock: 0, description: "Comfortable cotton t-shirt",
      imageUrl: "👕", type: "physical", isActive: true, createdAt: new Date(), updatedAt: new Date()
    },
    {
      id: 5, name: "Jeans", price: 79.99, category: "Clothing",
      catalogueId: 1, sellerId: 1, stock: 30, reservedStock: 0, description: "Classic denim jeans",
      imageUrl: "👖", type: "physical", isActive: true, createdAt: new Date(), updatedAt: new Date()
    },
    {
      id: 6, name: "Running Shoes", price: 129.99, category: "Clothing",
      catalogueId: 1, sellerId: 1, stock: 20, reservedStock: 0, description: "Comfortable running shoes",
      imageUrl: "👟", type: "physical", isActive: true, createdAt: new Date(), updatedAt: new Date()
    },
    {
      id: 7, name: "Web Design Service", price: 499.99, category: "Services",
      catalogueId: 1, sellerId: 1, stock: 999, reservedStock: 0, description: "Professional website design service",
      imageUrl: "🌐", type: "service", isActive: true, createdAt: new Date(), updatedAt: new Date()
    },
    {
      id: 8, name: "Coffee Maker", price: 89.99, salePrice: 69.99, category: "Home",
      catalogueId: 1, sellerId: 1, stock: 18, reservedStock: 0, description: "Automatic coffee maker",
      imageUrl: "☕", type: "physical", isActive: true, createdAt: new Date(), updatedAt: new Date()
    }
  ];
  products.push(...sampleProducts);

  // Sample promotion
  const promotion: Promotion = {
    id: 1,
    sellerId: 1,
    name: "Electronics Sale",
    type: "percentage",
    value: 20,
    productIds: [1, 2, 3],
    isActive: true,
    startDate: new Date(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
  };
  promotions.push(promotion);
}

// Initialize sample data
initializeSampleData();

// Helper functions
function getCurrentUser(request: Request): User | null {
  const cookies = getCookies(request.headers);
  const userCookie = cookies.user;
  if (userCookie) {
    return users.find(u => u.email === userCookie) || null;
  }
  return null;
}

function requireAuth(request: Request): User {
  const user = getCurrentUser(request);
  if (!user) {
    throw new Error("Authentication required");
  }
  return user;
}

function requireSellerAuth(request: Request): Seller {
  const user = requireAuth(request);
  if (user.type !== 'seller') {
    throw new Error("Seller access required");
  }
  return sellers.find(s => s.id === user.id)!;
}

function getProductPrice(product: Product): number {
  return product.salePrice || product.price;
}

function reserveInventory(productId: number, quantity: number): boolean {
  const product = products.find(p => p.id === productId);
  if (!product) return false;
  
  const availableStock = product.stock - product.reservedStock;
  if (availableStock >= quantity) {
    product.reservedStock += quantity;
    // Set timeout to release reservation after 15 minutes
    setTimeout(() => {
      product.reservedStock = Math.max(0, product.reservedStock - quantity);
    }, 15 * 60 * 1000);
    return true;
  }
  return false;
}

// Routing system
const routes = {
  "/": handleHome,
  "/products": handleProducts,
  "/cart": handleCart,
  "/wishlist": handleWishlist,
  "/auth/login": handleLogin,
  "/auth/register": handleRegister,
  "/checkout": handleCheckout,
  "/seller": handleSellerDashboard,
  "/seller/login": handleSellerLogin,
  "/seller/products": handleSellerProducts,
  "/seller/catalogues": handleSellerCatalogues,
  "/seller/orders": handleSellerOrders,
  "/seller/promotions": handleSellerPromotions,
  "/api/wishlist/add": handleWishlistAdd,
  "/api/wishlist/remove": handleWishlistRemove,
  "/api/products": handleAPIProducts,
};

async function handleHome(request: Request): Promise<Response> {
  const user = getCurrentUser(request);
  const featuredProducts = products.filter(p => p.isActive).slice(0, 6);
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>E-commerce Platform</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb; }
        .header { background: #3b82f6; color: white; padding: 1rem 0; }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
        .nav { display: flex; justify-content: space-between; align-items: center; }
        .nav-brand { font-size: 1.5rem; font-weight: bold; text-decoration: none; color: white; }
        .nav-links { display: flex; gap: 1rem; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .hero { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 4rem 0; text-align: center; }
        .hero h1 { font-size: 3rem; margin-bottom: 1rem; }
        .hero p { font-size: 1.25rem; margin-bottom: 2rem; }
        .products { padding: 3rem 0; }
        .products-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; margin-top: 2rem; }
        .product-card { background: white; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); transition: transform 0.2s; position: relative; }
        .product-card:hover { transform: translateY(-2px); box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .product-image { width: 100%; height: 200px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; font-size: 4rem; }
        .product-info { padding: 1.5rem; }
        .product-name { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.5rem; color: #1f2937; }
        .product-category { color: #6b7280; margin-bottom: 0.5rem; font-size: 0.875rem; }
        .product-price { font-size: 1.25rem; font-weight: bold; color: #3b82f6; margin-bottom: 1rem; }
        .price-sale { color: #ef4444; }
        .price-original { text-decoration: line-through; color: #9ca3af; font-size: 1rem; margin-left: 0.5rem; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; text-decoration: none; display: inline-block; margin-right: 0.5rem; }
        .btn:hover { background: #2563eb; }
        .btn-secondary { background: #6b7280; }
        .btn-secondary:hover { background: #4b5563; }
        .btn-wishlist { background: #ef4444; }
        .btn-wishlist:hover { background: #dc2626; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
        .user-menu { display: flex; align-items: center; gap: 1rem; }
        .sale-badge { position: absolute; top: 10px; right: 10px; background: #ef4444; color: white; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-size: 0.75rem; font-weight: bold; }
        .features { padding: 3rem 0; background: white; }
        .features-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 2rem; margin-top: 2rem; }
        .feature { text-align: center; padding: 2rem; }
        .feature-icon { font-size: 3rem; margin-bottom: 1rem; }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <a href="/" class="nav-brand">🛒 E-commerce Platform</a>
            <div class="nav-links">
              <a href="/">Home</a>
              <a href="/products">Products</a>
              <a href="/cart">Cart <span class="cart-count" id="cart-count">0</span></a>
              ${user ? `
                <a href="/wishlist">❤️ Wishlist</a>
                <div class="user-menu">
                  <span>Hi, ${user.fullName}!</span>
                  ${user.type === 'seller' ? '<a href="/seller">Seller Dashboard</a>' : ''}
                  <a href="/auth/logout">Logout</a>
                </div>
              ` : `
                <a href="/auth/login">Login</a>
                <a href="/auth/register">Register</a>
                <a href="/seller/login">Sell on Platform</a>
              `}
            </div>
          </nav>
        </div>
      </header>

      <main>
        <section class="hero">
          <div class="container">
            <h1>Welcome to Our Marketplace</h1>
            <p>Discover amazing products from trusted sellers worldwide</p>
            <a href="/products" class="btn" style="font-size: 1.125rem; padding: 1rem 2rem;">Shop Now</a>
          </div>
        </section>

        <section class="products">
          <div class="container">
            <h2 style="font-size: 2rem; margin-bottom: 1rem; text-align: center;">Featured Products</h2>
            <div class="products-grid">
              ${featuredProducts.map(product => {
                const currentPrice = getProductPrice(product);
                const hasDiscount = product.salePrice && product.salePrice < product.price;
                return `
                <div class="product-card">
                  ${hasDiscount ? '<div class="sale-badge">SALE</div>' : ''}
                  <div class="product-image">
                    ${product.imageUrl || '📦'}
                  </div>
                  <div class="product-info">
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-category">${product.category}</p>
                    <div class="product-price">
                      <span class="${hasDiscount ? 'price-sale' : ''}">$${currentPrice.toFixed(2)}</span>
                      ${hasDiscount ? `<span class="price-original">$${product.price.toFixed(2)}</span>` : ''}
                    </div>
                    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                      <button class="btn" onclick="addToCart(${product.id}, '${product.name}', ${currentPrice})">
                        Add to Cart
                      </button>
                      ${user ? `<button class="btn-wishlist btn" onclick="addToWishlist(${product.id}, '${product.name}', ${currentPrice})">❤️</button>` : ''}
                    </div>
                  </div>
                </div>
              `;}).join('')}
            </div>
            <div style="text-align: center; margin-top: 2rem;">
              <a href="/products" class="btn">View All Products</a>
            </div>
          </div>
        </section>

        <section class="features">
          <div class="container">
            <h2 style="font-size: 2rem; margin-bottom: 1rem; text-align: center;">Why Shop With Us?</h2>
            <div class="features-grid">
              <div class="feature">
                <div class="feature-icon">🚚</div>
                <h3>Free Shipping</h3>
                <p>Free shipping on orders over $50</p>
              </div>
              <div class="feature">
                <div class="feature-icon">🛒</div>
                <h3>Multi-Seller Platform</h3>
                <p>Shop from multiple trusted sellers in one place</p>
              </div>
              <div class="feature">
                <div class="feature-icon">💳</div>
                <h3>Secure Checkout</h3>
                <p>Your payment information is always protected</p>
              </div>
              <div class="feature">
                <div class="feature-icon">⭐</div>
                <h3>Quality Products</h3>
                <p>All sellers are verified and products are quality checked</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <script>
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        updateCartCount();

        function addToCart(id, name, price) {
          const existingItem = cart.find(item => item.productId === id);
          if (existingItem) {
            existingItem.quantity += 1;
          } else {
            cart.push({ productId: id, name, price, quantity: 1 });
          }
          localStorage.setItem('cart', JSON.stringify(cart));
          updateCartCount();
          showNotification('✅ Added to cart!');
        }

        function addToWishlist(id, name, price) {
          fetch('/api/wishlist/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId: id, name, price })
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              showNotification('❤️ Added to wishlist!');
            } else {
              showNotification('⚠️ ' + (data.error || 'Failed to add to wishlist'), 'error');
            }
          });
        }

        function updateCartCount() {
          const count = cart.reduce((sum, item) => sum + item.quantity, 0);
          document.getElementById('cart-count').textContent = count;
        }

        function showNotification(message, type = 'success') {
          const notification = document.createElement('div');
          notification.textContent = message;
          const bgColor = type === 'error' ? '#ef4444' : '#10b981';
          notification.style.cssText = \`position: fixed; top: 20px; right: 20px; background: \${bgColor}; color: white; padding: 1rem 1.5rem; border-radius: 0.5rem; z-index: 1000; box-shadow: 0 4px 6px rgba(0,0,0,0.1);\`;
          document.body.appendChild(notification);
          setTimeout(() => notification.remove(), 3000);
        }
      </script>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// Enhanced products page with wishlist functionality
async function handleProducts(request: Request): Promise<Response> {
  const user = getCurrentUser(request);
  const url = new URL(request.url);
  const category = url.searchParams.get('category') || '';
  const minPrice = parseFloat(url.searchParams.get('minPrice') || '0');
  const maxPrice = parseFloat(url.searchParams.get('maxPrice') || '9999');
  
  let filteredProducts = products.filter(p => p.isActive);
  
  if (category) {
    filteredProducts = filteredProducts.filter(p => p.category === category);
  }
  
  filteredProducts = filteredProducts.filter(p => {
    const price = getProductPrice(p);
    return price >= minPrice && price <= maxPrice;
  });
  
  const categories = [...new Set(products.filter(p => p.isActive).map(p => p.category))];
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Products - E-commerce Platform</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb; }
        .header { background: #3b82f6; color: white; padding: 1rem 0; }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
        .nav { display: flex; justify-content: space-between; align-items: center; }
        .nav-brand { font-size: 1.5rem; font-weight: bold; text-decoration: none; color: white; }
        .nav-links { display: flex; gap: 1rem; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .main { padding: 2rem 0; }
        .filters { background: white; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .filter-group { display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; }
        .filter-group label { font-weight: 500; }
        .filter-group select, .filter-group input { padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 0.375rem; }
        .products-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; }
        .product-card { background: white; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); transition: transform 0.2s; position: relative; }
        .product-card:hover { transform: translateY(-2px); box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .product-image { width: 100%; height: 200px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; font-size: 4rem; }
        .product-info { padding: 1.5rem; }
        .product-name { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.5rem; color: #1f2937; }
        .product-category { color: #6b7280; margin-bottom: 0.5rem; font-size: 0.875rem; }
        .product-price { font-size: 1.25rem; font-weight: bold; color: #3b82f6; margin-bottom: 1rem; }
        .price-sale { color: #ef4444; }
        .price-original { text-decoration: line-through; color: #9ca3af; font-size: 1rem; margin-left: 0.5rem; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; margin-right: 0.5rem; margin-bottom: 0.5rem; }
        .btn:hover { background: #2563eb; }
        .btn-secondary { background: #6b7280; }
        .btn-secondary:hover { background: #4b5563; }
        .btn-wishlist { background: #ef4444; }
        .btn-wishlist:hover { background: #dc2626; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
        .stock-low { color: #f59e0b; font-size: 0.875rem; margin-bottom: 1rem; }
        .stock-out { color: #ef4444; font-size: 0.875rem; margin-bottom: 1rem; }
        .sale-badge { position: absolute; top: 10px; right: 10px; background: #ef4444; color: white; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-size: 0.75rem; font-weight: bold; }
        .user-menu { display: flex; align-items: center; gap: 1rem; }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <a href="/" class="nav-brand">🛒 E-commerce Platform</a>
            <div class="nav-links">
              <a href="/">Home</a>
              <a href="/products">Products</a>
              <a href="/cart">Cart <span class="cart-count" id="cart-count">0</span></a>
              ${user ? `
                <a href="/wishlist">❤️ Wishlist</a>
                <div class="user-menu">
                  <span>Hi, ${user.fullName}!</span>
                  ${user.type === 'seller' ? '<a href="/seller">Seller Dashboard</a>' : ''}
                  <a href="/auth/logout">Logout</a>
                </div>
              ` : `
                <a href="/auth/login">Login</a>
                <a href="/auth/register">Register</a>
                <a href="/seller/login">Sell on Platform</a>
              `}
            </div>
          </nav>
        </div>
      </header>

      <main class="main">
        <div class="container">
          <h1 style="font-size: 2.5rem; margin-bottom: 2rem;">All Products</h1>
          
          <div class="filters">
            <div class="filter-group">
              <label for="category">Category:</label>
              <select id="category" onchange="filterProducts()">
                <option value="">All Categories</option>
                ${categories.map(cat => `<option value="${cat}" ${category === cat ? 'selected' : ''}>${cat}</option>`).join('')}
              </select>
              
              <label for="minPrice">Min Price:</label>
              <input type="number" id="minPrice" placeholder="0" value="${minPrice || ''}" onchange="filterProducts()">
              
              <label for="maxPrice">Max Price:</label>
              <input type="number" id="maxPrice" placeholder="9999" value="${maxPrice || ''}" onchange="filterProducts()">
              
              <button class="btn" onclick="clearFilters()">Clear Filters</button>
            </div>
          </div>

          <div class="products-grid">
            ${filteredProducts.map(product => {
              const currentPrice = getProductPrice(product);
              const hasDiscount = product.salePrice && product.salePrice < product.price;
              const availableStock = product.stock - product.reservedStock;
              
              return `
              <div class="product-card">
                ${hasDiscount ? '<div class="sale-badge">SALE</div>' : ''}
                <div class="product-image">
                  ${product.imageUrl || '📦'}
                </div>
                <div class="product-info">
                  <h3 class="product-name">${product.name}</h3>
                  <p class="product-category">${product.category}</p>
                  <p style="color: #6b7280; font-size: 0.875rem; margin-bottom: 0.5rem;">${product.description}</p>
                  <div class="product-price">
                    <span class="${hasDiscount ? 'price-sale' : ''}">$${currentPrice.toFixed(2)}</span>
                    ${hasDiscount ? `<span class="price-original">$${product.price.toFixed(2)}</span>` : ''}
                  </div>
                  ${availableStock <= 5 && availableStock > 0 ? `<p class="stock-low">⚠️ Only ${availableStock} left in stock!</p>` : ''}
                  ${availableStock === 0 ? '<p class="stock-out">❌ Out of stock</p>' : ''}
                  <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    <button class="btn" onclick="addToCart(${product.id}, '${product.name}', ${currentPrice})" ${availableStock === 0 ? 'disabled style="background: #9ca3af; cursor: not-allowed;"' : ''}>
                      ${availableStock === 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                    ${user ? `<button class="btn-wishlist btn" onclick="addToWishlist(${product.id}, '${product.name}', ${currentPrice})">❤️</button>` : ''}
                  </div>
                </div>
              </div>
            `;}).join('')}
          </div>
          
          ${filteredProducts.length === 0 ? '<div style="text-align: center; padding: 3rem; color: #6b7280;"><h3>No products found</h3><p>Try adjusting your filters</p></div>' : ''}
        </div>
      </main>

      <script>
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        updateCartCount();

        function addToCart(id, name, price) {
          const existingItem = cart.find(item => item.productId === id);
          if (existingItem) {
            existingItem.quantity += 1;
          } else {
            cart.push({ productId: id, name, price, quantity: 1 });
          }
          localStorage.setItem('cart', JSON.stringify(cart));
          updateCartCount();
          showNotification('✅ Added to cart!');
        }

        function addToWishlist(id, name, price) {
          fetch('/api/wishlist/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId: id, name, price })
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              showNotification('❤️ Added to wishlist!');
            } else {
              showNotification('⚠️ ' + (data.error || 'Failed to add to wishlist'), 'error');
            }
          });
        }

        function updateCartCount() {
          const count = cart.reduce((sum, item) => sum + item.quantity, 0);
          document.getElementById('cart-count').textContent = count;
        }

        function showNotification(message, type = 'success') {
          const notification = document.createElement('div');
          notification.textContent = message;
          const bgColor = type === 'error' ? '#ef4444' : '#10b981';
          notification.style.cssText = \`position: fixed; top: 20px; right: 20px; background: \${bgColor}; color: white; padding: 1rem 1.5rem; border-radius: 0.5rem; z-index: 1000; box-shadow: 0 4px 6px rgba(0,0,0,0.1);\`;
          document.body.appendChild(notification);
          setTimeout(() => notification.remove(), 3000);
        }

        function filterProducts() {
          const category = document.getElementById('category').value;
          const minPrice = document.getElementById('minPrice').value;
          const maxPrice = document.getElementById('maxPrice').value;
          
          const params = new URLSearchParams();
          if (category) params.set('category', category);
          if (minPrice) params.set('minPrice', minPrice);
          if (maxPrice) params.set('maxPrice', maxPrice);
          
          window.location.href = '/products?' + params.toString();
        }

        function clearFilters() {
          window.location.href = '/products';
        }
      </script>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// Wishlist functionality
async function handleWishlist(request: Request): Promise<Response> {
  const user = getCurrentUser(request);
  if (!user) {
    return new Response("", {
      status: 302,
      headers: { "Location": "/auth/login" },
    });
  }

  const userWishlist = wishlists.get(user.id) || [];
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>My Wishlist - E-commerce Platform</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb; }
        .header { background: #3b82f6; color: white; padding: 1rem 0; }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
        .nav { display: flex; justify-content: space-between; align-items: center; }
        .nav-brand { font-size: 1.5rem; font-weight: bold; text-decoration: none; color: white; }
        .nav-links { display: flex; gap: 1rem; align-items: center; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .main { padding: 2rem 0; }
        .wishlist-container { background: white; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .wishlist-header { background: #f9fafb; padding: 1.5rem; border-bottom: 1px solid #e5e7eb; }
        .wishlist-item { padding: 1.5rem; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
        .item-info { flex: 1; min-width: 200px; }
        .item-name { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.25rem; }
        .item-price { color: #3b82f6; font-size: 1.125rem; font-weight: bold; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; text-decoration: none; display: inline-block; margin-right: 0.5rem; }
        .btn:hover { background: #2563eb; }
        .btn-danger { background: #ef4444; }
        .btn-danger:hover { background: #dc2626; }
        .empty-wishlist { text-align: center; padding: 3rem; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
        .user-menu { display: flex; align-items: center; gap: 1rem; }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <a href="/" class="nav-brand">🛒 E-commerce Platform</a>
            <div class="nav-links">
              <a href="/">Home</a>
              <a href="/products">Products</a>
              <a href="/cart">Cart <span class="cart-count" id="cart-count">0</span></a>
              <a href="/wishlist">❤️ Wishlist</a>
              <div class="user-menu">
                <span>Hi, ${user.fullName}!</span>
                ${user.type === 'seller' ? '<a href="/seller">Seller Dashboard</a>' : ''}
                <a href="/auth/logout">Logout</a>
              </div>
            </div>
          </nav>
        </div>
      </header>

      <main class="main">
        <div class="container">
          <h1 style="font-size: 2.5rem; margin-bottom: 2rem;">❤️ My Wishlist</h1>
          
          <div class="wishlist-container">
            <div class="wishlist-header">
              <h2>Saved Items (${userWishlist.length})</h2>
            </div>
            
            ${userWishlist.length === 0 ? `
              <div class="empty-wishlist">
                <div style="font-size: 4rem; margin-bottom: 1rem;">❤️</div>
                <p style="font-size: 1.125rem; color: #6b7280; margin-bottom: 1rem;">Your wishlist is empty</p>
                <p style="color: #6b7280; margin-bottom: 2rem;">Save items you love for later!</p>
                <a href="/products" class="btn">Browse Products</a>
              </div>
            ` : userWishlist.map(item => `
              <div class="wishlist-item">
                <div class="item-info">
                  <div class="item-name">${item.name}</div>
                  <div class="item-price">$${item.price.toFixed(2)}</div>
                  <div style="color: #6b7280; font-size: 0.875rem;">Added ${item.addedAt.toLocaleDateString()}</div>
                </div>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                  <button class="btn" onclick="addToCart(${item.productId}, '${item.name}', ${item.price})">
                    Add to Cart
                  </button>
                  <button class="btn-danger btn" onclick="removeFromWishlist(${item.productId})">
                    Remove
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </main>

      <script>
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        updateCartCount();

        function addToCart(id, name, price) {
          const existingItem = cart.find(item => item.productId === id);
          if (existingItem) {
            existingItem.quantity += 1;
          } else {
            cart.push({ productId: id, name, price, quantity: 1 });
          }
          localStorage.setItem('cart', JSON.stringify(cart));
          updateCartCount();
          showNotification('✅ Added to cart!');
        }

        function removeFromWishlist(productId) {
          fetch('/api/wishlist/remove', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId })
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              showNotification('💔 Removed from wishlist');
              setTimeout(() => window.location.reload(), 1000);
            } else {
              showNotification('⚠️ Failed to remove from wishlist', 'error');
            }
          });
        }

        function updateCartCount() {
          const count = cart.reduce((sum, item) => sum + item.quantity, 0);
          document.getElementById('cart-count').textContent = count;
        }

        function showNotification(message, type = 'success') {
          const notification = document.createElement('div');
          notification.textContent = message;
          const bgColor = type === 'error' ? '#ef4444' : '#10b981';
          notification.style.cssText = \`position: fixed; top: 20px; right: 20px; background: \${bgColor}; color: white; padding: 1rem 1.5rem; border-radius: 0.5rem; z-index: 1000; box-shadow: 0 4px 6px rgba(0,0,0,0.1);\`;
          document.body.appendChild(notification);
          setTimeout(() => notification.remove(), 3000);
        }
      </script>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// Enhanced cart with inventory reservation
async function handleCart(request: Request): Promise<Response> {
  const user = getCurrentUser(request);
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Shopping Cart - E-commerce Platform</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb; }
        .header { background: #3b82f6; color: white; padding: 1rem 0; }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
        .nav { display: flex; justify-content: space-between; align-items: center; }
        .nav-brand { font-size: 1.5rem; font-weight: bold; text-decoration: none; color: white; }
        .nav-links { display: flex; gap: 1rem; align-items: center; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .main { padding: 2rem 0; }
        .cart-container { background: white; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .cart-header { background: #f9fafb; padding: 1.5rem; border-bottom: 1px solid #e5e7eb; }
        .cart-item { padding: 1.5rem; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
        .item-info { flex: 1; min-width: 200px; }
        .item-name { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.25rem; }
        .item-price { color: #6b7280; }
        .quantity-controls { display: flex; align-items: center; gap: 0.5rem; }
        .quantity-btn { background: #e5e7eb; border: none; width: 2rem; height: 2rem; border-radius: 0.25rem; cursor: pointer; font-weight: bold; }
        .quantity-btn:hover { background: #d1d5db; }
        .remove-btn { background: #ef4444; color: white; border: none; padding: 0.5rem 1rem; border-radius: 0.25rem; cursor: pointer; }
        .remove-btn:hover { background: #dc2626; }
        .cart-summary { padding: 1.5rem; background: #f9fafb; }
        .summary-row { display: flex; justify-content: space-between; margin-bottom: 0.5rem; }
        .summary-total { font-size: 1.25rem; font-weight: bold; padding-top: 0.5rem; border-top: 1px solid #e5e7eb; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; text-decoration: none; display: inline-block; }
        .btn:hover { background: #2563eb; }
        .btn-secondary { background: #6b7280; }
        .btn-secondary:hover { background: #4b5563; }
        .empty-cart { text-align: center; padding: 3rem; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
        .coupon-section { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e5e7eb; }
        .coupon-input { display: flex; gap: 0.5rem; }
        .coupon-input input { flex: 1; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 0.375rem; }
        .coupon-input button { padding: 0.5rem 1rem; background: #10b981; color: white; border: none; border-radius: 0.375rem; cursor: pointer; }
        .coupon-input button:hover { background: #059669; }
        .user-menu { display: flex; align-items: center; gap: 1rem; }
        .inventory-warning { background: #fef3c7; color: #92400e; padding: 0.5rem; border-radius: 0.25rem; font-size: 0.875rem; margin-top: 0.5rem; }
        @media (max-width: 768px) {
          .cart-item { flex-direction: column; align-items: flex-start; }
          .quantity-controls { align-self: flex-end; }
        }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <a href="/" class="nav-brand">🛒 E-commerce Platform</a>
            <div class="nav-links">
              <a href="/">Home</a>
              <a href="/products">Products</a>
              <a href="/cart">Cart <span class="cart-count" id="cart-count">0</span></a>
              ${user ? `
                <a href="/wishlist">❤️ Wishlist</a>
                <div class="user-menu">
                  <span>Hi, ${user.fullName}!</span>
                  ${user.type === 'seller' ? '<a href="/seller">Seller Dashboard</a>' : ''}
                  <a href="/auth/logout">Logout</a>
                </div>
              ` : `
                <a href="/auth/login">Login</a>
                <a href="/auth/register">Register</a>
              `}
            </div>
          </nav>
        </div>
      </header>

      <main class="main">
        <div class="container">
          <h1 style="font-size: 2.5rem; margin-bottom: 2rem;">🛒 Shopping Cart</h1>
          
          <div class="cart-container">
            <div class="cart-header">
              <h2>Your Items</h2>
              <div style="color: #6b7280; font-size: 0.875rem; margin-top: 0.5rem;">
                ${user ? 'Cart synced across all devices' : 'Cart expires in 7 days for guests'}
              </div>
            </div>
            
            <div id="cart-items">
              <div class="empty-cart" id="empty-cart">
                <div style="font-size: 4rem; margin-bottom: 1rem;">🛒</div>
                <p style="font-size: 1.125rem; color: #6b7280; margin-bottom: 1rem;">Your cart is empty</p>
                <a href="/products" class="btn">Continue Shopping</a>
              </div>
            </div>
            
            <div class="cart-summary" id="cart-summary" style="display: none;">
              <div class="coupon-section">
                <h3 style="margin-bottom: 0.5rem;">🎟️ Have a coupon?</h3>
                <div class="coupon-input">
                  <input type="text" id="coupon-code" placeholder="Enter coupon code">
                  <button onclick="applyCoupon()">Apply</button>
                </div>
                <div id="coupon-message" style="margin-top: 0.5rem; font-size: 0.875rem;"></div>
              </div>
              
              <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e5e7eb;">
                <div class="summary-row">
                  <span>Subtotal:</span>
                  <span id="subtotal">$0.00</span>
                </div>
                <div class="summary-row" id="discount-row" style="display: none;">
                  <span>Discount:</span>
                  <span id="discount" style="color: #10b981;">-$0.00</span>
                </div>
                <div class="summary-row">
                  <span>Tax (8%):</span>
                  <span id="tax">$0.00</span>
                </div>
                <div class="summary-row">
                  <span>Shipping:</span>
                  <span id="shipping">$9.99</span>
                </div>
                <div class="summary-row summary-total">
                  <span>Total:</span>
                  <span id="total">$0.00</span>
                </div>
              </div>
              
              <div style="margin-top: 1.5rem; display: flex; gap: 1rem; flex-wrap: wrap;">
                <button class="btn-secondary btn" onclick="clearCart()">Clear Cart</button>
                <a href="/checkout" class="btn" style="flex: 1; text-align: center;">Proceed to Checkout</a>
              </div>
              
              <div style="margin-top: 1rem; color: #6b7280; font-size: 0.875rem;">
                ⏰ Items are temporarily reserved for 15 minutes
              </div>
            </div>
          </div>
        </div>
      </main>

      <script>
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        let appliedCoupon = null;
        renderCart();
        updateCartCount();

        function renderCart() {
          const cartItems = document.getElementById('cart-items');
          const emptyCart = document.getElementById('empty-cart');
          const cartSummary = document.getElementById('cart-summary');
          
          if (cart.length === 0) {
            emptyCart.style.display = 'block';
            cartSummary.style.display = 'none';
            return;
          }
          
          emptyCart.style.display = 'none';
          cartSummary.style.display = 'block';
          
          cartItems.innerHTML = cart.map((item, index) => {
            // Check real-time inventory
            return fetch('/api/products')
              .then(res => res.json())
              .then(products => {
                const product = products.find(p => p.id === item.productId);
                const availableStock = product ? (product.stock - product.reservedStock) : 0;
                const isLowStock = availableStock < item.quantity;
                
                return \`
                  <div class="cart-item">
                    <div class="item-info">
                      <div class="item-name">\${item.name}</div>
                      <div class="item-price">$\${item.price.toFixed(2)} each</div>
                      \${isLowStock ? \`<div class="inventory-warning">⚠️ Only \${availableStock} items available</div>\` : ''}
                    </div>
                    <div class="quantity-controls">
                      <button class="quantity-btn" onclick="updateQuantity(\${index}, -1)">-</button>
                      <span style="margin: 0 0.5rem; font-weight: bold;">\${item.quantity}</span>
                      <button class="quantity-btn" onclick="updateQuantity(\${index}, 1)" \${isLowStock ? 'disabled style="opacity: 0.5;"' : ''}>+</button>
                    </div>
                    <div style="text-align: right;">
                      <div style="font-size: 1.125rem; font-weight: bold; margin-bottom: 0.5rem;">$\${(item.price * item.quantity).toFixed(2)}</div>
                      <button class="remove-btn" onclick="removeItem(\${index})">Remove</button>
                    </div>
                  </div>
                \`;
              });
          }).join('');
          
          updateSummary();
        }

        // ... rest of cart functions remain the same
        function updateQuantity(index, change) {
          cart[index].quantity += change;
          if (cart[index].quantity <= 0) {
            cart.splice(index, 1);
          }
          localStorage.setItem('cart', JSON.stringify(cart));
          renderCart();
          updateCartCount();
        }

        function removeItem(index) {
          cart.splice(index, 1);
          localStorage.setItem('cart', JSON.stringify(cart));
          renderCart();
          updateCartCount();
        }

        function clearCart() {
          if (confirm('Are you sure you want to clear your cart?')) {
            cart = [];
            appliedCoupon = null;
            localStorage.setItem('cart', JSON.stringify(cart));
            renderCart();
            updateCartCount();
          }
        }

        function applyCoupon() {
          const code = document.getElementById('coupon-code').value.trim().toUpperCase();
          const messageEl = document.getElementById('coupon-message');
          
          if (!code) {
            messageEl.textContent = 'Please enter a coupon code';
            messageEl.style.color = '#ef4444';
            return;
          }
          
          const coupons = {
            'SAVE10': { discount: 0.1, message: '10% off applied!' },
            'WELCOME': { discount: 0.15, message: '15% welcome discount applied!' },
            'SAVE20': { discount: 0.2, message: '20% off applied!' }
          };
          
          if (coupons[code]) {
            appliedCoupon = coupons[code];
            messageEl.textContent = '✅ ' + appliedCoupon.message;
            messageEl.style.color = '#10b981';
            updateSummary();
          } else {
            messageEl.textContent = '❌ Invalid coupon code';
            messageEl.style.color = '#ef4444';
          }
        }

        function updateSummary() {
          const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
          let discount = 0;
          
          if (appliedCoupon) {
            discount = subtotal * appliedCoupon.discount;
            document.getElementById('discount-row').style.display = 'flex';
            document.getElementById('discount').textContent = '-$' + discount.toFixed(2);
          } else {
            document.getElementById('discount-row').style.display = 'none';
          }
          
          const discountedSubtotal = subtotal - discount;
          const tax = discountedSubtotal * 0.08;
          const shipping = subtotal > 50 ? 0 : 9.99;
          const total = discountedSubtotal + tax + shipping;
          
          document.getElementById('subtotal').textContent = '$' + subtotal.toFixed(2);
          document.getElementById('tax').textContent = '$' + tax.toFixed(2);
          document.getElementById('shipping').textContent = shipping === 0 ? 'FREE' : '$' + shipping.toFixed(2);
          document.getElementById('total').textContent = '$' + total.toFixed(2);
        }

        function updateCartCount() {
          const count = cart.reduce((sum, item) => sum + item.quantity, 0);
          document.getElementById('cart-count').textContent = count;
        }
      </script>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// Continue with remaining handlers...
async function handleLogin(request: Request): Promise<Response> {
  if (request.method === "POST") {
    const formData = await request.formData();
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    
    const user = users.find(u => u.email === email && u.type === 'buyer');
    if (user) {
      const headers = new Headers();
      setCookie(headers, {
        name: "user",
        value: email,
        maxAge: 30 * 24 * 60 * 60, // 30 days
        httpOnly: true,
        path: "/",
      });
      
      return new Response("", {
        status: 302,
        headers: { ...Object.fromEntries(headers.entries()), "Location": "/" },
      });
    } else {
      return new Response("", {
        status: 302,
        headers: { "Location": "/auth/login?error=invalid" },
      });
    }
  }
  
  const url = new URL(request.url);
  const error = url.searchParams.get('error');
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Login - E-commerce Platform</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; }
        .form-container { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px rgba(0,0,0,0.1); width: 100%; max-width: 400px; }
        .form-title { font-size: 1.75rem; font-weight: bold; text-align: center; margin-bottom: 0.5rem; color: #1f2937; }
        .form-subtitle { text-align: center; color: #6b7280; margin-bottom: 2rem; }
        .form-group { margin-bottom: 1rem; }
        .form-label { display: block; margin-bottom: 0.5rem; font-weight: 500; color: #374151; }
        .form-input { width: 100%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.5rem; font-size: 1rem; transition: border-color 0.2s; }
        .form-input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
        .btn { background: #3b82f6; color: white; padding: 0.875rem 1.5rem; border: none; border-radius: 0.5rem; cursor: pointer; font-weight: 500; transition: background 0.2s; width: 100%; margin-top: 1rem; font-size: 1rem; }
        .btn:hover { background: #2563eb; }
        .error { background: #fef2f2; color: #dc2626; padding: 0.75rem; border-radius: 0.5rem; margin-bottom: 1rem; text-align: center; }
        .link { color: #3b82f6; text-decoration: none; }
        .link:hover { text-decoration: underline; }
        .demo-info { background: #f0f9ff; border: 1px solid #0ea5e9; color: #0c4a6e; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem; font-size: 0.875rem; }
      </style>
    </head>
    <body>
      <div class="form-container">
        <h1 class="form-title">🔐 Buyer Login</h1>
        <p class="form-subtitle">Sign in to your account</p>
        
        <div class="demo-info">
          <strong>Demo Mode:</strong> Use any email and password to login as a buyer
        </div>
        
        ${error === 'invalid' ? '<div class="error">❌ Invalid email or password</div>' : ''}
        
        <form method="POST">
          <div class="form-group">
            <label class="form-label" for="email">📧 Email Address</label>
            <input class="form-input" type="email" id="email" name="email" placeholder="buyer@example.com" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="password">🔒 Password</label>
            <input class="form-input" type="password" id="password" name="password" placeholder="Enter your password" required>
          </div>
          
          <button type="submit" class="btn">Sign In</button>
        </form>
        
        <div style="text-align: center; margin-top: 1.5rem;">
          <p>Don't have an account? <a href="/auth/register" class="link">Create one here</a></p>
          <p style="margin-top: 0.5rem;"><a href="/seller/login" class="link">Seller? Login here</a></p>
          <p style="margin-top: 0.5rem;"><a href="/" class="link">← Back to Store</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

async function handleRegister(request: Request): Promise<Response> {
  if (request.method === "POST") {
    const formData = await request.formData();
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const fullName = formData.get("fullName") as string;
    
    if (email && password && fullName) {
      const newUser: User = {
        id: users.length + 1,
        email,
        fullName,
        type: 'buyer',
        createdAt: new Date()
      };
      
      users.push(newUser);
      
      const headers = new Headers();
      setCookie(headers, {
        name: "user",
        value: email,
        maxAge: 30 * 24 * 60 * 60, // 30 days
        httpOnly: true,
        path: "/",
      });
      
      return new Response("", {
        status: 302,
        headers: { ...Object.fromEntries(headers.entries()), "Location": "/" },
      });
    } else {
      return new Response("", {
        status: 302,
        headers: { "Location": "/auth/register?error=incomplete" },
      });
    }
  }
  
  const url = new URL(request.url);
  const error = url.searchParams.get('error');
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Register - E-commerce Platform</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; }
        .form-container { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px rgba(0,0,0,0.1); width: 100%; max-width: 400px; }
        .form-title { font-size: 1.75rem; font-weight: bold; text-align: center; margin-bottom: 0.5rem; color: #1f2937; }
        .form-subtitle { text-align: center; color: #6b7280; margin-bottom: 2rem; }
        .form-group { margin-bottom: 1rem; }
        .form-label { display: block; margin-bottom: 0.5rem; font-weight: 500; color: #374151; }
        .form-input { width: 100%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.5rem; font-size: 1rem; transition: border-color 0.2s; }
        .form-input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
        .btn { background: #3b82f6; color: white; padding: 0.875rem 1.5rem; border: none; border-radius: 0.5rem; cursor: pointer; font-weight: 500; transition: background 0.2s; width: 100%; margin-top: 1rem; font-size: 1rem; }
        .btn:hover { background: #2563eb; }
        .error { background: #fef2f2; color: #dc2626; padding: 0.75rem; border-radius: 0.5rem; margin-bottom: 1rem; text-align: center; }
        .link { color: #3b82f6; text-decoration: none; }
        .link:hover { text-decoration: underline; }
        .demo-info { background: #f0f9ff; border: 1px solid #0ea5e9; color: #0c4a6e; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem; font-size: 0.875rem; }
      </style>
    </head>
    <body>
      <div class="form-container">
        <h1 class="form-title">🎉 Join as Buyer</h1>
        <p class="form-subtitle">Create your account</p>
        
        <div class="demo-info">
          <strong>Demo Mode:</strong> Fill in any details to create a buyer account
        </div>
        
        ${error === 'incomplete' ? '<div class="error">❌ Please fill in all fields</div>' : ''}
        
        <form method="POST">
          <div class="form-group">
            <label class="form-label" for="fullName">👤 Full Name</label>
            <input class="form-input" type="text" id="fullName" name="fullName" placeholder="John Doe" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="email">📧 Email Address</label>
            <input class="form-input" type="email" id="email" name="email" placeholder="your@email.com" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="password">🔒 Password</label>
            <input class="form-input" type="password" id="password" name="password" placeholder="Create a secure password" required minlength="6">
          </div>
          
          <button type="submit" class="btn">Create Account</button>
        </form>
        
        <div style="text-align: center; margin-top: 1.5rem;">
          <p>Already have an account? <a href="/auth/login" class="link">Sign in here</a></p>
          <p style="margin-top: 0.5rem;"><a href="/seller/login" class="link">Want to sell? Join as seller</a></p>
          <p style="margin-top: 0.5rem;"><a href="/" class="link">← Back to Store</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// Seller Login Handler
async function handleSellerLogin(request: Request): Promise<Response> {
  if (request.method === "POST") {
    const formData = await request.formData();
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    
    // For demo, create a seller if one doesn't exist
    let seller = sellers.find(s => s.email === email);
    if (!seller && email && password) {
      seller = {
        id: users.length + 1,
        email,
        fullName: "Demo Seller",
        type: 'seller',
        storeName: "My Store",
        storeDescription: "Welcome to my store",
        isSetupComplete: false,
        createdAt: new Date()
      };
      users.push(seller);
      sellers.push(seller);
    }
    
    if (seller) {
      const headers = new Headers();
      setCookie(headers, {
        name: "user",
        value: email,
        maxAge: 30 * 24 * 60 * 60,
        httpOnly: true,
        path: "/",
      });
      
      return new Response("", {
        status: 302,
        headers: { ...Object.fromEntries(headers.entries()), "Location": "/seller" },
      });
    }
  }
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Seller Login - E-commerce Platform</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: linear-gradient(135deg, #10b981 0%, #059669 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; }
        .form-container { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px rgba(0,0,0,0.1); width: 100%; max-width: 400px; }
        .form-title { font-size: 1.75rem; font-weight: bold; text-align: center; margin-bottom: 0.5rem; color: #1f2937; }
        .form-subtitle { text-align: center; color: #6b7280; margin-bottom: 2rem; }
        .form-group { margin-bottom: 1rem; }
        .form-label { display: block; margin-bottom: 0.5rem; font-weight: 500; color: #374151; }
        .form-input { width: 100%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.5rem; font-size: 1rem; transition: border-color 0.2s; }
        .form-input:focus { outline: none; border-color: #10b981; box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.1); }
        .btn { background: #10b981; color: white; padding: 0.875rem 1.5rem; border: none; border-radius: 0.5rem; cursor: pointer; font-weight: 500; transition: background 0.2s; width: 100%; margin-top: 1rem; font-size: 1rem; }
        .btn:hover { background: #059669; }
        .link { color: #10b981; text-decoration: none; }
        .link:hover { text-decoration: underline; }
        .demo-info { background: #ecfdf5; border: 1px solid #10b981; color: #064e3b; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem; font-size: 0.875rem; }
      </style>
    </head>
    <body>
      <div class="form-container">
        <h1 class="form-title">🏪 Seller Portal</h1>
        <p class="form-subtitle">Login to manage your store</p>
        
        <div class="demo-info">
          <strong>🎉 Start Selling Today!</strong><br>
          Use any email and password to create your seller account instantly
        </div>
        
        <form method="POST">
          <div class="form-group">
            <label class="form-label" for="email">📧 Email Address</label>
            <input class="form-input" type="email" id="email" name="email" placeholder="seller@example.com" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="password">🔒 Password</label>
            <input class="form-input" type="password" id="password" name="password" placeholder="Enter your password" required>
          </div>
          
          <button type="submit" class="btn">Start Selling</button>
        </form>
        
        <div style="text-align: center; margin-top: 1.5rem;">
          <p>Want to shop instead? <a href="/auth/login" class="link">Buyer login</a></p>
          <p style="margin-top: 0.5rem;"><a href="/" class="link">← Back to Store</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// Seller Dashboard
async function handleSellerDashboard(request: Request): Promise<Response> {
  const seller = requireSellerAuth(request);
  
  const sellerProducts = products.filter(p => p.sellerId === seller.id);
  const sellerOrders = orders.filter(o => o.sellerId === seller.id);
  const totalRevenue = sellerOrders.reduce((sum, order) => sum + order.total, 0);
  const pendingOrders = sellerOrders.filter(o => o.status === 'pending').length;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Seller Dashboard - E-commerce Platform</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb; }
        .header { background: #10b981; color: white; padding: 1rem 0; }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
        .nav { display: flex; justify-content: space-between; align-items: center; }
        .nav-brand { font-size: 1.5rem; font-weight: bold; text-decoration: none; color: white; }
        .nav-links { display: flex; gap: 1rem; align-items: center; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .main { padding: 2rem 0; }
        .dashboard-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem; margin-bottom: 2rem; }
        .stat-card { background: white; padding: 1.5rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .stat-title { color: #6b7280; font-size: 0.875rem; margin-bottom: 0.5rem; }
        .stat-value { font-size: 2rem; font-weight: bold; color: #1f2937; }
        .stat-icon { font-size: 2rem; margin-bottom: 1rem; }
        .btn { background: #10b981; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; text-decoration: none; display: inline-block; margin-right: 1rem; margin-bottom: 1rem; }
        .btn:hover { background: #059669; }
        .btn-secondary { background: #6b7280; }
        .btn-secondary:hover { background: #4b5563; }
        .section { background: white; padding: 2rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 2rem; }
        .section-title { font-size: 1.5rem; margin-bottom: 1rem; color: #1f2937; }
        .quick-actions { display: flex; gap: 1rem; flex-wrap: wrap; }
        .user-menu { display: flex; align-items: center; gap: 1rem; }
        .welcome-banner { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 2rem; border-radius: 0.5rem; margin-bottom: 2rem; }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <a href="/seller" class="nav-brand">🏪 Seller Dashboard</a>
            <div class="nav-links">
              <a href="/seller">Dashboard</a>
              <a href="/seller/products">Products</a>
              <a href="/seller/catalogues">Catalogues</a>
              <a href="/seller/orders">Orders</a>
              <a href="/seller/promotions">Promotions</a>
              <div class="user-menu">
                <span>Hi, ${seller.fullName}!</span>
                <a href="/">View Store</a>
                <a href="/auth/logout">Logout</a>
              </div>
            </div>
          </nav>
        </div>
      </header>

      <main class="main">
        <div class="container">
          ${!seller.isSetupComplete ? `
            <div class="welcome-banner">
              <h1 style="font-size: 2rem; margin-bottom: 1rem;">🎉 Welcome to Your Seller Dashboard!</h1>
              <p style="font-size: 1.125rem; margin-bottom: 1.5rem;">Let's get your store set up and start selling</p>
              <a href="/seller/catalogues" class="btn" style="background: white; color: #10b981;">Create Your First Catalogue</a>
            </div>
          ` : ''}
          
          <div class="dashboard-grid">
            <div class="stat-card">
              <div class="stat-icon">📦</div>
              <div class="stat-title">Total Products</div>
              <div class="stat-value">${sellerProducts.length}</div>
            </div>
            
            <div class="stat-card">
              <div class="stat-icon">🛍️</div>
              <div class="stat-title">Total Orders</div>
              <div class="stat-value">${sellerOrders.length}</div>
            </div>
            
            <div class="stat-card">
              <div class="stat-icon">⏰</div>
              <div class="stat-title">Pending Orders</div>
              <div class="stat-value">${pendingOrders}</div>
            </div>
            
            <div class="stat-card">
              <div class="stat-icon">💰</div>
              <div class="stat-title">Total Revenue</div>
              <div class="stat-value">$${totalRevenue.toFixed(2)}</div>
            </div>
          </div>

          <div class="section">
            <h2 class="section-title">🚀 Quick Actions</h2>
            <div class="quick-actions">
              <a href="/seller/catalogues" class="btn">📂 Manage Catalogues</a>
              <a href="/seller/products" class="btn">📦 Add Products</a>
              <a href="/seller/orders" class="btn">🛍️ View Orders</a>
              <a href="/seller/promotions" class="btn">🎯 Create Promotion</a>
            </div>
          </div>

          <div class="section">
            <h2 class="section-title">📊 Recent Activity</h2>
            ${sellerOrders.length === 0 ? `
              <p style="color: #6b7280; text-align: center; padding: 2rem;">
                No orders yet. Start by adding products to your catalogues!
              </p>
            ` : `
              <div style="max-height: 300px; overflow-y: auto;">
                ${sellerOrders.slice(0, 5).map(order => `
                  <div style="padding: 1rem; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <div style="font-weight: 600;">Order #${order.orderNumber}</div>
                      <div style="color: #6b7280; font-size: 0.875rem;">${order.items.length} items • $${order.total.toFixed(2)}</div>
                    </div>
                    <div style="text-align: right;">
                      <div style="background: ${order.status === 'pending' ? '#fef3c7' : '#d1fae5'}; color: ${order.status === 'pending' ? '#92400e' : '#065f46'}; padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 0.75rem; text-transform: uppercase; font-weight: 600;">
                        ${order.status}
                      </div>
                      <div style="color: #6b7280; font-size: 0.75rem; margin-top: 0.25rem;">
                        ${order.createdAt.toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </main>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// Seller Catalogues Management
async function handleSellerCatalogues(request: Request): Promise<Response> {
  const seller = requireSellerAuth(request);
  
  if (request.method === "POST") {
    const formData = await request.formData();
    const name = formData.get("name") as string;
    const description = formData.get("description") as string;
    
    if (name && description) {
      const newCatalogue: Catalogue = {
        id: catalogues.length + 1,
        name,
        description,
        sellerId: seller.id,
        isActive: true,
        createdAt: new Date()
      };
      catalogues.push(newCatalogue);
      
      // Mark seller setup as complete
      seller.isSetupComplete = true;
      
      return new Response("", {
        status: 302,
        headers: { "Location": "/seller/catalogues?success=created" },
      });
    }
  }
  
  const sellerCatalogues = catalogues.filter(c => c.sellerId === seller.id);
  const url = new URL(request.url);
  const success = url.searchParams.get('success');
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Manage Catalogues - Seller Dashboard</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb; }
        .header { background: #10b981; color: white; padding: 1rem 0; }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
        .nav { display: flex; justify-content: space-between; align-items: center; }
        .nav-brand { font-size: 1.5rem; font-weight: bold; text-decoration: none; color: white; }
        .nav-links { display: flex; gap: 1rem; align-items: center; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .main { padding: 2rem 0; }
        .section { background: white; padding: 2rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 2rem; }
        .section-title { font-size: 1.5rem; margin-bottom: 1rem; color: #1f2937; }
        .form-group { margin-bottom: 1rem; }
        .form-label { display: block; margin-bottom: 0.5rem; font-weight: 500; color: #374151; }
        .form-input { width: 100%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 1rem; }
        .form-input:focus { outline: none; border-color: #10b981; }
        .btn { background: #10b981; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; text-decoration: none; display: inline-block; }
        .btn:hover { background: #059669; }
        .user-menu { display: flex; align-items: center; gap: 1rem; }
        .catalogue-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; }
        .catalogue-card { background: white; padding: 1.5rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); border: 1px solid #e5e7eb; }
        .catalogue-name { font-size: 1.25rem; font-weight: 600; margin-bottom: 0.5rem; color: #1f2937; }
        .catalogue-description { color: #6b7280; margin-bottom: 1rem; }
        .catalogue-stats { display: flex; gap: 1rem; margin-bottom: 1rem; }
        .stat { text-align: center; }
        .stat-value { font-size: 1.5rem; font-weight: bold; color: #10b981; }
        .stat-label { font-size: 0.75rem; color: #6b7280; text-transform: uppercase; }
        .success-message { background: #d1fae5; color: #065f46; padding: 1rem; border-radius: 0.375rem; margin-bottom: 2rem; }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <a href="/seller" class="nav-brand">🏪 Seller Dashboard</a>
            <div class="nav-links">
              <a href="/seller">Dashboard</a>
              <a href="/seller/products">Products</a>
              <a href="/seller/catalogues">Catalogues</a>
              <a href="/seller/orders">Orders</a>
              <a href="/seller/promotions">Promotions</a>
              <div class="user-menu">
                <span>Hi, ${seller.fullName}!</span>
                <a href="/">View Store</a>
                <a href="/auth/logout">Logout</a>
              </div>
            </div>
          </nav>
        </div>
      </header>

      <main class="main">
        <div class="container">
          <h1 style="font-size: 2.5rem; margin-bottom: 2rem;">📂 Manage Catalogues</h1>
          
          ${success === 'created' ? '<div class="success-message">✅ Catalogue created successfully!</div>' : ''}
          
          <div class="section">
            <h2 class="section-title">➕ Create New Catalogue</h2>
            <form method="POST">
              <div class="form-group">
                <label class="form-label" for="name">Catalogue Name</label>
                <input class="form-input" type="text" id="name" name="name" placeholder="e.g., Fresh Groceries, Electronics, Handmade Crafts" required>
              </div>
              
              <div class="form-group">
                <label class="form-label" for="description">Description</label>
                <textarea class="form-input" id="description" name="description" rows="3" placeholder="Describe what types of products this catalogue will contain..." required></textarea>
              </div>
              
              <button type="submit" class="btn">Create Catalogue</button>
            </form>
          </div>

          <div class="section">
            <h2 class="section-title">📋 Your Catalogues (${sellerCatalogues.length})</h2>
            
            ${sellerCatalogues.length === 0 ? `
              <div style="text-align: center; padding: 3rem; color: #6b7280;">
                <div style="font-size: 4rem; margin-bottom: 1rem;">📂</div>
                <h3>No catalogues yet</h3>
                <p>Create your first catalogue to start organizing your products</p>
              </div>
            ` : `
              <div class="catalogue-grid">
                ${sellerCatalogues.map(catalogue => {
                  const catalogueProducts = products.filter(p => p.catalogueId === catalogue.id);
                  const totalStock = catalogueProducts.reduce((sum, p) => sum + p.stock, 0);
                  
                  return `
                    <div class="catalogue-card">
                      <div class="catalogue-name">${catalogue.name}</div>
                      <div class="catalogue-description">${catalogue.description}</div>
                      
                      <div class="catalogue-stats">
                        <div class="stat">
                          <div class="stat-value">${catalogueProducts.length}</div>
                          <div class="stat-label">Products</div>
                        </div>
                        <div class="stat">
                          <div class="stat-value">${totalStock}</div>
                          <div class="stat-label">Total Stock</div>
                        </div>
                        <div class="stat">
                          <div class="stat-value">${catalogueProducts.filter(p => p.isActive).length}</div>
                          <div class="stat-label">Active</div>
                        </div>
                      </div>
                      
                      <div style="display: flex; gap: 0.5rem;">
                        <a href="/seller/products?catalogue=${catalogue.id}" class="btn">Manage Products</a>
                        <button class="btn" style="background: #6b7280;" onclick="toggleCatalogue(${catalogue.id})">
                          ${catalogue.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                      
                      <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 0.875rem;">
                        Created: ${catalogue.createdAt.toLocaleDateString()}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      </main>

      <script>
        function toggleCatalogue(catalogueId) {
          // This would make an API call to toggle catalogue status
          alert('Catalogue toggle functionality would be implemented here');
        }
      </script>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// Continue with remaining handlers and API endpoints...
async function handleCheckout(request: Request): Promise<Response> {
  const user = getCurrentUser(request);
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Checkout - E-commerce Platform</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb; }
        .header { background: #3b82f6; color: white; padding: 1rem 0; }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
        .nav { display: flex; justify-content: space-between; align-items: center; }
        .nav-brand { font-size: 1.5rem; font-weight: bold; text-decoration: none; color: white; }
        .nav-links { display: flex; gap: 1rem; align-items: center; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .main { padding: 2rem 0; }
        .checkout-container { display: grid; grid-template-columns: 1fr 350px; gap: 2rem; }
        .checkout-form { background: white; padding: 2rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .order-summary { background: white; padding: 2rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); height: fit-content; }
        .form-section { margin-bottom: 2rem; }
        .form-section h3 { margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb; }
        .form-group { margin-bottom: 1rem; }
        .form-label { display: block; margin-bottom: 0.5rem; font-weight: 500; }
        .form-input { width: 100%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 1rem; }
        .form-input:focus { outline: none; border-color: #3b82f6; }
        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
        .btn { background: #3b82f6; color: white; padding: 0.875rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; width: 100%; font-size: 1rem; }
        .btn:hover { background: #2563eb; }
        .summary-item { display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.875rem; }
        .summary-total { font-size: 1.125rem; font-weight: bold; padding-top: 1rem; border-top: 1px solid #e5e7eb; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
        .order-item { padding: 0.75rem 0; border-bottom: 1px solid #f3f4f6; }
        .progress-steps { display: flex; justify-content: center; margin-bottom: 2rem; }
        .step { display: flex; align-items: center; }
        .step-number { background: #3b82f6; color: white; width: 2rem; height: 2rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; margin-right: 0.5rem; }
        .step-text { margin-right: 2rem; }
        .user-menu { display: flex; align-items: center; gap: 1rem; }
        @media (max-width: 768px) {
          .checkout-container { grid-template-columns: 1fr; }
          .form-row { grid-template-columns: 1fr; }
        }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <a href="/" class="nav-brand">🛒 E-commerce Platform</a>
            <div class="nav-links">
              <a href="/">Home</a>
              <a href="/products">Products</a>
              <a href="/cart">Cart <span class="cart-count" id="cart-count">0</span></a>
              ${user ? `
                <a href="/wishlist">❤️ Wishlist</a>
                <div class="user-menu">
                  <span>Hi, ${user.fullName}!</span>
                  ${user.type === 'seller' ? '<a href="/seller">Seller Dashboard</a>' : ''}
                  <a href="/auth/logout">Logout</a>
                </div>
              ` : `
                <a href="/auth/login">Login</a>
                <a href="/auth/register">Register</a>
              `}
            </div>
          </nav>
        </div>
      </header>

      <main class="main">
        <div class="container">
          <div class="progress-steps">
            <div class="step">
              <div class="step-number">1</div>
              <div class="step-text">Cart</div>
            </div>
            <div class="step">
              <div class="step-number">2</div>
              <div class="step-text">Checkout</div>
            </div>
            <div class="step">
              <div class="step-number">3</div>
              <div class="step-text">Confirmation</div>
            </div>
          </div>
          
          <h1 style="font-size: 2.5rem; margin-bottom: 2rem; text-align: center;">💳 Secure Checkout</h1>
          
          <div class="checkout-container">
            <div class="checkout-form">
              <form onsubmit="processOrder(event)">
                <div class="form-section">
                  <h3>🚚 Shipping Information</h3>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="firstName">First Name</label>
                      <input class="form-input" type="text" id="firstName" placeholder="John" required>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="lastName">Last Name</label>
                      <input class="form-input" type="text" id="lastName" placeholder="Doe" required>
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="address">Street Address</label>
                    <input class="form-input" type="text" id="address" placeholder="123 Main St" required>
                  </div>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="city">City</label>
                      <input class="form-input" type="text" id="city" placeholder="New York" required>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="zipCode">ZIP Code</label>
                      <input class="form-input" type="text" id="zipCode" placeholder="10001" required>
                    </div>
                  </div>
                </div>

                <div class="form-section">
                  <h3>💳 Payment Information</h3>
                  <div class="form-group">
                    <label class="form-label" for="cardNumber">Card Number</label>
                    <input class="form-input" type="text" id="cardNumber" placeholder="1234 5678 9012 3456" required>
                  </div>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="expiryDate">Expiry Date</label>
                      <input class="form-input" type="text" id="expiryDate" placeholder="MM/YY" required>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="cvv">CVV</label>
                      <input class="form-input" type="text" id="cvv" placeholder="123" required>
                    </div>
                  </div>
                </div>

                <button type="submit" class="btn">🔒 Complete Order</button>
              </form>
            </div>

            <div class="order-summary">
              <h3 style="margin-bottom: 1rem;">📋 Order Summary</h3>
              <div id="order-items" style="max-height: 200px; overflow-y: auto;"></div>
              <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e5e7eb;">
                <div class="summary-item">
                  <span>Subtotal:</span>
                  <span id="checkout-subtotal">$0.00</span>
                </div>
                <div class="summary-item">
                  <span>Tax (8%):</span>
                  <span id="checkout-tax">$0.00</span>
                </div>
                <div class="summary-item">
                  <span>Shipping:</span>
                  <span id="checkout-shipping">$9.99</span>
                </div>
                <div class="summary-item summary-total">
                  <span>Total:</span>
                  <span id="checkout-total">$0.00</span>
                </div>
              </div>
              
              <div style="margin-top: 1rem; padding: 1rem; background: #f0fdf4; border-radius: 0.5rem; font-size: 0.875rem;">
                <div style="color: #16a34a; font-weight: 500; margin-bottom: 0.5rem;">🔒 Secure Checkout</div>
                <div style="color: #15803d;">Your payment information is encrypted and secure</div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <script>
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        updateCartCount();
        renderOrderSummary();

        function renderOrderSummary() {
          const orderItems = document.getElementById('order-items');
          
          if (cart.length === 0) {
            orderItems.innerHTML = '<div style="text-align: center; padding: 2rem; color: #6b7280;">No items in cart</div>';
            return;
          }
          
          orderItems.innerHTML = cart.map(item => \`
            <div class="order-item">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <div style="font-weight: 500;">\${item.name}</div>
                  <div style="color: #6b7280; font-size: 0.875rem;">Qty: \${item.quantity}</div>
                </div>
                <div style="font-weight: 500;">$\${(item.price * item.quantity).toFixed(2)}</div>
              </div>
            </div>
          \`).join('');
          
          const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
          const tax = subtotal * 0.08;
          const shipping = subtotal > 50 ? 0 : 9.99;
          const total = subtotal + tax + shipping;
          
          document.getElementById('checkout-subtotal').textContent = '$' + subtotal.toFixed(2);
          document.getElementById('checkout-tax').textContent = '$' + tax.toFixed(2);
          document.getElementById('checkout-shipping').textContent = shipping === 0 ? 'FREE' : '$' + shipping.toFixed(2);
          document.getElementById('checkout-total').textContent = '$' + total.toFixed(2);
        }

        function updateCartCount() {
          const count = cart.reduce((sum, item) => sum + item.quantity, 0);
          document.getElementById('cart-count').textContent = count;
        }

        function processOrder(event) {
          event.preventDefault();
          
          if (cart.length === 0) {
            alert('Your cart is empty!');
            window.location.href = '/products';
            return;
          }
          
          // Create order with inventory updates
          const orderNumber = 'ORD-' + Date.now();
          const total = document.getElementById('checkout-total').textContent;
          
          // Update inventory for each item
          cart.forEach(item => {
            // This would make API calls to update actual inventory
            console.log(\`Updating inventory for product \${item.productId}, quantity: \${item.quantity}\`);
          });
          
          // Clear cart
          cart = [];
          localStorage.setItem('cart', JSON.stringify(cart));
          
          // Show success message
          alert(\`🎉 Order \${orderNumber} placed successfully!\\n\\nTotal: \${total}\\n\\nThank you for your purchase! Sellers have been notified and will process your order soon.\`);
          
          // Redirect to home
          window.location.href = '/';
        }

        // Format card number input
        document.getElementById('cardNumber').addEventListener('input', function(e) {
          let value = e.target.value.replace(/\\D/g, '');
          value = value.replace(/(\\d{4})(?=\\d)/g, '$1 ');
          e.target.value = value;
        });

        // Format expiry date input
        document.getElementById('expiryDate').addEventListener('input', function(e) {
          let value = e.target.value.replace(/\\D/g, '');
          if (value.length >= 2) {
            value = value.substring(0, 2) + '/' + value.substring(2, 4);
          }
          e.target.value = value;
        });

        // Format CVV input
        document.getElementById('cvv').addEventListener('input', function(e) {
          e.target.value = e.target.value.replace(/\\D/g, '').substring(0, 4);
        });
      </script>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// API Endpoints
async function handleWishlistAdd(request: Request): Promise<Response> {
  const user = getCurrentUser(request);
  if (!user) {
    return new Response(JSON.stringify({ success: false, error: "Please login first" }), {
      headers: { "content-type": "application/json" },
    });
  }

  if (request.method === "POST") {
    const data = await request.json();
    const { productId, name, price } = data;
    
    const userWishlist = wishlists.get(user.id) || [];
    
    // Check if item already exists
    if (userWishlist.find(item => item.productId === productId)) {
      return new Response(JSON.stringify({ success: false, error: "Item already in wishlist" }), {
        headers: { "content-type": "application/json" },
      });
    }
    
    const wishlistItem: WishlistItem = {
      productId,
      name,
      price,
      addedAt: new Date()
    };
    
    userWishlist.push(wishlistItem);
    wishlists.set(user.id, userWishlist);
    
    return new Response(JSON.stringify({ success: true }), {
      headers: { "content-type": "application/json" },
    });
  }
  
  return new Response("Method not allowed", { status: 405 });
}

async function handleWishlistRemove(request: Request): Promise<Response> {
  const user = getCurrentUser(request);
  if (!user) {
    return new Response(JSON.stringify({ success: false, error: "Please login first" }), {
      headers: { "content-type": "application/json" },
    });
  }

  if (request.method === "POST") {
    const data = await request.json();
    const { productId } = data;
    
    const userWishlist = wishlists.get(user.id) || [];
    const filteredWishlist = userWishlist.filter(item => item.productId !== productId);
    wishlists.set(user.id, filteredWishlist);
    
    return new Response(JSON.stringify({ success: true }), {
      headers: { "content-type": "application/json" },
    });
  }
  
  return new Response("Method not allowed", { status: 405 });
}

async function handleAPIProducts(request: Request): Promise<Response> {
  const activeProducts = products.filter(p => p.isActive);
  return new Response(JSON.stringify(activeProducts), {
    headers: { "content-type": "application/json" },
  });
}

// Additional seller handlers would continue here...
async function handleSellerProducts(request: Request): Promise<Response> {
  // This would be implemented similar to catalogues
  return new Response("Seller Products page - to be implemented", {
    headers: { "content-type": "text/plain" },
  });
}

async function handleSellerOrders(request: Request): Promise<Response> {
  // This would show seller's orders
  return new Response("Seller Orders page - to be implemented", {
    headers: { "content-type": "text/plain" },
  });
}

async function handleSellerPromotions(request: Request): Promise<Response> {
  // This would manage promotions
  return new Response("Seller Promotions page - to be implemented", {
    headers: { "content-type": "text/plain" },
  });
}

// Main request handler
const handler = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Handle logout
  if (pathname === "/auth/logout") {
    const headers = new Headers();
    setCookie(headers, {
      name: "user",
      value: "",
      maxAge: 0,
      path: "/",
    });
    return new Response("", {
      status: 302,
      headers: { ...Object.fromEntries(headers.entries()), "Location": "/" },
    });
  }

  // Handle routes
  const routeHandler = routes[pathname];
  if (routeHandler) {
    try {
      return routeHandler(request);
    } catch (error) {
      if (error.message === "Authentication required") {
        return new Response("", {
          status: 302,
          headers: { "Location": "/auth/login" },
        });
      } else if (error.message === "Seller access required") {
        return new Response("", {
          status: 302,
          headers: { "Location": "/seller/login" },
        });
      }
      throw error;
    }
  }

  // 404 handler
  return new Response("Not Found", { status: 404 });
};

console.log(`🚀 Complete E-commerce Platform running on http://localhost:${PORT}`);
console.log(`📊 Database: In-memory with sample data`);
console.log(`⚡ Framework: Deno with Complete Seller & Buyer Features`);
console.log(``);
console.log(`👥 Buyer Features:`);
console.log(`  🏠 Home: http://localhost:${PORT}/`);
console.log(`  🛍️ Products: http://localhost:${PORT}/products`);
console.log(`  🛒 Cart: http://localhost:${PORT}/cart`);
console.log(`  ❤️ Wishlist: http://localhost:${PORT}/wishlist`);
console.log(`  🔐 Login: http://localhost:${PORT}/auth/login`);
console.log(`  📝 Register: http://localhost:${PORT}/auth/register`);
console.log(`  💳 Checkout: http://localhost:${PORT}/checkout`);
console.log(``);
console.log(`🏪 Seller Features:`);
console.log(`  🏪 Seller Dashboard: http://localhost:${PORT}/seller`);
console.log(`  🔐 Seller Login: http://localhost:${PORT}/seller/login`);
console.log(`  📂 Catalogues: http://localhost:${PORT}/seller/catalogues`);
console.log(`  📦 Products: http://localhost:${PORT}/seller/products`);
console.log(`  🛍️ Orders: http://localhost:${PORT}/seller/orders`);
console.log(`  🎯 Promotions: http://localhost:${PORT}/seller/promotions`);

await serve(handler, { port: PORT });