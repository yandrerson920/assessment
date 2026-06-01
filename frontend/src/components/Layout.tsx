import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Main layout component with navigation bar
// Wraps all authenticated pages and provides consistent navigation
export default function Layout() {
  const { user, logout, isManager } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation bar */}
      <nav className="bg-coffee-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-8">
              <Link to="/menu" className="text-2xl font-bold hover:text-coffee-300 transition">
                ☕ Coffee Shop
              </Link>
              
              <div className="hidden md:flex space-x-4">
                <Link
                  to="/menu"
                  className="px-3 py-2 rounded-md hover:bg-coffee-800 transition"
                >
                  Menu
                </Link>
                <Link
                  to="/orders"
                  className="px-3 py-2 rounded-md hover:bg-coffee-800 transition"
                >
                  Orders
                </Link>
                {isManager && (
                  <Link
                    to="/manager"
                    className="px-3 py-2 rounded-md bg-coffee-700 hover:bg-coffee-600 transition"
                  >
                    Manager Dashboard
                  </Link>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <span className="text-sm">
                Welcome, <span className="font-semibold">{user?.username}</span>
                {isManager && <span className="ml-2 text-xs bg-coffee-700 px-2 py-1 rounded">MANAGER</span>}
              </span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-coffee-700 hover:bg-coffee-600 rounded-md transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-coffee-900 text-coffee-300 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm">
          Coffee Shop Order Management System | Built with React + FastAPI
        </div>
      </footer>
    </div>
  );
}
