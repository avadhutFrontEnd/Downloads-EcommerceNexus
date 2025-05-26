import { Handlers } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../../server/storage.ts";
import { type CartItem, type OrderItem } from "@shared/schema.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { 
        paymentMethod, 
        shippingAddress, 
        billingAddress, 
        notes 
      } = await req.json();

      const cookies = getCookies(req.headers);
      const sessionId = cookies.session;
      
      if (!sessionId) {
        return new Response(
          JSON.stringify({ error: "Authentication required" }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        );
      }

      let userId: number;
      try {
        userId = parseInt(sessionId);
        const user = await storage.getUser(userId);
        if (!user) {
          return new Response(
            JSON.stringify({ error: "Invalid session" }),
            { status: 401, headers: { "Content-Type": "application/json" } }
          );
        }
      } catch {
        return new Response(
          JSON.stringify({ error: "Invalid session" }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        );
      }

      // Get user's cart
      const cart = await storage.getCart(userId);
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

      // Final inventory check
      for (const item of cartItems) {
        const product = await storage.getProduct(item.productId);
        if (!product) {
          return new Response(
            JSON.stringify({ error: `Product ${item.name} is no longer available` }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        }
        
        if (product.stock < item.quantity) {
          return new Response(
            JSON.stringify({ 
              error: `Insufficient stock for ${item.name}. Only ${product.stock} available.` 
            }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        }
      }

      // Generate order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

      // Convert cart items to order items
      const orderItems: OrderItem[] = cartItems.map(item => ({
        ...item,
        finalPrice: item.price // In a real app, this would include discount calculations
      }));

      // Calculate totals
      const subtotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const discountAmount = parseFloat(cart.discountAmount) || 0;
      const taxAmount = subtotal * 0.08; // 8% tax rate (configurable)
      const shippingAmount = subtotal > 50 ? 0 : 9.99; // Free shipping over $50
      const totalAmount = subtotal - discountAmount + taxAmount + shippingAmount;

      // Create order
      const order = await storage.createOrder({
        userId,
        orderNumber,
        items: JSON.stringify(orderItems),
        subtotal: subtotal.toString(),
        discountAmount: discountAmount.toString(),
        taxAmount: taxAmount.toString(),
        shippingAmount: shippingAmount.toString(),
        totalAmount: totalAmount.toString(),
        couponCode: cart.couponCode || null,
        status: "confirmed",
        paymentMethod: paymentMethod || "credit_card",
        paymentStatus: "paid", // In a real app, this would be set by payment gateway
        shippingAddress: shippingAddress ? JSON.stringify(shippingAddress) : null,
        billingAddress: billingAddress ? JSON.stringify(billingAddress) : null,
        notes: notes || null
      });

      // Update product inventory (finalize the reservation)
      for (const item of cartItems) {
        // The stock was already reserved when adding to cart, so no need to update again
        // In a real system, you might want to double-check and adjust if needed
      }

      // Clear the cart
      await storage.deleteCart(cart.id);

      // In a real application, you would:
      // 1. Process payment with payment gateway
      // 2. Send order confirmation email
      // 3. Trigger fulfillment process
      // 4. Update inventory management systems

      return new Response(
        JSON.stringify({ 
          success: true,
          order: {
            id: order.id,
            orderNumber: order.orderNumber,
            totalAmount: order.totalAmount,
            status: order.status
          }
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    } catch (error) {
      console.error("Checkout API error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to process checkout" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};
