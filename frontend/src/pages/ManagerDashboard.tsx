import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ordersAPI } from '../api';
import type { OrderResponse, OrderStatus } from '../types';

const STATUS_COLORS: Record<OrderStatus, string> = {
  Waiting: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  Preparation: 'bg-blue-100 text-blue-800 border-blue-300',
  Ready: 'bg-green-100 text-green-800 border-green-300',
  Delivered: 'bg-gray-100 text-gray-800 border-gray-300',
};

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  Waiting: 'Preparation',
  Preparation: 'Ready',
  Ready: 'Delivered',
  Delivered: null,
};

export default function ManagerDashboard() {
  const [orderId, setOrderId] = useState('');
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const navigate = useNavigate();

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    
    const id = parseInt(orderId, 10);
    if (id <= 0) return;

    setLoading(true);
    try {
      const data = await ordersAPI.getOrder(id);
      setOrder(data);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError(`Order #${id} not found`);
      } else {
        setError(err.response?.data?.detail || 'Failed to load order');
      }
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAdvanceStatus = async () => {
    if (!order) return;

    setError('');
    setSuccessMessage('');
    setUpdating(true);

    try {
      const updatedOrder = await ordersAPI.advanceOrderStatus(order.id);
      setOrder(updatedOrder);
      setSuccessMessage(`Status updated to: ${updatedOrder.status}`);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update order status');
    } finally {
      setUpdating(false);
    }
  };

  const nextStatus = order ? NEXT_STATUS[order.status] : null;
  const canAdvance = nextStatus !== null;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-coffee-900 mb-2">Manager Dashboard</h1>
        <p className="text-gray-600">Manage orders and update their status</p>
      </div>

      {/* Order Lookup */}
      <div className="bg-white rounded-lg shadow-lg p-6 border border-coffee-200 mb-6">
        <h2 className="text-xl font-semibold text-coffee-900 mb-4">Look Up Order</h2>
        
        <form onSubmit={handleLookup} className="flex space-x-3">
          <input
            type="number"
            min="1"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="Enter Order ID"
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-coffee-500 focus:border-coffee-500"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-3 bg-coffee-800 text-white rounded-lg hover:bg-coffee-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
          >
            {loading ? 'Loading...' : 'Lookup'}
          </button>
        </form>
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="bg-green-50 border border-green-400 text-green-700 px-4 py-3 rounded mb-6">
          {successMessage}
        </div>
      )}

      {/* Order Details & Management */}
      {order && (
        <div className="space-y-6">
          {/* Order Header */}
          <div className="bg-white rounded-lg shadow-lg p-6 border border-coffee-200">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-coffee-900 mb-1">Order #{order.id}</h2>
                <p className="text-sm text-gray-600">
                  Placed: {new Date(order.created_at).toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Current Status</p>
                <span className={`inline-block px-4 py-2 rounded-full border font-semibold text-lg ${STATUS_COLORS[order.status]}`}>
                  {order.status}
                </span>
              </div>
            </div>

            {/* Status Flow Visualization */}
            <div className="mb-6 p-4 bg-coffee-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-3 font-semibold">Status Flow</p>
              <div className="flex items-center justify-between">
                {(['Waiting', 'Preparation', 'Ready', 'Delivered'] as OrderStatus[]).map((status, index, arr) => {
                  const isActive = getStatusIndex(order.status) >= index;
                  const isCurrent = order.status === status;
                  const isLast = index === arr.length - 1;

                  return (
                    <div key={status} className="flex items-center flex-1">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-12 h-12 rounded-full flex items-center justify-center border-2 ${
                            isCurrent
                              ? 'bg-coffee-800 border-coffee-800 text-white ring-4 ring-coffee-200'
                              : isActive
                              ? 'bg-coffee-700 border-coffee-700 text-white'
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

            {/* Status Update Action */}
            <div className="border-t border-coffee-200 pt-6">
              {canAdvance ? (
                <div>
                  <p className="text-sm text-gray-600 mb-3">
                    Next Status: <span className="font-semibold text-coffee-900">{nextStatus}</span>
                  </p>
                  <button
                    onClick={handleAdvanceStatus}
                    disabled={updating}
                    className="w-full px-6 py-4 bg-coffee-800 text-white rounded-lg hover:bg-coffee-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-lg font-semibold"
                  >
                    {updating ? 'Updating Status...' : `Advance to ${nextStatus} →`}
                  </button>
                  <p className="text-xs text-gray-500 mt-2">
                    This will trigger a notification to the notification service and update the order status.
                  </p>
                </div>
              ) : (
                <div className="text-center py-4 bg-gray-50 rounded-lg">
                  <p className="text-gray-600">✓ Order is complete (Delivered)</p>
                  <p className="text-xs text-gray-500 mt-1">No further status updates available</p>
                </div>
              )}
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-white rounded-lg shadow-lg p-6 border border-coffee-200">
            <h3 className="text-xl font-semibold text-coffee-900 mb-4">Order Items</h3>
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

          {/* Additional Actions */}
          <div className="flex space-x-3">
            <button
              onClick={() => navigate(`/orders/${order.id}`)}
              className="flex-1 px-6 py-3 bg-white text-coffee-800 border border-coffee-800 rounded-lg hover:bg-coffee-50 transition"
            >
              View Full Details
            </button>
            <button
              onClick={() => {
                setOrder(null);
                setOrderId('');
              }}
              className="flex-1 px-6 py-3 bg-coffee-100 text-coffee-800 rounded-lg hover:bg-coffee-200 transition"
            >
              Clear & Lookup Another
            </button>
          </div>
        </div>
      )}

      {/* Info Box */}
      {!order && !error && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-sm text-blue-800">
          <p className="font-semibold mb-2">Manager Capabilities</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Look up any order by ID</li>
            <li>View complete order details and customer information</li>
            <li>Advance orders through status: Waiting → Preparation → Ready → Delivered</li>
            <li>Automatic notification service integration on status updates</li>
          </ul>
          <p className="mt-3">
            <strong>Note:</strong> In a production system, this dashboard would show a paginated list of all orders with filters by status, date, and customer. For this demo, order lookup by ID demonstrates the backend's PATCH /orders/&#123;id&#125;/status endpoint with manager-only access control.
          </p>
        </div>
      )}
    </div>
  );
}

// Helper to get numeric index of status for progress bar
function getStatusIndex(status: OrderStatus): number {
  const statuses: OrderStatus[] = ['Waiting', 'Preparation', 'Ready', 'Delivered'];
  return statuses.indexOf(status);
}
