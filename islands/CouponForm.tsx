import { useState } from "preact/hooks";
import LoadingSpinner from "@components/LoadingSpinner.tsx";

interface CouponFormProps {
  onCouponApplied: (coupon: { code: string; discountAmount: number }) => void;
  onCouponRemoved: () => void;
  appliedCoupon?: { code: string; discountAmount: number } | null;
  cartTotal: number;
}

export default function CouponForm({ 
  onCouponApplied, 
  onCouponRemoved, 
  appliedCoupon,
  cartTotal 
}: CouponFormProps) {
  const [couponCode, setCouponCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleApplyCoupon = async (e: Event) => {
    e.preventDefault();
    
    if (!couponCode.trim()) {
      setError('Please enter a coupon code');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ couponCode: couponCode.trim().toUpperCase() })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to apply coupon');
      }

      // Success - update the parent component
      onCouponApplied({
        code: data.coupon.code,
        discountAmount: data.discountAmount
      });

      setSuccess(`Coupon applied! You saved $${data.discountAmount.toFixed(2)}`);
      setCouponCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply coupon');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCoupon = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // In a real implementation, you might want to call an API to remove the coupon
      // For now, we'll just call the parent callback
      onCouponRemoved();
      setSuccess('Coupon removed');
    } catch (err) {
      setError('Failed to remove coupon');
    } finally {
      setLoading(false);
    }
  };

  // Clear messages after a few seconds
  setTimeout(() => {
    if (success) setSuccess(null);
    if (error) setError(null);
  }, 5000);

  return (
    <div class="border border-gray-200 rounded-lg p-4">
      <h4 class="text-sm font-medium text-gray-900 mb-3">Promo Code</h4>
      
      {/* Show applied coupon */}
      {appliedCoupon ? (
        <div class="space-y-3">
          <div class="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md">
            <div>
              <div class="flex items-center">
                <svg class="h-4 w-4 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
                </svg>
                <span class="text-sm font-medium text-green-800">{appliedCoupon.code}</span>
              </div>
              <p class="text-xs text-green-600 mt-1">
                Saving ${appliedCoupon.discountAmount.toFixed(2)}
              </p>
            </div>
            <button
              onClick={handleRemoveCoupon}
              disabled={loading}
              class="text-sm text-red-600 hover:text-red-800 disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        /* Coupon input form */
        <form onSubmit={handleApplyCoupon} class="space-y-3">
          <div class="flex space-x-2">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode((e.target as HTMLInputElement).value.toUpperCase())}
              placeholder="Enter promo code"
              class="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !couponCode.trim()}
              class="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {loading ? (
                <LoadingSpinner size="sm" color="white" />
              ) : (
                'Apply'
              )}
            </button>
          </div>
        </form>
      )}

      {/* Success Message */}
      {success && (
        <div class="mt-3 p-3 bg-green-50 border border-green-200 rounded-md">
          <div class="flex">
            <svg class="h-4 w-4 text-green-400 mt-0.5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            <p class="text-sm text-green-800">{success}</p>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div class="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
          <div class="flex">
            <svg class="h-4 w-4 text-red-400 mt-0.5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
            </svg>
            <p class="text-sm text-red-800">{error}</p>
          </div>
        </div>
      )}

      {/* Coupon Suggestions */}
      {!appliedCoupon && cartTotal > 0 && (
        <div class="mt-3 text-xs text-gray-500">
          <p class="mb-1">Available offers:</p>
          <ul class="space-y-1">
            {cartTotal >= 100 && (
              <li>• SAVE20: 20% off orders over $100</li>
            )}
            {cartTotal >= 50 && (
              <li>• FIRST10: $10 off for new customers</li>
            )}
            <li>• FREESHIP: Free shipping on any order</li>
          </ul>
        </div>
      )}
    </div>
  );
}
