import { type CartItem } from "@shared/schema.ts";

/**
 * Calculate cart subtotal
 */
export function calculateSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

/**
 * Calculate tax amount
 */
export function calculateTax(subtotal: number, discountAmount: number = 0, taxRate: number = 0.08): number {
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  return taxableAmount * taxRate;
}

/**
 * Calculate shipping cost
 */
export function calculateShipping(subtotal: number, freeShippingThreshold: number = 50, shippingCost: number = 9.99): number {
  return subtotal >= freeShippingThreshold ? 0 : shippingCost;
}

/**
 * Calculate total cart amount
 */
export function calculateTotal(
  items: CartItem[], 
  discountAmount: number = 0,
  options: {
    taxRate?: number;
    freeShippingThreshold?: number;
    shippingCost?: number;
  } = {}
): {
  subtotal: number;
  discountAmount: number;
  tax: number;
  shipping: number;
  total: number;
} {
  const {
    taxRate = 0.08,
    freeShippingThreshold = 50,
    shippingCost = 9.99
  } = options;

  const subtotal = calculateSubtotal(items);
  const tax = calculateTax(subtotal, discountAmount, taxRate);
  const shipping = calculateShipping(subtotal, freeShippingThreshold, shippingCost);
  const total = subtotal - discountAmount + tax + shipping;

  return {
    subtotal,
    discountAmount,
    tax,
    shipping,
    total
  };
}

/**
 * Validate cart item
 */
export function validateCartItem(item: Partial<CartItem>): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!item.productId || item.productId <= 0) {
    errors.push("Invalid product ID");
  }

  if (!item.name || item.name.trim().length === 0) {
    errors.push("Product name is required");
  }

  if (!item.price || item.price <= 0) {
    errors.push("Invalid product price");
  }

  if (!item.quantity || item.quantity <= 0) {
    errors.push("Quantity must be greater than 0");
  }

  if (item.quantity && item.quantity > 100) {
    errors.push("Quantity cannot exceed 100");
  }

  if (!item.category || item.category.trim().length === 0) {
    errors.push("Product category is required");
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Merge cart items (combine quantities for same product)
 */
export function mergeCartItems(items: CartItem[]): CartItem[] {
  const merged = new Map<number, CartItem>();

  for (const item of items) {
    const existingItem = merged.get(item.productId);
    
    if (existingItem) {
      existingItem.quantity += item.quantity;
      // Keep the most recent notes if any
      if (item.notes) {
        existingItem.notes = item.notes;
      }
    } else {
      merged.set(item.productId, { ...item });
    }
  }

  return Array.from(merged.values());
}

/**
 * Get cart item count (total number of items)
 */
export function getCartItemCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

/**
 * Find cart item by product ID
 */
export function findCartItem(items: CartItem[], productId: number): CartItem | undefined {
  return items.find(item => item.productId === productId);
}

/**
 * Update cart item quantity
 */
export function updateCartItemQuantity(items: CartItem[], productId: number, quantity: number): CartItem[] {
  if (quantity <= 0) {
    return removeCartItem(items, productId);
  }

  return items.map(item => 
    item.productId === productId 
      ? { ...item, quantity }
      : item
  );
}

/**
 * Remove cart item
 */
export function removeCartItem(items: CartItem[], productId: number): CartItem[] {
  return items.filter(item => item.productId !== productId);
}

/**
 * Update cart item notes
 */
export function updateCartItemNotes(items: CartItem[], productId: number, notes: string): CartItem[] {
  return items.map(item => 
    item.productId === productId 
      ? { ...item, notes: notes.trim() || undefined }
      : item
  );
}

/**
 * Check if cart is empty
 */
export function isCartEmpty(items: CartItem[]): boolean {
  return items.length === 0;
}

/**
 * Get cart expiration date
 */
export function getCartExpirationDate(isAuthenticated: boolean): Date {
  const expirationDate = new Date();
  const daysToAdd = isAuthenticated ? 30 : 7; // 30 days for authenticated users, 7 for guests
  expirationDate.setDate(expirationDate.getDate() + daysToAdd);
  return expirationDate;
}

/**
 * Format cart summary for display
 */
export function formatCartSummary(items: CartItem[], discountAmount: number = 0): string {
  const subtotal = calculateSubtotal(items);
  const { tax, shipping, total } = calculateTotal(items, discountAmount);
  
  let summary = `Subtotal: $${subtotal.toFixed(2)}\n`;
  
  if (discountAmount > 0) {
    summary += `Discount: -$${discountAmount.toFixed(2)}\n`;
  }
  
  summary += `Tax: $${tax.toFixed(2)}\n`;
  summary += `Shipping: ${shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}\n`;
  summary += `Total: $${total.toFixed(2)}`;
  
  return summary;
}

/**
 * Generate cart session ID for guest users
 */
export function generateGuestSessionId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2);
  return `guest_${timestamp}_${randomPart}`;
}

/**
 * Validate cart for checkout
 */
export function validateCartForCheckout(items: CartItem[]): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (isCartEmpty(items)) {
    errors.push("Cart is empty");
    return { isValid: false, errors };
  }

  for (const item of items) {
    const itemValidation = validateCartItem(item);
    if (!itemValidation.isValid) {
      errors.push(`Invalid item "${item.name}": ${itemValidation.errors.join(", ")}`);
    }
  }

  const subtotal = calculateSubtotal(items);
  if (subtotal <= 0) {
    errors.push("Cart total must be greater than $0");
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}
