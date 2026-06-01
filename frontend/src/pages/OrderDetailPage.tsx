import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ordersAPI } from '../api';
import type { OrderResponse, OrderStatus } from '../types';

const STATUS_COLORS: Record<OrderStatus, string> = {
  Waiting: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  Preparation: 'bg-blue-100 text-blue-800 border-blue-300',
  Ready: 'bg-green-100 text-green-800 border-green-300',
  Delivered: 'bg-gray-100 text-gray-800 border-gray-300',
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    loadOrder();
  }, [id]);

  const loadOrder = async () => {
    if (!id) return;

    try {
      const data = await ordersAPI.getOrder(parseInt(id, 10));
      setOrder(data);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError(`Order #${id} not found`);
      } else {
        setError(err.response?.data?.detail || 'Failed to load order');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-coffee-800 text-lg">Loading order...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto text-center">
        <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
        <button
          onClick={() => navigate('/orders')}
          className="px-6 py-3 bg-coffee-800 text-white rounded-lg hover:bg-coffee-700 transition"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  if (!order) return null;

  const createdDate = new Date(order.created_at);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-coffee-900">Order Details</h1>
        <button
          onClick={() => navigate('/orders')}
          className="px-4 py-2 text-coffee-800 hover:bg-coffee-100 rounded-lg transition"
        >
          ← Back
        </button>
      </div>

      {/* Order Header */}
      <div className="bg-white rounded-lg shadow-lg p-6 border border-coffee-200 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div>
            <p className="text-sm text-gray-600">Order ID</p>
            <p className="text-xl font-bold text-coffee-900">#{order.id}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Status</p>
            <span className={`inline-block px-3 py-1 rounded-full border font-semibold ${STATUS_COLORS[order.status]}`}>
              {order.status}
            </span>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total</p>
            <p className="text-xl font-bold text-coffee-900">${order.total_price.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Placed</p>
            <p className="text-sm text-coffee-900">
              {createdDate.toLocaleDateString()}
              <br />
              {createdDate.toLocaleTimeString()}
            </p>
          </div>
        </div>

        {/* Status Progress Bar */}
        <div className="mt-6 pt-6 border-t border-coffee-100">
          <p className="text-sm text-gray-600 mb-3">Order Progress</p>
          <div className="flex items-center justify-between">
            {(['Waiting', 'Preparation', 'Ready', 'Delivered'] as OrderStatus[]).map((status, index, arr) => {
              const isActive = getStatusIndex(order.status) >= index;
              const isLast = index === arr.length - 1;

              return (
                <div key={status} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                        isActive
                          ? 'bg-coffee-800 border-coffee-800 text-white'
                          : 'bg-white border-gray-300 text-gray-400'
                      }`}
                    >
                      {isActive ? '✓' : index + 1}
                    </div>
                    <p className={`text-xs mt-2 ${isActive ? 'text-coffee-900 font-semibold' : 'text-gray-500'}`}>
                      {status}
                    </p>
                  </div>
                  {!isLast && (
                    <div className={`h-1 flex-1 mx-2 ${isActive ? 'bg-coffee-800' : 'bg-gray-300'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Order Items */}
      <div className="bg-white rounded-lg shadow-lg p-6 border border-coffee-200">
        <h2 className="text-xl font-semibold text-coffee-900 mb-4">Items</h2>
        <div className="space-y-3">
          {order.items.map((item, index) => (
            <div
              key={index}
              className="flex justify-between items-start p-4 bg-coffee-50 rounded"
            >
              <div className="flex-1">
                <p className="font-medium text-coffee-900">{item.product_name}</p>
                <p className="text-sm text-gray-600">{item.variation}</p>
                <p className="text-xs text-gray-500 mt-1">
                  ${item.base_price.toFixed(2)} base
                  {item.variation_price > 0 && ` + $${item.variation_price.toFixed(2)}`}
                </p>
              </div>
              <p className="font-semibold text-coffee-800">${item.item_price.toFixed(2)}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-coffee-200 flex justify-between items-center">
          <span className="text-xl font-bold text-coffee-900">Total:</span>
          <span className="text-2xl font-bold text-coffee-800">${order.total_price.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

// Helper to get numeric index of status for progress bar
function getStatusIndex(status: OrderStatus): number {
  const statuses: OrderStatus[] = ['Waiting', 'Preparation', 'Ready', 'Delivered'];
  return statuses.indexOf(status);
}
