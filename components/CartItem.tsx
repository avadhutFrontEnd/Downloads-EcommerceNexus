import { type CartItem as CartItemType } from "@shared/schema.ts";

interface CartItemProps {
  item: CartItemType;
  onUpdateQuantity: (productId: number, quantity: number) => void;
  onRemove: (productId: number) => void;
  onUpdateNotes: (productId: number, notes: string) => void;
  isUpdating?: boolean;
}

export default function CartItem({ 
  item, 
  onUpdateQuantity, 
  onRemove, 
  onUpdateNotes,
  isUpdating = false 
}: CartItemProps) {
  const handleQuantityChange = (change: number) => {
    const newQuantity = Math.max(0, item.quantity + change);
    onUpdateQuantity(item.productId, newQuantity);
  };

  const handleNotesChange = (notes: string) => {
    onUpdateNotes(item.productId, notes);
  };

  return (
    <div class="flex items-center space-x-4 py-6 border-b border-gray-200">
      {/* Product Image */}
      <div class="flex-shrink-0">
        {item.imageUrl ? (
          <img
            class="h-20 w-20 rounded-lg object-cover"
            src={item.imageUrl}
            alt={item.name}
          />
        ) : (
          <div class="h-20 w-20 rounded-lg bg-gray-200 flex items-center justify-center">
            <svg class="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <h3 class="text-sm font-medium text-gray-900">{item.name}</h3>
            <p class="text-sm text-gray-500">{item.category}</p>
            <p class="text-sm font-medium text-gray-900">${item.price.toFixed(2)} each</p>
          </div>

          {/* Quantity Controls */}
          <div class="flex items-center space-x-2">
            <button
              onClick={() => handleQuantityChange(-1)}
              disabled={isUpdating || item.quantity <= 1}
              class="p-1 rounded-md text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12H4" />
              </svg>
            </button>
            
            <span class="text-sm font-medium text-gray-900 min-w-[2rem] text-center">
              {item.quantity}
            </span>
            
            <button
              onClick={() => handleQuantityChange(1)}
              disabled={isUpdating}
              class="p-1 rounded-md text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v12m6-6H6" />
              </svg>
            </button>
          </div>

          {/* Remove Button */}
          <button
            onClick={() => onRemove(item.productId)}
            disabled={isUpdating}
            class="ml-4 p-1 text-red-400 hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>

        {/* Notes Section */}
        <div class="mt-3">
          <textarea
            value={item.notes || ''}
            onChange={(e) => handleNotesChange((e.target as HTMLTextAreaElement).value)}
            placeholder="Add special instructions (optional)"
            class="w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={2}
          />
        </div>

        {/* Item Total */}
        <div class="mt-3 flex justify-between items-center">
          <span class="text-sm text-gray-500">Item total:</span>
          <span class="text-sm font-medium text-gray-900">
            ${(item.price * item.quantity).toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
