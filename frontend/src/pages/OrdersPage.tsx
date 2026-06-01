import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Note: The backend doesn't have a "list all orders" endpoint yet
// This page provides a way for customers to look up orders by ID
// In production, we'd add a GET /orders endpoint with pagination and filtering by customer_id
export default function OrdersPage() {
  const [orderId, setOrderId] = useState('');
  const navigate = useNavigate();

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseInt(orderId, 10);
    if (id > 0) {
      navigate(`/orders/${id}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-coffee-900 mb-8">My Orders</h1>

      <div className="bg-white rounded-lg shadow-lg p-8 border border-coffee-200">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">📋</div>
          <h2 className="text-xl font-semibold text-coffee-900 mb-2">Look Up Your Order</h2>
          <p className="text-gray-600">Enter your order ID to view details and status</p>
        </div>

        <form onSubmit={handleLookup} className="space-y-4">
          <div>
            <label htmlFor="orderId" className="block text-sm font-medium text-gray-700 mb-2">
              Order ID
            </label>
            <input
              id="orderId"
              type="number"
              min="1"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="e.g., 1"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-coffee-500 focus:border-coffee-500 text-lg"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full px-6 py-3 bg-coffee-800 text-white rounded-lg hover:bg-coffee-700 transition font-semibold"
          >
            View Order
          </button>
        </form>
      </div>

      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
        <p className="font-semibold mb-1">💡 Tip</p>
        <p>After placing an order, you'll receive an order ID. Keep it handy to track your order status!</p>
        <p className="mt-2">
          <strong>Note:</strong> In a production system, this page would show a list of all your past orders automatically. For this demo, order lookup by ID demonstrates the backend's GET /orders/&#123;id&#125; endpoint.
        </p>
      </div>
    </div>
  );
}
