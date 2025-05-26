import { useEffect, useState } from "preact/hooks";

interface User {
  id: number;
  email: string;
  fullName: string;
}

export default function Header() {
  const [user, setUser] = useState<User | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    // Check if user is logged in (this would typically come from server-side context)
    // For now, we'll check session storage or make an API call
    checkUserSession();
    updateCartCount();
  }, []);

  const checkUserSession = async () => {
    // In a real app, this would be handled server-side or through context
    // For now, we'll simulate checking session
    try {
      const response = await fetch('/api/auth/status');
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      }
    } catch {
      // Not logged in or error
    }
  };

  const updateCartCount = () => {
    // Get cart count from localStorage for guest users
    // or make API call for logged-in users
    try {
      const guestCart = localStorage.getItem('guest-cart');
      if (guestCart) {
        const cart = JSON.parse(guestCart);
        const count = cart.items?.reduce((sum: number, item: any) => sum + item.quantity, 0) || 0;
        setCartCount(count);
      }
    } catch {
      setCartCount(0);
    }
  };

  return (
    <header class="bg-white shadow-sm border-b">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center h-16">
          {/* Logo */}
          <div class="flex-shrink-0">
            <a href="/" class="text-2xl font-bold text-blue-600">
              ShopCart
            </a>
          </div>

          {/* Navigation */}
          <nav class="hidden md:flex space-x-8">
            <a href="/" class="text-gray-900 hover:text-blue-600 px-3 py-2 text-sm font-medium">
              Home
            </a>
            <a href="/products" class="text-gray-900 hover:text-blue-600 px-3 py-2 text-sm font-medium">
              Products
            </a>
          </nav>

          {/* Right side */}
          <div class="flex items-center space-x-4">
            {/* Cart */}
            <a href="/cart" class="relative p-2 text-gray-600 hover:text-blue-600">
              <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.5 1.5M7 13l-1.5 1.5m0 0L7 16.5m0 0l4.5-4.5m0 0L16 7m0 0l4.5 4.5" />
              </svg>
              {cartCount > 0 && (
                <span class="absolute -top-1 -right-1 bg-blue-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </a>

            {/* User menu */}
            {user ? (
              <div class="relative">
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  class="flex items-center space-x-2 text-gray-700 hover:text-blue-600"
                >
                  <div class="h-8 w-8 bg-blue-600 text-white rounded-full flex items-center justify-center">
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                  <span class="hidden md:block text-sm font-medium">{user.fullName}</span>
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                
                {isMenuOpen && (
                  <div class="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50">
                    <a href="/profile" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                      Profile
                    </a>
                    <a href="/orders" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                      Orders
                    </a>
                    <a href="/auth/logout" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                      Sign out
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div class="flex items-center space-x-2">
                <a
                  href="/auth/login"
                  class="text-gray-700 hover:text-blue-600 px-3 py-2 text-sm font-medium"
                >
                  Sign in
                </a>
                <a
                  href="/auth/register"
                  class="bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-md text-sm font-medium"
                >
                  Sign up
                </a>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div class="md:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              class="text-gray-600 hover:text-gray-900"
            >
              <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div class="md:hidden">
            <div class="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              <a href="/" class="text-gray-900 hover:text-blue-600 block px-3 py-2 text-base font-medium">
                Home
              </a>
              <a href="/products" class="text-gray-900 hover:text-blue-600 block px-3 py-2 text-base font-medium">
                Products
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
