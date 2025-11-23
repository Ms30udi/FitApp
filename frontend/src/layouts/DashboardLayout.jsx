import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-gray-900 text-white">
        <div className="p-6">
          <h1 className="text-2xl font-bold">FitApp</h1>
          <p className="text-gray-400 text-sm mt-1">{user?.role}</p>
        </div>

        <nav className="mt-6">
          <Link
            to="/dashboard"
            className="block px-6 py-3 hover:bg-gray-800 transition"
          >
            📊 Dashboard
          </Link>
          
          <Link
            to="/clients"
            className="block px-6 py-3 hover:bg-gray-800 transition"
          >
            👥 Clients
          </Link>

          {user?.role === 'superadmin' && (
            <Link
              to="/admins"
              className="block px-6 py-3 hover:bg-gray-800 transition"
            >
              🔐 Admins
            </Link>
          )}

          <Link
            to="/profile"
            className="block px-6 py-3 hover:bg-gray-800 transition"
          >
            ⚙️ Profile
          </Link>
        </nav>

        <div className="absolute bottom-0 w-64 p-6 border-t border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{user?.name}</p>
              <p className="text-sm text-gray-400">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full mt-4 bg-red-600 hover:bg-red-700 px-4 py-2 rounded transition"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        <Outlet />
      </div>
    </div>
  );
};

export default DashboardLayout;
