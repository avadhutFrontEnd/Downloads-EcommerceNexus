import { useState, useEffect } from "preact/hooks";
import { type Cart, type CartItem } from "@shared/schema.ts";
import CartItem from "@components/CartItem.tsx";
import CouponForm from "./CouponForm.tsx";
import LoadingSpinner from "@components/LoadingSpinner.tsx";

interface CartManagerProps {
  cart?: Cart;
  cartItems: CartItem[];
  user?: { id: number; email: string; fullName: string };
}

export default function CartManager({ cart, cartItems: initialItems, user }: CartManagerProps) {
  const [cartItems, setCartItems] = useState<CartItem[]>(initialItems);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatingItems, setUpdatingItems] = useState<Set<number>>(new Set());
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(cart?.couponCode ? {
    code: cart.couponCode,
    discountAmount: parseFloat(cart.discountAmount) || 0
  } : null);

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discountAmount = appliedCoupon?.discountAmount || 0;
  const tax = (subtotal - discountAmount) * 0.08; // 8% tax
  const shipping = subtotal > 50 ? 0 : 9.99; // Free shipping over $50
  const total = subtotal - discountAmount + tax + shipping;

  const handleUpdateQuantity = async (productId: number, quantity: number) => {
    if (quantity < 0) return;

    setUpdatingItems(prev => new Set(prev).add(productId));
    setError(null);

    try {
      const response = await fetch('/api/cart/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update item');
      }

      if (quantity === 0) {
        setCartItems(prev => prev.filter(item => item.productId !== productId));
      } else {
        setCartItems(prev => prev.map(item => 
          item.productId === productId 
            ? { ...item, quantity }
            : item
        ));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update item');
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(productId);
        return newSet;
      });
    }
  };

  const handleRemoveItem = async (productId: number) => {
    setUpdatingItems(prev => new Set(prev).add(productId));
    setError(null);

    try {
      const response = await fetch('/api/cart/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove item');
      }

      setCartItems(prev => prev.filter(item => item.productId !== productId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove item');
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(productId);
        return newSet;
      });
    }
  };

  const handleUpdateNotes = async (productId: number, notes: string) => {
    setUpdatingItems(prev => new Set(prev).add(productId));
    setError(null);

    try {
      const item = cartItems.find(i => i.productId === productId);
      if (!item) return;

      const response = await fetch('/api/cart/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          productId, 
          quantity: item.quantity,
          notes 
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update notes');
      }

      setCartItems(prev => prev.map(item => 
        item.productId === productId 
          ? { ...item, notes }
          : item
      ));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update notes');
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(productId);
        return newSet;
      });
    }
  };

  const handleClearCart = async () => {
    if (!confirm('Are you sure you want to clear your cart?')) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/cart/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to clear cart');
      }

      setCartItems([]);
      setAppliedCoupon(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear cart');
    } finally {
      setLoading(false);
    }
  };

  const handleCouponApplied = (coupon: { code: string; discountAmount: number }) => {
    setAppliedCoupon(coupon);
  };

  const handleCouponRemoved = () => {
    setAppliedCoupon(null);
  };

  if (loading) {
    return (
      <div class="flex justify-center py-12">
        <LoadingSpinner size="lg" text="Updating cart..." />
      </div>
    );
  }

  return (
    <div class="max-w-4xl mx-auto">
      {error && (
        <div class="mb-6 rounded-md bg-red-50 p-4">
          <div class="flex">
            <div class="flex-shrink-0">
              <svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
              </svg>
            </div>
            <div class="ml-3">
              <h3 class="text-sm font-medium text-red-800">{error}</h3>
            </div>
            <div class="ml-auto pl-3">
              <button
                onClick={() => setError(null)}
                class="text-red-400 hover:text-red-600"
              >
                <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      <div class="lg:grid lg:grid-cols-3 lg:gap-8">
        {/* Cart Items */}
        <div class="lg:col-span-2">
          <div class="bg-white shadow rounded-lg overflow-hidden">
            <div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 class="text-lg font-medium text-gray-900">
                Cart Items ({cartItems.length})
              </h3>
              {cartItems.length > 0 && (
                <button
                  onClick={handleClearCart}
                  class="text-sm text-red-600 hover:text-red-800"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {cartItems.length > 0 ? (
              <div class="divide-y divide-gray-200">
                {cartItems.map((item) => (
                  <div key={item.productId} class="px-6">
                    <CartItem
                      item={item}
                      onUpdateQuantity={handleUpdateQuantity}
                      onRemove={handleRemoveItem}
                      onUpdateNotes={handleUpdateNotes}
                      isUpdating={updatingItems.has(item.productId)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div class="px-6 py-12 text-center">
                <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.5 1.5M7 13l-1.5 1.5m0 0L7 16.5m0 0l4.5-4.5m0 0L16 7m0 0l4.5 4.5" />
                </svg>
                <h3 class="mt-2 text-sm font-medium text-gray-900">Your cart is empty</h3>
                <p class="mt-1 text-sm text-gray-500">Add some products to get started.</p>
              </div>
            )}
          </div>
        </div>

        {/* Cart Summary */}
        <div class="lg:col-span-1 mt-8 lg:mt-0">
          <div class="bg-white shadow rounded-lg overflow-hidden">
            <div class="px-6 py-4 border-b border-gray-200">
              <h3 class="text-lg font-medium text-gray-900">Order Summary</h3>
            </div>

            <div class="px-6 py-4 space-y-4">
              {/* Coupon Form */}
              <CouponForm
                onCouponApplied={handleCouponApplied}
                onCouponRemoved={handleCouponRemoved}
                appliedCoupon={appliedCoupon}
                cartTotal={subtotal}
              />

              {/* Summary Lines */}
              <div class="border-t pt-4 space-y-2">
                <div class="flex justify-between text-sm">
                  <span class="text-gray-600">Subtotal</span>
                  <span class="text-gray-900">${subtotal.toFixed(2)}</span>
                </div>

                {appliedCoupon && (
                  <div class="flex justify-between text-sm">
                    <span class="text-gray-600">
                      Discount ({appliedCoupon.code})
                    </span>
                    <span class="text-green-600">-${discountAmount.toFixed(2)}</span>
                  </div>
                )}

                <div class="flex justify-between text-sm">
                  <span class="text-gray-600">Shipping</span>
                  <span class="text-gray-900">
                    {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                  </span>
                </div>

                <div class="flex justify-between text-sm">
                  <span class="text-gray-600">Tax</span>
                  <span class="text-gray-900">${tax.toFixed(2)}</span>
                </div>

                <div class="border-t pt-2 flex justify-between font-medium">
                  <span class="text-gray-900">Total</span>
                  <span class="text-gray-900">${total.toFixed(2)}</span>
                </div>
              </div>

              {/* Checkout Button */}
              {cartItems.length > 0 && (
                <div class="pt-4">
                  <a
                    href="/checkout"
                    class="w-full bg-blue-600 text-white py-3 px-4 rounded-md font-medium hover:bg-blue-700 transition-colors flex items-center justify-center"
                  >
                    Proceed to Checkout
                    <svg class="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </a>
                </div>
              )}

              {/* Continue Shopping */}
              <div class="pt-2">
                <a
                  href="/products"
                  class="w-full bg-gray-100 text-gray-900 py-2 px-4 rounded-md font-medium hover:bg-gray-200 transition-colors flex items-center justify-center"
                >
                  Continue Shopping
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
