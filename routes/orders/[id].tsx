import { Handlers, PageProps } from "$fresh/server.ts";
import { getCookies } from "$std/http/cookie.ts";
import { storage } from "../../server/storage.ts";
import { type Order, type OrderItem } from "@shared/schema.ts";

interface Data {
  order?: Order;
  orderItems: OrderItem[];
  user?: { id: number; email: string; fullName: string };
  error?: string;
}

export const handler: Handlers<Data> = {
  async GET(req, ctx) {
    const cookies = getCookies(req.headers);
    const sessionId = cookies.session;
    const orderId = ctx.params.id;
    
    let user;
    if (sessionId) {
      try {
        const userId = parseInt(sessionId);
        user = await storage.getUser(userId);
      } catch {
        // Invalid session
      }
    }

    if (!user) {
      return new Response("", {
        status: 302,
        headers: { Location: `/auth/login?redirect=${encodeURIComponent(`/orders/${orderId}`)}` },
      });
    }

    let order;
    let orderItems: OrderItem[] = [];

    // Try to get order by ID first, then by order number
    if (/^\d+$/.test(orderId)) {
      order = await storage.getOrder(parseInt(orderId));
    } else {
      order = await storage.getOrderByNumber(orderId);
    }

    if (!order || order.userId !== user.id) {
      return ctx.render({ 
        error: "Order not found",
        orderItems: [],
        user: { id: user.id, email: user.email, fullName: user.fullName }
      });
    }

    if (order.items) {
      try {
        orderItems = JSON.parse(order.items as string) as OrderItem[];
      } catch {
        orderItems = [];
      }
    }

    return ctx.render({ 
      order,
      orderItems,
      user: { id: user.id, email: user.email, fullName: user.fullName }
    });
  },
};

export default function OrderDetails({ data }: PageProps<Data>) {
  if (data.error) {
    return (
      <div class="min-h-screen bg-gray-50 flex items-center justify-center">
        <div class="max-w-md w-full">
          <div class="text-center">
            <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 class="mt-2 text-sm font-medium text-gray-900">{data.error}</h3>
            <div class="mt-6">
              <a
                href="/"
                class="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                Go Home
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const order = data.order!;
  const shippingAddress = order.shippingAddress 
    ? JSON.parse(order.shippingAddress as string)
    : null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'shipped': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div class="min-h-screen bg-gray-50">
      <div class="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div class="mb-8">
          <div class="flex items-center justify-between">
            <div>
              <h1 class="text-3xl font-bold text-gray-900">Order Details</h1>
              <p class="mt-1 text-sm text-gray-500">
                Order #{order.orderNumber} • Placed on {new Date(order.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div>
              <span class={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Items */}
          <div class="lg:col-span-2">
            <div class="bg-white shadow rounded-lg overflow-hidden">
              <div class="px-6 py-4 border-b border-gray-200">
                <h3 class="text-lg font-medium text-gray-900">Order Items</h3>
              </div>
              <div class="divide-y divide-gray-200">
                {data.orderItems.map((item) => (
                  <div key={item.productId} class="p-6 flex items-center space-x-4">
                    {item.imageUrl && (
                      <div class="flex-shrink-0">
                        <img
                          class="h-16 w-16 rounded-lg object-cover"
                          src={item.imageUrl}
                          alt={item.name}
                        />
                      </div>
                    )}
                    <div class="flex-1">
                      <h4 class="text-sm font-medium text-gray-900">{item.name}</h4>
                      <p class="text-sm text-gray-500">{item.category}</p>
                      {item.notes && (
                        <p class="text-sm text-gray-500 mt-1">Note: {item.notes}</p>
                      )}
                    </div>
                    <div class="text-right">
                      <p class="text-sm font-medium text-gray-900">
                        ${(item.finalPrice * item.quantity).toFixed(2)}
                      </p>
                      <p class="text-sm text-gray-500">Qty: {item.quantity}</p>
                      {item.price !== item.finalPrice && (
                        <p class="text-sm text-red-600">
                          Orig: ${(item.price * item.quantity).toFixed(2)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary & Details */}
          <div class="space-y-6">
            {/* Order Summary */}
            <div class="bg-white shadow rounded-lg overflow-hidden">
              <div class="px-6 py-4 border-b border-gray-200">
                <h3 class="text-lg font-medium text-gray-900">Order Summary</h3>
              </div>
              <div class="p-6 space-y-3">
                <div class="flex justify-between text-sm">
                  <span class="text-gray-600">Subtotal</span>
                  <span class="text-gray-900">${parseFloat(order.subtotal).toFixed(2)}</span>
                </div>
                {parseFloat(order.discountAmount) > 0 && (
                  <div class="flex justify-between text-sm">
                    <span class="text-gray-600">
                      Discount {order.couponCode && `(${order.couponCode})`}
                    </span>
                    <span class="text-green-600">-${parseFloat(order.discountAmount).toFixed(2)}</span>
                  </div>
                )}
                {parseFloat(order.shippingAmount) > 0 && (
                  <div class="flex justify-between text-sm">
                    <span class="text-gray-600">Shipping</span>
                    <span class="text-gray-900">${parseFloat(order.shippingAmount).toFixed(2)}</span>
                  </div>
                )}
                {parseFloat(order.taxAmount) > 0 && (
                  <div class="flex justify-between text-sm">
                    <span class="text-gray-600">Tax</span>
                    <span class="text-gray-900">${parseFloat(order.taxAmount).toFixed(2)}</span>
                  </div>
                )}
                <div class="border-t pt-3 flex justify-between font-medium">
                  <span class="text-gray-900">Total</span>
                  <span class="text-gray-900">${parseFloat(order.totalAmount).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Payment Information */}
            <div class="bg-white shadow rounded-lg overflow-hidden">
              <div class="px-6 py-4 border-b border-gray-200">
                <h3 class="text-lg font-medium text-gray-900">Payment Information</h3>
              </div>
              <div class="p-6">
                <div class="space-y-2">
                  <div class="flex justify-between text-sm">
                    <span class="text-gray-600">Payment Method</span>
                    <span class="text-gray-900">{order.paymentMethod || 'Not specified'}</span>
                  </div>
                  <div class="flex justify-between text-sm">
                    <span class="text-gray-600">Payment Status</span>
                    <span class={`font-medium ${
                      order.paymentStatus === 'paid' ? 'text-green-600' : 
                      order.paymentStatus === 'failed' ? 'text-red-600' : 'text-yellow-600'
                    }`}>
                      {order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            {shippingAddress && (
              <div class="bg-white shadow rounded-lg overflow-hidden">
                <div class="px-6 py-4 border-b border-gray-200">
                  <h3 class="text-lg font-medium text-gray-900">Shipping Address</h3>
                </div>
                <div class="p-6">
                  <div class="text-sm text-gray-900">
                    <p class="font-medium">{shippingAddress.fullName}</p>
                    <p>{shippingAddress.addressLine1}</p>
                    {shippingAddress.addressLine2 && <p>{shippingAddress.addressLine2}</p>}
                    <p>{shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}</p>
                    <p>{shippingAddress.country}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
