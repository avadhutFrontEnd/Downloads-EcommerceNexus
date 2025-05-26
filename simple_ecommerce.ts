import { serve } from "https://deno.land/std@0.193.0/http/server.ts";

const PORT = 5000;

// Sample product data (this would normally come from your database)
const sampleProducts = [
  { id: 1, name: "Wireless Headphones", price: 99.99, category: "Electronics", stock: 25, imageUrl: "🎧" },
  { id: 2, name: "Smartphone", price: 699.99, category: "Electronics", stock: 15, imageUrl: "📱" },
  { id: 3, name: "Laptop", price: 1299.99, category: "Electronics", stock: 8, imageUrl: "💻" },
  { id: 4, name: "Cotton T-Shirt", price: 24.99, category: "Clothing", stock: 50, imageUrl: "👕" },
  { id: 5, name: "Jeans", price: 79.99, category: "Clothing", stock: 30, imageUrl: "👖" },
  { id: 6, name: "Running Shoes", price: 129.99, category: "Clothing", stock: 20, imageUrl: "👟" },
  { id: 7, name: "Programming Book", price: 49.99, category: "Books", stock: 12, imageUrl: "📚" },
  { id: 8, name: "Coffee Maker", price: 89.99, category: "Home", stock: 18, imageUrl: "☕" },
];

// Simple routing system
const routes = {
  "/": handleHome,
  "/products": handleProducts,
  "/cart": handleCart,
  "/auth/login": handleLogin,
  "/auth/register": handleRegister,
  "/checkout": handleCheckout,
};

async function handleHome(request: Request): Promise<Response> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>E-commerce Store</title>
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
        .hero { background: white; padding: 4rem 0; text-align: center; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .hero h1 { font-size: 3rem; margin-bottom: 1rem; color: #1f2937; }
        .hero p { font-size: 1.25rem; color: #6b7280; }
        .products { padding: 3rem 0; }
        .products-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; margin-top: 2rem; }
        .product-card { background: white; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); transition: transform 0.2s; }
        .product-card:hover { transform: translateY(-2px); box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .product-image { width: 100%; height: 200px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; font-size: 4rem; }
        .product-info { padding: 1.5rem; }
        .product-name { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.5rem; color: #1f2937; }
        .product-category { color: #6b7280; margin-bottom: 1rem; font-size: 0.875rem; }
        .product-price { font-size: 1.25rem; font-weight: bold; color: #3b82f6; margin-bottom: 1rem; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; text-decoration: none; display: inline-block; }
        .btn:hover { background: #2563eb; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
        .features { padding: 3rem 0; background: white; margin-top: 2rem; }
        .features-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 2rem; margin-top: 2rem; }
        .feature { text-align: center; padding: 2rem; }
        .feature-icon { font-size: 3rem; margin-bottom: 1rem; }
        .feature h3 { margin-bottom: 1rem; color: #1f2937; }
        .feature p { color: #6b7280; }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <a href="/" class="nav-brand">🛒 E-commerce Store</a>
            <div class="nav-links">
              <a href="/">Home</a>
              <a href="/products">Products</a>
              <a href="/cart">Cart <span class="cart-count" id="cart-count">0</span></a>
              <a href="/auth/login">Login</a>
              <a href="/auth/register">Register</a>
            </div>
          </nav>
        </div>
      </header>

      <main>
        <section class="hero">
          <div class="container">
            <h1>Welcome to Our Store</h1>
            <p>Discover amazing products at great prices with fast, secure checkout</p>
          </div>
        </section>

        <section class="products">
          <div class="container">
            <h2 style="font-size: 2rem; margin-bottom: 1rem; text-align: center;">Featured Products</h2>
            <div class="products-grid">
              ${sampleProducts.slice(0, 6).map(product => `
                <div class="product-card">
                  <div class="product-image">
                    ${product.imageUrl}
                  </div>
                  <div class="product-info">
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-category">${product.category}</p>
                    <div class="product-price">$${product.price.toFixed(2)}</div>
                    <button class="btn" onclick="addToCart(${product.id}, '${product.name}', ${product.price})">
                      Add to Cart
                    </button>
                  </div>
                </div>
              `).join('')}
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
                <div class="feature-icon">🔒</div>
                <h3>Secure Checkout</h3>
                <p>Your payment information is always protected</p>
              </div>
              <div class="feature">
                <div class="feature-icon">↩️</div>
                <h3>Easy Returns</h3>
                <p>30-day hassle-free return policy</p>
              </div>
              <div class="feature">
                <div class="feature-icon">⚡</div>
                <h3>Fast Delivery</h3>
                <p>Same-day delivery available in select areas</p>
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

        function updateCartCount() {
          const count = cart.reduce((sum, item) => sum + item.quantity, 0);
          document.getElementById('cart-count').textContent = count;
        }

        function showNotification(message) {
          const notification = document.createElement('div');
          notification.textContent = message;
          notification.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #10b981; color: white; padding: 1rem 1.5rem; border-radius: 0.5rem; z-index: 1000; box-shadow: 0 4px 6px rgba(0,0,0,0.1);';
          document.body.appendChild(notification);
          setTimeout(() => notification.remove(), 2000);
        }
      </script>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

async function handleProducts(request: Request): Promise<Response> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Products - E-commerce Store</title>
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
        .product-card { background: white; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); transition: transform 0.2s; }
        .product-card:hover { transform: translateY(-2px); box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .product-image { width: 100%; height: 200px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; font-size: 4rem; }
        .product-info { padding: 1.5rem; }
        .product-name { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.5rem; color: #1f2937; }
        .product-category { color: #6b7280; margin-bottom: 0.5rem; font-size: 0.875rem; }
        .product-price { font-size: 1.25rem; font-weight: bold; color: #3b82f6; margin-bottom: 1rem; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; }
        .btn:hover { background: #2563eb; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
        .stock-low { color: #f59e0b; font-size: 0.875rem; margin-bottom: 1rem; }
        .stock-out { color: #ef4444; font-size: 0.875rem; margin-bottom: 1rem; }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <a href="/" class="nav-brand">🛒 E-commerce Store</a>
            <div class="nav-links">
              <a href="/">Home</a>
              <a href="/products">Products</a>
              <a href="/cart">Cart <span class="cart-count" id="cart-count">0</span></a>
              <a href="/auth/login">Login</a>
              <a href="/auth/register">Register</a>
            </div>
          </nav>
        </div>
      </header>

      <main class="main">
        <div class="container">
          <h1 style="font-size: 2.5rem; margin-bottom: 2rem;">Our Products</h1>
          
          <div class="filters">
            <div class="filter-group">
              <label for="category">Category:</label>
              <select id="category" onchange="filterProducts()">
                <option value="">All Categories</option>
                <option value="Electronics">Electronics</option>
                <option value="Clothing">Clothing</option>
                <option value="Books">Books</option>
                <option value="Home">Home</option>
              </select>
              
              <label for="minPrice">Min Price:</label>
              <input type="number" id="minPrice" placeholder="0" onchange="filterProducts()">
              
              <label for="maxPrice">Max Price:</label>
              <input type="number" id="maxPrice" placeholder="1500" onchange="filterProducts()">
              
              <button class="btn" onclick="clearFilters()">Clear Filters</button>
            </div>
          </div>

          <div class="products-grid" id="products-grid">
            ${sampleProducts.map(product => `
              <div class="product-card" data-category="${product.category}" data-price="${product.price}">
                <div class="product-image">
                  ${product.imageUrl}
                </div>
                <div class="product-info">
                  <h3 class="product-name">${product.name}</h3>
                  <p class="product-category">${product.category}</p>
                  <div class="product-price">$${product.price.toFixed(2)}</div>
                  ${product.stock <= 5 && product.stock > 0 ? `<p class="stock-low">⚠️ Only ${product.stock} left in stock!</p>` : ''}
                  ${product.stock === 0 ? '<p class="stock-out">❌ Out of stock</p>' : ''}
                  <button class="btn" onclick="addToCart(${product.id}, '${product.name}', ${product.price})" ${product.stock === 0 ? 'disabled style="background: #9ca3af; cursor: not-allowed;"' : ''}>
                    ${product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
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

        function updateCartCount() {
          const count = cart.reduce((sum, item) => sum + item.quantity, 0);
          document.getElementById('cart-count').textContent = count;
        }

        function showNotification(message) {
          const notification = document.createElement('div');
          notification.textContent = message;
          notification.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #10b981; color: white; padding: 1rem 1.5rem; border-radius: 0.5rem; z-index: 1000; box-shadow: 0 4px 6px rgba(0,0,0,0.1);';
          document.body.appendChild(notification);
          setTimeout(() => notification.remove(), 2000);
        }

        function filterProducts() {
          const category = document.getElementById('category').value;
          const minPrice = parseFloat(document.getElementById('minPrice').value) || 0;
          const maxPrice = parseFloat(document.getElementById('maxPrice').value) || Infinity;
          
          const products = document.querySelectorAll('.product-card');
          products.forEach(product => {
            const productCategory = product.dataset.category;
            const productPrice = parseFloat(product.dataset.price);
            
            const categoryMatch = !category || productCategory === category;
            const priceMatch = productPrice >= minPrice && productPrice <= maxPrice;
            
            product.style.display = categoryMatch && priceMatch ? 'block' : 'none';
          });
        }

        function clearFilters() {
          document.getElementById('category').value = '';
          document.getElementById('minPrice').value = '';
          document.getElementById('maxPrice').value = '';
          filterProducts();
        }
      </script>
    </body>
    </html>
  `;
  
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

async function handleCart(request: Request): Promise<Response> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Shopping Cart - E-commerce Store</title>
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
            <a href="/" class="nav-brand">🛒 E-commerce Store</a>
            <div class="nav-links">
              <a href="/">Home</a>
              <a href="/products">Products</a>
              <a href="/cart">Cart <span class="cart-count" id="cart-count">0</span></a>
              <a href="/auth/login">Login</a>
              <a href="/auth/register">Register</a>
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
          
          cartItems.innerHTML = cart.map((item, index) => \`
            <div class="cart-item">
              <div class="item-info">
                <div class="item-name">\${item.name}</div>
                <div class="item-price">$\${item.price.toFixed(2)} each</div>
              </div>
              <div class="quantity-controls">
                <button class="quantity-btn" onclick="updateQuantity(\${index}, -1)">-</button>
                <span style="margin: 0 0.5rem; font-weight: bold;">\${item.quantity}</span>
                <button class="quantity-btn" onclick="updateQuantity(\${index}, 1)">+</button>
              </div>
              <div style="text-align: right;">
                <div style="font-size: 1.125rem; font-weight: bold; margin-bottom: 0.5rem;">$\${(item.price * item.quantity).toFixed(2)}</div>
                <button class="remove-btn" onclick="removeItem(\${index})">Remove</button>
              </div>
            </div>
          \`).join('');
          
          updateSummary();
        }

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
          
          // Sample coupon codes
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

async function handleLogin(request: Request): Promise<Response> {
  if (request.method === "POST") {
    const formData = await request.formData();
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    
    // Simple validation (in a real app, this would check against your database)
    if (email && password) {
      return new Response("", {
        status: 302,
        headers: {
          "Location": "/",
          "Set-Cookie": `user=${email}; Path=/; HttpOnly; Max-Age=2592000`,
        },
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
      <title>Login - E-commerce Store</title>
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
        <h1 class="form-title">🔐 Welcome Back</h1>
        <p class="form-subtitle">Sign in to your account</p>
        
        <div class="demo-info">
          <strong>Demo Mode:</strong> Use any email and password to login
        </div>
        
        ${error === 'invalid' ? '<div class="error">❌ Please enter both email and password</div>' : ''}
        
        <form method="POST">
          <div class="form-group">
            <label class="form-label" for="email">📧 Email Address</label>
            <input class="form-input" type="email" id="email" name="email" placeholder="your@email.com" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="password">🔒 Password</label>
            <input class="form-input" type="password" id="password" name="password" placeholder="Enter your password" required>
          </div>
          
          <button type="submit" class="btn">Sign In</button>
        </form>
        
        <div style="text-align: center; margin-top: 1.5rem;">
          <p>Don't have an account? <a href="/auth/register" class="link">Create one here</a></p>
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
      return new Response("", {
        status: 302,
        headers: {
          "Location": "/auth/login?success=registered",
          "Set-Cookie": `user=${email}; Path=/; HttpOnly; Max-Age=2592000`,
        },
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
      <title>Register - E-commerce Store</title>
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
        <h1 class="form-title">🎉 Join Us</h1>
        <p class="form-subtitle">Create your account</p>
        
        <div class="demo-info">
          <strong>Demo Mode:</strong> Fill in any details to create an account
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

async function handleCheckout(request: Request): Promise<Response> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Checkout - E-commerce Store</title>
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
            <a href="/" class="nav-brand">🛒 E-commerce Store</a>
            <div class="nav-links">
              <a href="/">Home</a>
              <a href="/products">Products</a>
              <a href="/cart">Cart <span class="cart-count" id="cart-count">0</span></a>
              <a href="/auth/login">Login</a>
              <a href="/auth/register">Register</a>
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
          
          // Simulate order processing
          const orderNumber = 'ORD-' + Date.now();
          const total = document.getElementById('checkout-total').textContent;
          
          // Clear cart
          cart = [];
          localStorage.setItem('cart', JSON.stringify(cart));
          
          // Show success message
          alert(\`🎉 Order \${orderNumber} placed successfully!\\n\\nTotal: \${total}\\n\\nThank you for your purchase! You will receive a confirmation email shortly.\`);
          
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

const handler = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Handle routes
  const routeHandler = routes[pathname];
  if (routeHandler) {
    return routeHandler(request);
  }

  // 404 handler
  return new Response("Not Found", { status: 404 });
};

console.log(`🚀 E-commerce Cart Service running on http://localhost:${PORT}`);
console.log(`📊 Database: Ready for integration`);
console.log(`⚡ Framework: Deno with Full E-commerce Features`);
console.log(``);
console.log(`📱 Available Pages:`);
console.log(`  🏠 Home: http://localhost:${PORT}/`);
console.log(`  🛍️ Products: http://localhost:${PORT}/products`);
console.log(`  🛒 Cart: http://localhost:${PORT}/cart`);
console.log(`  🔐 Login: http://localhost:${PORT}/auth/login`);
console.log(`  📝 Register: http://localhost:${PORT}/auth/register`);
console.log(`  💳 Checkout: http://localhost:${PORT}/checkout`);

await serve(handler, { port: PORT });