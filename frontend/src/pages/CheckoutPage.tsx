import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ordersAPI } from '../api';
import type { CartItem, OrderResponse } from '../types';

export default function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const cart = (location.state?.cart as CartItem[]) || [];
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string>('');
  const [order, setOrder] = useState<OrderResponse | null>(null);

  if (cart.length === 0 && !order) {
    return (
      <div className="text-center py-16">
        <h2 className="text-2xl font-bold text-coffee-900 mb-4">Your cart is empty</h2>
        <button
          onClick={() => navigate('/menu')}
          className="px-6 py-3 bg-coffee-800 text-white rounded-lg hover:bg-coffee-700 transition"
        >
          Browse Menu
        </button>
      </div>
    );
  }

  const totalPrice = cart.reduce((sum, item) => sum + item.itemPrice, 0);

  const handlePlaceOrder = async () => {
    setError('');
    setIsProcessing(true);

    try {
      // Convert cart items to the format expected by the backend
      const orderRequest = {
        items: cart.map((item) => ({
          product: item.product,
          variation: item.variation,
        })),
      };

      const newOrder = await ordersAPI.placeOrder(orderRequest);
      setOrder(newOrder);
    } catch (err: any) {
      // Payment service errors return 402, other errors might be 400 or 503
      if (err.response?.status === 402) {
        setError('Payment failed: ' + (err.response.data.detail || 'Payment service declined the transaction'));
      } else if (err.response?.status === 503) {
        setError('Payment service is currently unavailable. Please try again later.');
      } else {
        setError(err.response?.data?.detail || 'Failed to place order. Please try again.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Order confirmation view
  if (order) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-green-50 border border-green-400 rounded-lg p-8 text-center">
          <div className="text-6xl mb-4">✓</div>
          <h2 className="text-3xl font-bold text-green-800 mb-2">Order Placed Successfully!</h2>
          <p className="text-green-700 mb-6">Your order has been received and payment processed.</p>
          
          <div className="bg-white rounded-lg p-6 mb-6 border border-green-200">
            <div className="grid grid-cols-2 gap-4 text-left">
              <div>
                <p className="text-sm text-gray-600">Order ID</p>
                <p className="text-xl font-bold text-coffee-900">#{order.id}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <p className="text-xl font-bold text-coffee-900">{order.status}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-xl font-bold text-coffee-900">${order.total_price.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Items</p>
                <p className="text-xl font-bold text-coffee-900">{order.items.length}</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => navigate(`/orders/${order.id}`)}
              className="w-full px-6 py-3 bg-coffee-800 text-white rounded-lg hover:bg-coffee-700 transition"
            >
              View Order Details
            </button>
            <button
              onClick={() => navigate('/menu')}
              className="w-full px-6 py-3 bg-white text-coffee-800 border border-coffee-800 rounded-lg hover:bg-coffee-50 transition"
            >
              Order More
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Checkout view
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-coffee-900 mb-8">Checkout</h1>

      {error && (
        <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-lg p-6 border border-coffee-200 mb-6">
        <h2 className="text-xl font-semibold text-coffee-900 mb-4">Order Summary</h2>
        
        <div className="space-y-3 mb-6">
          {cart.map((item, index) => (
            <div
              key={index}
              className="flex justify-between items-start p-4 bg-coffee-50 rounded"
            >
              <div className="flex-1">
                <p className="font-medium text-coffee-900">{item.product}</p>
                <p className="text-sm text-gray-600">{item.variation}</p>
                <p className="text-xs text-gray-500 mt-1">
                  ${item.basePrice.toFixed(2)} base
                  {item.variationPrice > 0 && ` + $${item.variationPrice.toFixed(2)}`}
                </p>
              </div>
              <p className="font-semibold text-coffee-800">${item.itemPrice.toFixed(2)}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-coffee-200 pt-4">
          <div className="flex justify-between items-center mb-6">
            <span className="text-2xl font-bold text-coffee-900">Total:</span>
            <span className="text-3xl font-bold text-coffee-800">${totalPrice.toFixed(2)}</span>
          </div>

          <div className="space-y-3">
            <button
              onClick={handlePlaceOrder}
              disabled={isProcessing}
              className="w-full px-6 py-4 bg-coffee-800 text-white rounded-lg hover:bg-coffee-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-lg font-semibold"
            >
              {isProcessing ? 'Processing Payment...' : 'Place Order & Pay'}
            </button>
            <button
              onClick={() => navigate('/menu')}
              className="w-full px-6 py-3 bg-white text-coffee-800 border border-coffee-800 rounded-lg hover:bg-coffee-50 transition"
            >
              Back to Menu
            </button>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
        <p className="font-semibold mb-1">Payment Processing</p>
        <p>Your payment will be processed through our secure payment service. The order will only be created if payment is successful.</p>
      </div>
    </div>
  );
}
