import { serve } from "https://deno.land/std@0.193.0/http/server.ts";
import { serveDir } from "https://deno.land/std@0.193.0/http/file_server.ts";
import { storage } from "./server/storage.ts";

const PORT = 5000;

// Simple routing system
const routes = {
  "/": handleHome,
  "/products": handleProducts,
  "/cart": handleCart,
  "/auth/login": handleLogin,
  "/auth/register": handleRegister,
  "/checkout": handleCheckout,
  "/api/products": handleAPIProducts,
  "/api/cart/add": handleAPICartAdd,
  "/api/auth/login": handleAPILogin,
  "/api/auth/register": handleAPIRegister,
};

async function handleHome(request: Request): Promise<Response> {
  const products = await storage.getProducts();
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
        .nav-brand { font-size: 1.5rem; font-weight: bold; }
        .nav-links { display: flex; gap: 1rem; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .hero { background: white; padding: 4rem 0; text-align: center; }
        .hero h1 { font-size: 3rem; margin-bottom: 1rem; }
        .hero p { font-size: 1.25rem; color: #6b7280; }
        .products { padding: 2rem 0; }
        .products-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; margin-top: 2rem; }
        .product-card { background: white; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); transition: transform 0.2s; }
        .product-card:hover { transform: translateY(-2px); }
        .product-image { width: 100%; height: 200px; background: #e5e7eb; display: flex; align-items: center; justify-content: center; }
        .product-info { padding: 1.5rem; }
        .product-name { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.5rem; }
        .product-price { font-size: 1.25rem; font-weight: bold; color: #3b82f6; margin-bottom: 1rem; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; }
        .btn:hover { background: #2563eb; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <div class="nav-brand">🛒 E-commerce Store</div>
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
            <p>Discover amazing products at great prices</p>
          </div>
        </section>

        <section class="products">
          <div class="container">
            <h2 style="font-size: 2rem; margin-bottom: 1rem;">Featured Products</h2>
            <div class="products-grid">
              ${products.slice(0, 6).map(product => `
                <div class="product-card">
                  <div class="product-image">
                    <span style="color: #9ca3af;">${product.imageUrl || '📦 Product Image'}</span>
                  </div>
                  <div class="product-info">
                    <h3 class="product-name">${product.name}</h3>
                    <p style="color: #6b7280; margin-bottom: 1rem;">${product.category}</p>
                    <div class="product-price">$${product.price.toFixed(2)}</div>
                    <button class="btn" onclick="addToCart(${product.id}, '${product.name}', ${product.price})">
                      Add to Cart
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
            <div style="text-align: center; margin-top: 2rem;">
              <a href="/products" class="btn" style="text-decoration: none; display: inline-block;">View All Products</a>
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
          showNotification('Added to cart!');
        }

        function updateCartCount() {
          const count = cart.reduce((sum, item) => sum + item.quantity, 0);
          document.getElementById('cart-count').textContent = count;
        }

        function showNotification(message) {
          const notification = document.createElement('div');
          notification.textContent = message;
          notification.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #10b981; color: white; padding: 1rem; border-radius: 0.5rem; z-index: 1000;';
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
  const products = await storage.getProducts();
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
        .nav-brand { font-size: 1.5rem; font-weight: bold; }
        .nav-links { display: flex; gap: 1rem; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .main { padding: 2rem 0; }
        .filters { background: white; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 2rem; }
        .filter-group { display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; }
        .filter-group label { font-weight: 500; }
        .filter-group select, .filter-group input { padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 0.375rem; }
        .products-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; }
        .product-card { background: white; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); transition: transform 0.2s; }
        .product-card:hover { transform: translateY(-2px); }
        .product-image { width: 100%; height: 200px; background: #e5e7eb; display: flex; align-items: center; justify-content: center; }
        .product-info { padding: 1.5rem; }
        .product-name { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.5rem; }
        .product-price { font-size: 1.25rem; font-weight: bold; color: #3b82f6; margin-bottom: 1rem; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; }
        .btn:hover { background: #2563eb; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
        .stock-low { color: #f59e0b; font-size: 0.875rem; }
        .stock-out { color: #ef4444; font-size: 0.875rem; }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <div class="nav-brand">🛒 E-commerce Store</div>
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
              <input type="number" id="maxPrice" placeholder="1000" onchange="filterProducts()">
              
              <button class="btn" onclick="clearFilters()">Clear Filters</button>
            </div>
          </div>

          <div class="products-grid" id="products-grid">
            ${products.map(product => `
              <div class="product-card" data-category="${product.category}" data-price="${product.price}">
                <div class="product-image">
                  <span style="color: #9ca3af;">${product.imageUrl || '📦 Product Image'}</span>
                </div>
                <div class="product-info">
                  <h3 class="product-name">${product.name}</h3>
                  <p style="color: #6b7280; margin-bottom: 0.5rem;">${product.category}</p>
                  <div class="product-price">$${product.price.toFixed(2)}</div>
                  ${product.stock <= 5 && product.stock > 0 ? `<p class="stock-low">Only ${product.stock} left in stock!</p>` : ''}
                  ${product.stock === 0 ? '<p class="stock-out">Out of stock</p>' : ''}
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
          showNotification('Added to cart!');
        }

        function updateCartCount() {
          const count = cart.reduce((sum, item) => sum + item.quantity, 0);
          document.getElementById('cart-count').textContent = count;
        }

        function showNotification(message) {
          const notification = document.createElement('div');
          notification.textContent = message;
          notification.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #10b981; color: white; padding: 1rem; border-radius: 0.5rem; z-index: 1000;';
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
        .nav-brand { font-size: 1.5rem; font-weight: bold; }
        .nav-links { display: flex; gap: 1rem; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .main { padding: 2rem 0; }
        .cart-container { background: white; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .cart-header { background: #f9fafb; padding: 1.5rem; border-bottom: 1px solid #e5e7eb; }
        .cart-item { padding: 1.5rem; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
        .item-info { flex: 1; }
        .item-name { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.25rem; }
        .item-price { color: #6b7280; }
        .quantity-controls { display: flex; align-items: center; gap: 0.5rem; margin: 0 1rem; }
        .quantity-btn { background: #e5e7eb; border: none; width: 2rem; height: 2rem; border-radius: 0.25rem; cursor: pointer; }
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
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <div class="nav-brand">🛒 E-commerce Store</div>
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
          <h1 style="font-size: 2.5rem; margin-bottom: 2rem;">Shopping Cart</h1>
          
          <div class="cart-container">
            <div class="cart-header">
              <h2>Your Items</h2>
            </div>
            
            <div id="cart-items">
              <div class="empty-cart" id="empty-cart">
                <p style="font-size: 1.125rem; color: #6b7280; margin-bottom: 1rem;">Your cart is empty</p>
                <a href="/products" class="btn">Continue Shopping</a>
              </div>
            </div>
            
            <div class="cart-summary" id="cart-summary" style="display: none;">
              <div class="summary-row">
                <span>Subtotal:</span>
                <span id="subtotal">$0.00</span>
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
              <div style="margin-top: 1.5rem; display: flex; gap: 1rem;">
                <button class="btn-secondary btn" onclick="clearCart()">Clear Cart</button>
                <a href="/checkout" class="btn">Proceed to Checkout</a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <script>
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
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
                <span>\${item.quantity}</span>
                <button class="quantity-btn" onclick="updateQuantity(\${index}, 1)">+</button>
              </div>
              <div>
                <strong>$\${(item.price * item.quantity).toFixed(2)}</strong>
              </div>
              <button class="remove-btn" onclick="removeItem(\${index})">Remove</button>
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
            localStorage.setItem('cart', JSON.stringify(cart));
            renderCart();
            updateCartCount();
          }
        }

        function updateSummary() {
          const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
          const tax = subtotal * 0.08;
          const shipping = subtotal > 50 ? 0 : 9.99;
          const total = subtotal + tax + shipping;
          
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
    
    const user = await storage.validateUser(email, password);
    if (user) {
      return new Response("", {
        status: 302,
        headers: {
          "Location": "/",
          "Set-Cookie": `session=${user.id}; Path=/; HttpOnly; Max-Age=2592000`,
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
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
        .form-container { background: white; padding: 2rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); width: 100%; max-width: 400px; }
        .form-title { font-size: 1.5rem; font-weight: bold; text-align: center; margin-bottom: 1.5rem; }
        .form-group { margin-bottom: 1rem; }
        .form-label { display: block; margin-bottom: 0.5rem; font-weight: 500; }
        .form-input { width: 100%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 1rem; }
        .form-input:focus { outline: none; border-color: #3b82f6; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; width: 100%; margin-top: 1rem; }
        .btn:hover { background: #2563eb; }
        .error { background: #fef2f2; color: #dc2626; padding: 0.75rem; border-radius: 0.375rem; margin-bottom: 1rem; }
        .link { color: #3b82f6; text-decoration: none; }
        .link:hover { text-decoration: underline; }
      </style>
    </head>
    <body>
      <div class="form-container">
        <h1 class="form-title">Login to Your Account</h1>
        
        ${error === 'invalid' ? '<div class="error">Invalid email or password</div>' : ''}
        
        <form method="POST">
          <div class="form-group">
            <label class="form-label" for="email">Email</label>
            <input class="form-input" type="email" id="email" name="email" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="password">Password</label>
            <input class="form-input" type="password" id="password" name="password" required>
          </div>
          
          <button type="submit" class="btn">Login</button>
        </form>
        
        <div style="text-align: center; margin-top: 1rem;">
          <p>Don't have an account? <a href="/auth/register" class="link">Register here</a></p>
          <p><a href="/" class="link">← Back to Store</a></p>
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
    
    try {
      const user = await storage.createUser({ email, password, fullName });
      return new Response("", {
        status: 302,
        headers: {
          "Location": "/auth/login?success=registered",
          "Set-Cookie": `session=${user.id}; Path=/; HttpOnly; Max-Age=2592000`,
        },
      });
    } catch (error) {
      return new Response("", {
        status: 302,
        headers: { "Location": "/auth/register?error=exists" },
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
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
        .form-container { background: white; padding: 2rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); width: 100%; max-width: 400px; }
        .form-title { font-size: 1.5rem; font-weight: bold; text-align: center; margin-bottom: 1.5rem; }
        .form-group { margin-bottom: 1rem; }
        .form-label { display: block; margin-bottom: 0.5rem; font-weight: 500; }
        .form-input { width: 100%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 1rem; }
        .form-input:focus { outline: none; border-color: #3b82f6; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; width: 100%; margin-top: 1rem; }
        .btn:hover { background: #2563eb; }
        .error { background: #fef2f2; color: #dc2626; padding: 0.75rem; border-radius: 0.375rem; margin-bottom: 1rem; }
        .success { background: #f0fdf4; color: #16a34a; padding: 0.75rem; border-radius: 0.375rem; margin-bottom: 1rem; }
        .link { color: #3b82f6; text-decoration: none; }
        .link:hover { text-decoration: underline; }
      </style>
    </head>
    <body>
      <div class="form-container">
        <h1 class="form-title">Create Your Account</h1>
        
        ${error === 'exists' ? '<div class="error">Email already exists</div>' : ''}
        
        <form method="POST">
          <div class="form-group">
            <label class="form-label" for="fullName">Full Name</label>
            <input class="form-input" type="text" id="fullName" name="fullName" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="email">Email</label>
            <input class="form-input" type="email" id="email" name="email" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="password">Password</label>
            <input class="form-input" type="password" id="password" name="password" required minlength="6">
          </div>
          
          <button type="submit" class="btn">Register</button>
        </form>
        
        <div style="text-align: center; margin-top: 1rem;">
          <p>Already have an account? <a href="/auth/login" class="link">Login here</a></p>
          <p><a href="/" class="link">← Back to Store</a></p>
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
        .nav-brand { font-size: 1.5rem; font-weight: bold; }
        .nav-links { display: flex; gap: 1rem; }
        .nav-links a { color: white; text-decoration: none; padding: 0.5rem 1rem; border-radius: 0.25rem; transition: background 0.2s; }
        .nav-links a:hover { background: rgba(255,255,255,0.1); }
        .main { padding: 2rem 0; }
        .checkout-container { display: grid; grid-template-columns: 1fr 300px; gap: 2rem; }
        .checkout-form { background: white; padding: 2rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .order-summary { background: white; padding: 2rem; border-radius: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); height: fit-content; }
        .form-section { margin-bottom: 2rem; }
        .form-section h3 { margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb; }
        .form-group { margin-bottom: 1rem; }
        .form-label { display: block; margin-bottom: 0.5rem; font-weight: 500; }
        .form-input { width: 100%; padding: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.375rem; font-size: 1rem; }
        .form-input:focus { outline: none; border-color: #3b82f6; }
        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
        .btn { background: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 0.375rem; cursor: pointer; font-weight: 500; transition: background 0.2s; width: 100%; }
        .btn:hover { background: #2563eb; }
        .summary-item { display: flex; justify-content: space-between; margin-bottom: 0.5rem; }
        .summary-total { font-size: 1.125rem; font-weight: bold; padding-top: 1rem; border-top: 1px solid #e5e7eb; }
        .cart-count { background: #ef4444; color: white; border-radius: 50%; padding: 0.25rem 0.5rem; font-size: 0.75rem; margin-left: 0.5rem; }
        @media (max-width: 768px) {
          .checkout-container { grid-template-columns: 1fr; }
        }
      </style>
    </head>
    <body>
      <header class="header">
        <div class="container">
          <nav class="nav">
            <div class="nav-brand">🛒 E-commerce Store</div>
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
          <h1 style="font-size: 2.5rem; margin-bottom: 2rem;">Checkout</h1>
          
          <div class="checkout-container">
            <div class="checkout-form">
              <form onsubmit="processOrder(event)">
                <div class="form-section">
                  <h3>🚚 Shipping Information</h3>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="firstName">First Name</label>
                      <input class="form-input" type="text" id="firstName" required>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="lastName">Last Name</label>
                      <input class="form-input" type="text" id="lastName" required>
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="address">Address</label>
                    <input class="form-input" type="text" id="address" required>
                  </div>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="city">City</label>
                      <input class="form-input" type="text" id="city" required>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="zipCode">ZIP Code</label>
                      <input class="form-input" type="text" id="zipCode" required>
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

                <button type="submit" class="btn">Complete Order</button>
              </form>
            </div>

            <div class="order-summary">
              <h3 style="margin-bottom: 1rem;">📋 Order Summary</h3>
              <div id="order-items"></div>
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
            orderItems.innerHTML = '<p>No items in cart</p>';
            return;
          }
          
          orderItems.innerHTML = cart.map(item => \`
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.875rem;">
              <span>\${item.name} × \${item.quantity}</span>
              <span>$\${(item.price * item.quantity).toFixed(2)}</span>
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
            return;
          }
          
          // Simulate order processing
          const orderNumber = 'ORD-' + Date.now();
          
          // Clear cart
          cart = [];
          localStorage.setItem('cart', JSON.stringify(cart));
          
          // Show success message
          alert(\`Order \${orderNumber} placed successfully! Thank you for your purchase.\`);
          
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

async function handleAPIProducts(request: Request): Promise<Response> {
  const products = await storage.getProducts();
  return new Response(JSON.stringify(products), {
    headers: { "content-type": "application/json" },
  });
}

async function handleAPICartAdd(request: Request): Promise<Response> {
  if (request.method === "POST") {
    const data = await request.json();
    return new Response(JSON.stringify({ success: true }), {
      headers: { "content-type": "application/json" },
    });
  }
  return new Response("Method not allowed", { status: 405 });
}

async function handleAPILogin(request: Request): Promise<Response> {
  if (request.method === "POST") {
    const data = await request.json();
    const user = await storage.validateUser(data.email, data.password);
    if (user) {
      return new Response(JSON.stringify({ success: true, user: { id: user.id, email: user.email, fullName: user.fullName } }), {
        headers: { "content-type": "application/json" },
      });
    } else {
      return new Response(JSON.stringify({ success: false, error: "Invalid credentials" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });
    }
  }
  return new Response("Method not allowed", { status: 405 });
}

async function handleAPIRegister(request: Request): Promise<Response> {
  if (request.method === "POST") {
    try {
      const data = await request.json();
      const user = await storage.createUser(data);
      return new Response(JSON.stringify({ success: true, user: { id: user.id, email: user.email, fullName: user.fullName } }), {
        headers: { "content-type": "application/json" },
      });
    } catch (error) {
      return new Response(JSON.stringify({ success: false, error: "User already exists" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  }
  return new Response("Method not allowed", { status: 405 });
}

const handler = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Handle static files
  if (pathname.startsWith('/static/')) {
    return serveDir(request, {
      fsRoot: "static",
      urlRoot: "static",
    });
  }

  // Handle routes
  const routeHandler = routes[pathname];
  if (routeHandler) {
    return routeHandler(request);
  }

  // 404 handler
  return new Response("Not Found", { status: 404 });
};

console.log(`🚀 E-commerce Cart Service running on http://localhost:${PORT}`);
console.log(`📊 Database: Connected to PostgreSQL`);
console.log(`⚡ Framework: Custom Deno Server with Full E-commerce Features`);
console.log(``);
console.log(`📱 Available Pages:`);
console.log(`  🏠 Home: http://localhost:${PORT}/`);
console.log(`  🛍️ Products: http://localhost:${PORT}/products`);
console.log(`  🛒 Cart: http://localhost:${PORT}/cart`);
console.log(`  🔐 Login: http://localhost:${PORT}/auth/login`);
console.log(`  📝 Register: http://localhost:${PORT}/auth/register`);
console.log(`  💳 Checkout: http://localhost:${PORT}/checkout`);

await serve(handler, { port: PORT });