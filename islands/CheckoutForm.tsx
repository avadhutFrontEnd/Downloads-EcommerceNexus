import { useState, useEffect } from "preact/hooks";
import { type Cart, type CartItem, type Address } from "@shared/schema.ts";
import LoadingSpinner from "@components/LoadingSpinner.tsx";

interface CheckoutFormProps {
  cart?: Cart;
  cartItems: CartItem[];
  user: { id: number; email: string; fullName: string };
  addresses: Address[];
}

export default function CheckoutForm({ cart, cartItems, user, addresses }: CheckoutFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'shipping' | 'payment' | 'review'>('shipping');
  
  // Shipping form state
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    addresses.find(addr => addr.isDefault)?.id || null
  );
  const [useNewAddress, setUseNewAddress] = useState(addresses.length === 0);
  const [shippingForm, setShippingForm] = useState({
    fullName: user.fullName,
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States'
  });

  // Payment form state
  const [paymentMethod, setPaymentMethod] = useState<'credit_card' | 'debit_card' | 'paypal' | 'apple_pay'>('credit_card');
  const [paymentForm, setPaymentForm] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: user.fullName
  });

  const [notes, setNotes] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discountAmount = cart ? parseFloat(cart.discountAmount) || 0 : 0;
  const tax = (subtotal - discountAmount) * 0.08; // 8% tax
  const shipping = subtotal > 50 ? 0 : 9.99; // Free shipping over $50
  const total = subtotal - discountAmount + tax + shipping;

  const handleShippingSubmit = (e: Event) => {
    e.preventDefault();
    
    if (!useNewAddress && !selectedAddressId) {
      setError('Please select a shipping address');
      return;
    }

    if (useNewAddress) {
      // Validate new address form
      if (!shippingForm.fullName || !shippingForm.addressLine1 || 
          !shippingForm.city || !shippingForm.state || !shippingForm.postalCode) {
        setError('Please fill in all required address fields');
        return;
      }
    }

    setError(null);
    setStep('payment');
  };

  const handlePaymentSubmit = (e: Event) => {
    e.preventDefault();

    // Validate payment form
    if (paymentMethod === 'credit_card' || paymentMethod === 'debit_card') {
      if (!paymentForm.cardNumber || !paymentForm.expiryDate || 
          !paymentForm.cvv || !paymentForm.cardholderName) {
        setError('Please fill in all payment fields');
        return;
      }

      // Basic card number validation
      const cardNumber = paymentForm.cardNumber.replace(/\s/g, '');
      if (cardNumber.length < 13 || cardNumber.length > 19) {
        setError('Please enter a valid card number');
        return;
      }

      // Expiry date validation
      const expiryRegex = /^(0[1-9]|1[0-2])\/\d{2}$/;
      if (!expiryRegex.test(paymentForm.expiryDate)) {
        setError('Please enter expiry date in MM/YY format');
        return;
      }

      // CVV validation
      if (paymentForm.cvv.length < 3 || paymentForm.cvv.length > 4) {
        setError('Please enter a valid CVV');
        return;
      }
    }

    setError(null);
    setStep('review');
  };

  const handlePlaceOrder = async () => {
    setLoading(true);
    setError(null);

    try {
      // Prepare shipping address
      let shippingAddress;
      if (useNewAddress) {
        shippingAddress = shippingForm;
      } else {
        const selectedAddress = addresses.find(addr => addr.id === selectedAddressId);
        if (selectedAddress) {
          shippingAddress = {
            fullName: selectedAddress.fullName,
            addressLine1: selectedAddress.addressLine1,
            addressLine2: selectedAddress.addressLine2 || '',
            city: selectedAddress.city,
            state: selectedAddress.state,
            postalCode: selectedAddress.postalCode,
            country: selectedAddress.country
          };
        }
      }

      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          shippingAddress,
          billingAddress: shippingAddress, // Using same as shipping for simplicity
          notes: notes || null
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process order');
      }

      // Redirect to order confirmation
      window.location.href = `/orders/${data.order.orderNumber}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const formatExpiryDate = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return v.substring(0, 2) + '/' + v.substring(2, 4);
    }
    return v;
  };

  if (loading) {
    return (
      <div class="flex justify-center py-12">
        <LoadingSpinner size="lg" text="Processing your order..." />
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
          </div>
        </div>
      )}

      {/* Progress Steps */}
      <div class="mb-8">
        <nav aria-label="Progress">
          <ol class="flex items-center">
            {[
              { key: 'shipping', label: 'Shipping' },
              { key: 'payment', label: 'Payment' },
              { key: 'review', label: 'Review' }
            ].map((stepItem, index) => (
              <li key={stepItem.key} class={`${index !== 2 ? 'pr-8 sm:pr-20' : ''} relative`}>
                <div class="flex items-center">
                  <div class={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full ${
                    step === stepItem.key
                      ? 'bg-blue-600 text-white'
                      : index < ['shipping', 'payment', 'review'].indexOf(step)
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-300 text-gray-600'
                  }`}>
                    {index < ['shipping', 'payment', 'review'].indexOf(step) ? (
                      <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                      </svg>
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>
                  <span class={`ml-4 text-sm font-medium ${
                    step === stepItem.key ? 'text-blue-600' : 'text-gray-500'
                  }`}>
                    {stepItem.label}
                  </span>
                </div>
                {index !== 2 && (
                  <div class={`absolute top-5 right-0 w-8 sm:w-20 h-0.5 ${
                    index < ['shipping', 'payment', 'review'].indexOf(step)
                      ? 'bg-green-600'
                      : 'bg-gray-300'
                  }`} />
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <div class="lg:grid lg:grid-cols-3 lg:gap-8">
        {/* Main Content */}
        <div class="lg:col-span-2">
          {/* Shipping Step */}
          {step === 'shipping' && (
            <div class="bg-white shadow rounded-lg overflow-hidden">
              <div class="px-6 py-4 border-b border-gray-200">
                <h3 class="text-lg font-medium text-gray-900">Shipping Address</h3>
              </div>
              
              <form onSubmit={handleShippingSubmit} class="p-6">
                {/* Existing Addresses */}
                {addresses.length > 0 && (
                  <div class="mb-6">
                    <label class="block text-sm font-medium text-gray-700 mb-3">
                      Choose an address
                    </label>
                    <div class="space-y-3">
                      {addresses.map((address) => (
                        <label key={address.id} class="relative flex items-start">
                          <div class="flex items-center h-5">
                            <input
                              type="radio"
                              name="address"
                              value={address.id}
                              checked={!useNewAddress && selectedAddressId === address.id}
                              onChange={() => {
                                setSelectedAddressId(address.id);
                                setUseNewAddress(false);
                              }}
                              class="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300"
                            />
                          </div>
                          <div class="ml-3 text-sm">
                            <span class="font-medium text-gray-900">{address.fullName}</span>
                            <p class="text-gray-600">
                              {address.addressLine1}
                              {address.addressLine2 && `, ${address.addressLine2}`}
                            </p>
                            <p class="text-gray-600">
                              {address.city}, {address.state} {address.postalCode}
                            </p>
                            <p class="text-gray-600">{address.country}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* New Address Option */}
                <div class="mb-6">
                  <label class="relative flex items-start">
                    <div class="flex items-center h-5">
                      <input
                        type="radio"
                        name="address"
                        checked={useNewAddress}
                        onChange={() => setUseNewAddress(true)}
                        class="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300"
                      />
                    </div>
                    <div class="ml-3 text-sm">
                      <span class="font-medium text-gray-900">Use a new address</span>
                    </div>
                  </label>
                </div>

                {/* New Address Form */}
                {useNewAddress && (
                  <div class="space-y-4">
                    <div>
                      <label class="block text-sm font-medium text-gray-700">Full Name</label>
                      <input
                        type="text"
                        value={shippingForm.fullName}
                        onChange={(e) => setShippingForm(prev => ({ 
                          ...prev, 
                          fullName: (e.target as HTMLInputElement).value 
                        }))}
                        class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label class="block text-sm font-medium text-gray-700">Address Line 1</label>
                      <input
                        type="text"
                        value={shippingForm.addressLine1}
                        onChange={(e) => setShippingForm(prev => ({ 
                          ...prev, 
                          addressLine1: (e.target as HTMLInputElement).value 
                        }))}
                        class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label class="block text-sm font-medium text-gray-700">Address Line 2 (Optional)</label>
                      <input
                        type="text"
                        value={shippingForm.addressLine2}
                        onChange={(e) => setShippingForm(prev => ({ 
                          ...prev, 
                          addressLine2: (e.target as HTMLInputElement).value 
                        }))}
                        class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div class="grid grid-cols-2 gap-4">
                      <div>
                        <label class="block text-sm font-medium text-gray-700">City</label>
                        <input
                          type="text"
                          value={shippingForm.city}
                          onChange={(e) => setShippingForm(prev => ({ 
                            ...prev, 
                            city: (e.target as HTMLInputElement).value 
                          }))}
                          class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                      </div>

                      <div>
                        <label class="block text-sm font-medium text-gray-700">State</label>
                        <input
                          type="text"
                          value={shippingForm.state}
                          onChange={(e) => setShippingForm(prev => ({ 
                            ...prev, 
                            state: (e.target as HTMLInputElement).value 
                          }))}
                          class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                      </div>
                    </div>

                    <div class="grid grid-cols-2 gap-4">
                      <div>
                        <label class="block text-sm font-medium text-gray-700">Postal Code</label>
                        <input
                          type="text"
                          value={shippingForm.postalCode}
                          onChange={(e) => setShippingForm(prev => ({ 
                            ...prev, 
                            postalCode: (e.target as HTMLInputElement).value 
                          }))}
                          class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                      </div>

                      <div>
                        <label class="block text-sm font-medium text-gray-700">Country</label>
                        <select
                          value={shippingForm.country}
                          onChange={(e) => setShippingForm(prev => ({ 
                            ...prev, 
                            country: (e.target as HTMLSelectElement).value 
                          }))}
                          class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        >
                          <option value="United States">United States</option>
                          <option value="Canada">Canada</option>
                          <option value="United Kingdom">United Kingdom</option>
                          <option value="Australia">Australia</option>
                        </select>
                      </div>
                    </div>

                    {saveAddress && (
                      <div class="flex items-center">
                        <input
                          type="checkbox"
                          checked={saveAddress}
                          onChange={(e) => setSaveAddress((e.target as HTMLInputElement).checked)}
                          class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label class="ml-2 block text-sm text-gray-900">
                          Save this address for future orders
                        </label>
                      </div>
                    )}
                  </div>
                )}

                <div class="pt-6">
                  <button
                    type="submit"
                    class="w-full bg-blue-600 text-white py-2 px-4 rounded-md font-medium hover:bg-blue-700 transition-colors"
                  >
                    Continue to Payment
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Payment Step */}
          {step === 'payment' && (
            <div class="bg-white shadow rounded-lg overflow-hidden">
              <div class="px-6 py-4 border-b border-gray-200">
                <h3 class="text-lg font-medium text-gray-900">Payment Information</h3>
              </div>
              
              <form onSubmit={handlePaymentSubmit} class="p-6">
                {/* Payment Method Selection */}
                <div class="mb-6">
                  <label class="block text-sm font-medium text-gray-700 mb-3">
                    Payment Method
                  </label>
                  <div class="grid grid-cols-2 gap-3">
                    {[
                      { value: 'credit_card', label: 'Credit Card', icon: '💳' },
                      { value: 'debit_card', label: 'Debit Card', icon: '💳' },
                      { value: 'paypal', label: 'PayPal', icon: '🅿️' },
                      { value: 'apple_pay', label: 'Apple Pay', icon: '🍎' }
                    ].map((method) => (
                      <label key={method.value} class="relative flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method.value}
                          checked={paymentMethod === method.value}
                          onChange={(e) => setPaymentMethod((e.target as HTMLInputElement).value as typeof paymentMethod)}
                          class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        />
                        <div class="ml-3 flex items-center">
                          <span class="text-lg mr-2">{method.icon}</span>
                          <span class="text-sm font-medium text-gray-900">{method.label}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Card Payment Form */}
                {(paymentMethod === 'credit_card' || paymentMethod === 'debit_card') && (
                  <div class="space-y-4">
                    <div>
                      <label class="block text-sm font-medium text-gray-700">Cardholder Name</label>
                      <input
                        type="text"
                        value={paymentForm.cardholderName}
                        onChange={(e) => setPaymentForm(prev => ({ 
                          ...prev, 
                          cardholderName: (e.target as HTMLInputElement).value 
                        }))}
                        class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label class="block text-sm font-medium text-gray-700">Card Number</label>
                      <input
                        type="text"
                        value={paymentForm.cardNumber}
                        onChange={(e) => setPaymentForm(prev => ({ 
                          ...prev, 
                          cardNumber: formatCardNumber((e.target as HTMLInputElement).value)
                        }))}
                        placeholder="1234 5678 9012 3456"
                        maxLength={19}
                        class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div class="grid grid-cols-2 gap-4">
                      <div>
                        <label class="block text-sm font-medium text-gray-700">Expiry Date</label>
                        <input
                          type="text"
                          value={paymentForm.expiryDate}
                          onChange={(e) => setPaymentForm(prev => ({ 
                            ...prev, 
                            expiryDate: formatExpiryDate((e.target as HTMLInputElement).value)
                          }))}
                          placeholder="MM/YY"
                          maxLength={5}
                          class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                      </div>

                      <div>
                        <label class="block text-sm font-medium text-gray-700">CVV</label>
                        <input
                          type="text"
                          value={paymentForm.cvv}
                          onChange={(e) => setPaymentForm(prev => ({ 
                            ...prev, 
                            cvv: (e.target as HTMLInputElement).value.replace(/\D/g, '')
                          }))}
                          placeholder="123"
                          maxLength={4}
                          class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Other Payment Methods */}
                {(paymentMethod === 'paypal' || paymentMethod === 'apple_pay') && (
                  <div class="text-center py-8">
                    <div class="text-gray-500">
                      You will be redirected to {paymentMethod === 'paypal' ? 'PayPal' : 'Apple Pay'} to complete your payment.
                    </div>
                  </div>
                )}

                <div class="pt-6 flex space-x-4">
                  <button
                    type="button"
                    onClick={() => setStep('shipping')}
                    class="flex-1 bg-gray-100 text-gray-900 py-2 px-4 rounded-md font-medium hover:bg-gray-200 transition-colors"
                  >
                    Back to Shipping
                  </button>
                  <button
                    type="submit"
                    class="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md font-medium hover:bg-blue-700 transition-colors"
                  >
                    Review Order
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Review Step */}
          {step === 'review' && (
            <div class="space-y-6">
              {/* Order Review */}
              <div class="bg-white shadow rounded-lg overflow-hidden">
                <div class="px-6 py-4 border-b border-gray-200">
                  <h3 class="text-lg font-medium text-gray-900">Review Your Order</h3>
                </div>
                
                <div class="p-6">
                  {/* Order Items */}
                  <div class="divide-y divide-gray-200">
                    {cartItems.map((item) => (
                      <div key={item.productId} class="py-4 flex items-center space-x-4">
                        {item.imageUrl && (
                          <img
                            class="h-16 w-16 rounded-lg object-cover"
                            src={item.imageUrl}
                            alt={item.name}
                          />
                        )}
                        <div class="flex-1">
                          <h4 class="text-sm font-medium text-gray-900">{item.name}</h4>
                          <p class="text-sm text-gray-500">Quantity: {item.quantity}</p>
                          {item.notes && (
                            <p class="text-sm text-gray-500">Note: {item.notes}</p>
                          )}
                        </div>
                        <div class="text-sm font-medium text-gray-900">
                          ${(item.price * item.quantity).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Order Notes */}
                  <div class="mt-6">
                    <label class="block text-sm font-medium text-gray-700 mb-2">
                      Order Notes (Optional)
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes((e.target as HTMLTextAreaElement).value)}
                      placeholder="Any special instructions for your order..."
                      rows={3}
                      class="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div class="pt-6 flex space-x-4">
                    <button
                      type="button"
                      onClick={() => setStep('payment')}
                      class="flex-1 bg-gray-100 text-gray-900 py-2 px-4 rounded-md font-medium hover:bg-gray-200 transition-colors"
                    >
                      Back to Payment
                    </button>
                    <button
                      onClick={handlePlaceOrder}
                      disabled={loading}
                      class="flex-1 bg-green-600 text-white py-3 px-4 rounded-md font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? 'Processing...' : 'Place Order'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <div class="lg:col-span-1 mt-8 lg:mt-0">
          <div class="bg-white shadow rounded-lg overflow-hidden sticky top-4">
            <div class="px-6 py-4 border-b border-gray-200">
              <h3 class="text-lg font-medium text-gray-900">Order Summary</h3>
            </div>

            <div class="p-6 space-y-4">
              <div class="flex justify-between text-sm">
                <span class="text-gray-600">Subtotal ({cartItems.length} items)</span>
                <span class="text-gray-900">${subtotal.toFixed(2)}</span>
              </div>

              {discountAmount > 0 && (
                <div class="flex justify-between text-sm">
                  <span class="text-gray-600">
                    Discount {cart?.couponCode && `(${cart.couponCode})`}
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

              <div class="border-t pt-4 flex justify-between font-medium text-lg">
                <span class="text-gray-900">Total</span>
                <span class="text-gray-900">${total.toFixed(2)}</span>
              </div>

              {subtotal < 50 && (
                <div class="bg-blue-50 p-3 rounded-md">
                  <p class="text-sm text-blue-800">
                    Add ${(50 - subtotal).toFixed(2)} more to qualify for free shipping!
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
