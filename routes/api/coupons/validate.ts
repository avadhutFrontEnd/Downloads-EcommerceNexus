import { Handlers } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../../../server/storage.ts";
import { type CartItem } from "@shared/schema.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { couponCode } = await req.json();
      
      if (!couponCode) {
        return new Response(
          JSON.stringify({ error: "Coupon code is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      const cookies = getCookies(req.headers);
      const sessionId = cookies.session;
      let userId: number | undefined;
      let guestSessionId: string | undefined;

      // Determine user or guest session
      if (sessionId) {
        try {
          userId = parseInt(sessionId);
          const user = await storage.getUser(userId);
          if (!user) {
            userId = undefined;
          }
        } catch {
          userId = undefined;
        }
      }

      if (!userId) {
        guestSessionId = cookies.guestSession;
      }

      // Get cart to validate minimum purchase requirements
      const cart = await storage.getCart(userId, guestSessionId);
      if (!cart) {
        return new Response(
          JSON.stringify({ error: "Cart not found" }),
          { status: 404, headers: { "Content-Type": "application/json" } }
        );
      }

      let cartItems: CartItem[] = [];
      if (cart.items) {
        try {
          cartItems = JSON.parse(cart.items as string) as CartItem[];
        } catch {
          cartItems = [];
        }
      }

      if (cartItems.length === 0) {
        return new Response(
          JSON.stringify({ error: "Cart is empty" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Get coupon
      const coupon = await storage.getCoupon(couponCode);
      if (!coupon) {
        return new Response(
          JSON.stringify({ error: "Invalid coupon code" }),
          { status: 404, headers: { "Content-Type": "application/json" } }
        );
      }

      // Check usage limit
      if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
        return new Response(
          JSON.stringify({ error: "Coupon usage limit exceeded" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Calculate cart subtotal
      const cartSubtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

      // Check minimum purchase requirement
      const minimumPurchase = parseFloat(coupon.minimumPurchase) || 0;
      if (cartSubtotal < minimumPurchase) {
        return new Response(
          JSON.stringify({ 
            error: `Minimum purchase of $${minimumPurchase.toFixed(2)} required for this coupon`
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Calculate discount
      let discountAmount = 0;
      const discountValue = parseFloat(coupon.discountValue);

      if (coupon.discountType === 'percentage') {
        discountAmount = cartSubtotal * (discountValue / 100);
      } else if (coupon.discountType === 'fixed') {
        discountAmount = discountValue;
      }

      // Apply maximum discount limit if set
      const maximumDiscount = coupon.maximumDiscount ? parseFloat(coupon.maximumDiscount) : null;
      if (maximumDiscount && discountAmount > maximumDiscount) {
        discountAmount = maximumDiscount;
      }

      // Ensure discount doesn't exceed cart total
      if (discountAmount > cartSubtotal) {
        discountAmount = cartSubtotal;
      }

      // Update cart with coupon
      const updatedCart = await storage.updateCart(
        cart.id, 
        cartItems, 
        cartSubtotal, 
        discountAmount, 
        couponCode
      );

      return new Response(
        JSON.stringify({ 
          success: true,
          coupon: {
            code: coupon.code,
            description: coupon.description,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue
          },
          discountAmount,
          newTotal: cartSubtotal - discountAmount
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    } catch (error) {
      console.error("Coupon validation API error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to validate coupon" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};
