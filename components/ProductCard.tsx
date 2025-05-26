import { type Product } from "@shared/schema.ts";

interface ProductCardProps {
  product: Product;
  onAddToCart?: (productId: number) => void;
  user?: { id: number; email: string; fullName: string };
}

export default function ProductCard({ product, onAddToCart, user }: ProductCardProps) {
  const handleAddToCart = () => {
    if (onAddToCart) {
      onAddToCart(product.id);
    }
  };

  const isOutOfStock = product.stock <= 0;

  return (
    <div class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden">
      {/* Product Image */}
      <div class="aspect-w-1 aspect-h-1 w-full overflow-hidden bg-gray-200">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            class="h-48 w-full object-cover object-center group-hover:opacity-75"
          />
        ) : (
          <div class="h-48 w-full bg-gray-200 flex items-center justify-center">
            <svg class="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div class="p-4">
        <div class="mb-2">
          <h3 class="text-sm font-medium text-gray-900 line-clamp-2">
            {product.name}
          </h3>
          <p class="text-xs text-gray-500 mt-1">{product.category}</p>
        </div>

        {product.description && (
          <p class="text-sm text-gray-600 mb-3 line-clamp-2">
            {product.description}
          </p>
        )}

        <div class="flex items-center justify-between">
          <div>
            <span class="text-lg font-semibold text-gray-900">
              ${parseFloat(product.price).toFixed(2)}
            </span>
            <div class="text-xs text-gray-500 mt-1">
              {isOutOfStock ? (
                <span class="text-red-500 font-medium">Out of Stock</span>
              ) : (
                <span>{product.stock} in stock</span>
              )}
            </div>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            class={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isOutOfStock
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isOutOfStock ? 'Unavailable' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  );
}
