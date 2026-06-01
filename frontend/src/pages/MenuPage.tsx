import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { menuAPI } from '../api';
import type { MenuItem, CartItem } from '../types';

export default function MenuPage() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const navigate = useNavigate();

  useEffect(() => {
    loadMenu();
  }, []);

  const loadMenu = async () => {
    try {
      const data = await menuAPI.getMenu();
      setMenu(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load menu');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product: string, variation: string, basePrice: number, variationPrice: number) => {
    const itemPrice = basePrice + variationPrice;
    const newItem: CartItem = {
      product,
      variation,
      basePrice,
      variationPrice,
      itemPrice,
    };
    setCart([...cart, newItem]);
  };

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const totalPrice = cart.reduce((sum, item) => sum + item.itemPrice, 0);

  const handleCheckout = () => {
    // Pass cart to checkout page via navigation state
    navigate('/checkout', { state: { cart } });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-coffee-800 text-lg">Loading menu...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-coffee-900">Our Menu</h1>
        {cart.length > 0 && (
          <div className="flex items-center space-x-4">
            <span className="text-coffee-800 font-semibold">
              Cart: {cart.length} items (${totalPrice.toFixed(2)})
            </span>
            <button
              onClick={handleCheckout}
              className="px-6 py-3 bg-coffee-800 text-white rounded-lg hover:bg-coffee-700 transition shadow-lg"
            >
              Checkout →
            </button>
          </div>
        )}
      </div>

      {/* Menu Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {menu.map((item) => (
          <MenuItemCard
            key={item.product}
            item={item}
            onAddToCart={addToCart}
          />
        ))}
      </div>

      {/* Cart Summary */}
      {cart.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg p-6 border border-coffee-200">
          <h3 className="text-xl font-semibold text-coffee-900 mb-4">Current Cart</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto scrollbar-thin">
            {cart.map((item, index) => (
              <div
                key={index}
                className="flex justify-between items-center p-3 bg-coffee-50 rounded"
              >
                <div>
                  <span className="font-medium">{item.product}</span>
                  <span className="text-sm text-gray-600"> - {item.variation}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="font-semibold">${item.itemPrice.toFixed(2)}</span>
                  <button
                    onClick={() => removeFromCart(index)}
                    className="text-red-600 hover:text-red-800 text-xl"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-coffee-200 flex justify-between items-center">
            <span className="text-xl font-bold text-coffee-900">Total:</span>
            <span className="text-2xl font-bold text-coffee-800">${totalPrice.toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

interface MenuItemCardProps {
  item: MenuItem;
  onAddToCart: (product: string, variation: string, basePrice: number, variationPrice: number) => void;
}

function MenuItemCard({ item, onAddToCart }: MenuItemCardProps) {
  const [selectedVariation, setSelectedVariation] = useState(item.variations[0]?.name || '');

  const selectedVar = item.variations.find((v) => v.name === selectedVariation);
  const totalPrice = item.base_price + (selectedVar?.price_change || 0);

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-coffee-200 hover:shadow-xl transition">
      <div className="bg-gradient-to-br from-coffee-700 to-coffee-800 p-6 text-white">
        <h3 className="text-2xl font-bold">{item.product}</h3>
        <p className="text-coffee-200">Base: ${item.base_price.toFixed(2)}</p>
      </div>
      
      <div className="p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Choose Variation:
          </label>
          <select
            value={selectedVariation}
            onChange={(e) => setSelectedVariation(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-coffee-500 focus:border-coffee-500"
          >
            {item.variations.map((variation) => (
              <option key={variation.name} value={variation.name}>
                {variation.name}
                {variation.price_change > 0 && ` (+$${variation.price_change.toFixed(2)})`}
                {variation.price_change === 0 && ' (No extra charge)'}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-coffee-100">
          <span className="text-2xl font-bold text-coffee-800">
            ${totalPrice.toFixed(2)}
          </span>
          <button
            onClick={() => onAddToCart(item.product, selectedVariation, item.base_price, selectedVar?.price_change || 0)}
            className="px-4 py-2 bg-coffee-800 text-white rounded-md hover:bg-coffee-700 transition"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}
