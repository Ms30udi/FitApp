import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/axios';

const Dashboard = () => {
    const { user, isSuperAdmin } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [expiringClients, setExpiringClients] = useState([]);
    const [expiredClients, setExpiredClients] = useState([]);
    const [showExpiredModal, setShowExpiredModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Revenue tracking
    const [revenue, setRevenue] = useState(0);
    const [revenueStartDate, setRevenueStartDate] = useState('');
    const [revenueEndDate, setRevenueEndDate] = useState('');

    // Pricing configuration
    const pricing = {
        1: 150,
        2: 250,
        3: 400,
        6: 700,
        12: 1200,
    };

    useEffect(() => {
        fetchDashboardData();

        // Set default dates
        const today = new Date().toISOString().split('T')[0];
        setRevenueStartDate(today);
        setRevenueEndDate(today);
    }, []);

    useEffect(() => {
        if (revenueStartDate && revenueEndDate) {
            calculateRevenue();
        }
    }, [revenueStartDate, revenueEndDate]);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);

            if (isSuperAdmin) {
                // Superadmin sees full dashboard
                const response = await api.get('/dashboard/overview');
                setStats(response.data.data);
            } else {
                // Regular admin sees basic stats
                const response = await api.get('/clients?paginate=false');
                const clients = response.data.data.clients;

                setStats({
                    total: {
                        all_clients: clients.length,
                        active_clients: clients.filter(c => c.status === 'active').length,
                        inactive_clients: clients.filter(c => c.status === 'inactive').length,
                        expired_memberships: clients.filter(c => c.is_expired).length,
                    }
                });
            }

            // Fetch clients expiring soon (1-2 days)
            await fetchExpiringClients();

            // Fetch expired clients
            await fetchExpiredClients();

            setError(null);
        } catch (err) {
            console.error('Error fetching dashboard data:', err);
            setError('Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    const fetchExpiringClients = async () => {
        try {
            const response = await api.get('/clients?paginate=false&status=active');
            const allClients = response.data.data.clients || [];

            // Filter clients expiring in 1-2 days
            const expiring = allClients.filter(client => {
                const daysRemaining = client.days_remaining;
                return daysRemaining >= 1 && daysRemaining <= 2 && !client.is_expired;
            });

            // Sort by days remaining (ascending)
            expiring.sort((a, b) => a.days_remaining - b.days_remaining);

            setExpiringClients(expiring);
        } catch (err) {
            console.error('Error fetching expiring clients:', err);
        }
    };

    const fetchExpiredClients = async () => {
        try {
            const response = await api.get('/clients?paginate=false&status=active');
            const allClients = response.data.data.clients || [];

            // Filter expired clients
            const expired = allClients.filter(client => client.is_expired);

            // Sort by end date (most recent first)
            expired.sort((a, b) => new Date(b.membership_end_date) - new Date(a.membership_end_date));

            setExpiredClients(expired);
        } catch (err) {
            console.error('Error fetching expired clients:', err);
        }
    };

    const calculateRevenue = async () => {
        try {
            const response = await api.get('/clients?paginate=false');
            const allClients = response.data.data.clients || [];

            // Filter clients created between start and end date
            const filteredClients = allClients.filter(client => {
                const createdDate = new Date(client.created_at).toISOString().split('T')[0];
                return createdDate >= revenueStartDate && createdDate <= revenueEndDate;
            });

            // Calculate total revenue
            const total = filteredClients.reduce((sum, client) => {
                const duration = client.membership_duration_months;
                const price = pricing[duration] || (duration * 150); // Default pricing
                return sum + price;
            }, 0);

            setRevenue(total);
        } catch (err) {
            console.error('Error calculating revenue:', err);
        }
    };

    const handleRenewClient = async (client) => {
        const months = prompt('Enter membership duration (months):', '3');
        if (!months) return;

        try {
            await api.post(`/clients/${client.id}/renew`, {
                membership_duration_months: parseInt(months)
            });
            fetchDashboardData(); // Refresh data
            calculateRevenue(); // Recalculate revenue
            alert(`Membership renewed for ${client.full_name}!`);
        } catch (err) {
            console.error('Error renewing membership:', err);
            alert('Failed to renew membership');
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded">
                {error}
            </div>
        );
    }

    return (
        <div>
            {/* Header with Quick Actions */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">
                        Welcome back, {user?.name}!
                    </h1>
                    <p className="text-gray-600 mt-1">Here's what's happening in your gym today</p>
                </div>
                <button
                    onClick={() => navigate('/clients')}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 shadow-lg flex items-center space-x-2"
                >
                    <span className="text-xl">+</span>
                    <span>Add Client</span>
                </button>
            </div>

            {/* Revenue Tracker */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg shadow-lg p-6 mb-6 text-white">
                <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <h3 className="text-lg font-medium opacity-90">
                            {isSuperAdmin ? 'Total Revenue' : 'Today\'s Revenue (Cashier)'}
                        </h3>
                        <p className="text-4xl font-bold mt-2">{revenue.toLocaleString()} MAD</p>
                        {isSuperAdmin && revenueStartDate && revenueEndDate && (
                            <p className="text-sm opacity-90 mt-2">
                                {revenueStartDate === revenueEndDate
                                    ? `For ${new Date(revenueStartDate).toLocaleDateString()}`
                                    : `From ${new Date(revenueStartDate).toLocaleDateString()} to ${new Date(revenueEndDate).toLocaleDateString()}`
                                }
                            </p>
                        )}
                        {!isSuperAdmin && (
                            <p className="text-sm opacity-90 mt-2">
                                {new Date().toLocaleDateString()}
                            </p>
                        )}
                    </div>

                    {isSuperAdmin && (
                        <div className="bg-white bg-opacity-20 rounded-lg p-4 ml-6">
                            <h4 className="text-sm font-medium mb-3">Select Date Range</h4>
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs mb-1">Start Date</label>
                                    <input
                                        type="date"
                                        value={revenueStartDate}
                                        onChange={(e) => setRevenueStartDate(e.target.value)}
                                        max={new Date().toISOString().split('T')[0]}
                                        className="px-3 py-2 rounded border-0 text-gray-800 text-sm w-48"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs mb-1">End Date</label>
                                    <input
                                        type="date"
                                        value={revenueEndDate}
                                        onChange={(e) => setRevenueEndDate(e.target.value)}
                                        max={new Date().toISOString().split('T')[0]}
                                        min={revenueStartDate}
                                        className="px-3 py-2 rounded border-0 text-gray-800 text-sm w-48"
                                    />
                                </div>
                                <div className="flex space-x-2 pt-2">
                                    <button
                                        onClick={() => {
                                            const today = new Date().toISOString().split('T')[0];
                                            setRevenueStartDate(today);
                                            setRevenueEndDate(today);
                                        }}
                                        className="px-3 py-1 bg-white bg-opacity-30 rounded hover:bg-opacity-40 text-xs"
                                    >
                                        Today
                                    </button>
                                    <button
                                        onClick={() => {
                                            const today = new Date();
                                            const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
                                            const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
                                            setRevenueStartDate(firstDay);
                                            setRevenueEndDate(lastDay);
                                        }}
                                        className="px-3 py-1 bg-white bg-opacity-30 rounded hover:bg-opacity-40 text-xs"
                                    >
                                        This Month
                                    </button>
                                    <button
                                        onClick={() => {
                                            const today = new Date();
                                            const firstDay = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
                                            const lastDay = new Date().toISOString().split('T')[0];
                                            setRevenueStartDate(firstDay);
                                            setRevenueEndDate(lastDay);
                                        }}
                                        className="px-3 py-1 bg-white bg-opacity-30 rounded hover:bg-opacity-40 text-xs"
                                    >
                                        This Year
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>


            {/* Expiring Memberships Alert */}
            {expiringClients.length > 0 && (
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 rounded-lg">
                    <div className="flex items-start">
                        <div className="shrink-0">
                            <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="ml-3 flex-1">
                            <h3 className="text-sm font-medium text-yellow-800">
                                ⚠️ {expiringClients.length} Membership{expiringClients.length > 1 ? 's' : ''} Expiring Soon!
                            </h3>
                            <p className="text-sm text-yellow-700 mt-1">
                                These clients have only 1-2 days left on their membership.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Today's Stats (Superadmin only) */}
            {isSuperAdmin && stats?.today && (
                <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-700 mb-4">Today</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-lg shadow">
                            <h3 className="text-gray-600 text-sm font-medium">Clients Created Today</h3>
                            <p className="text-3xl font-bold text-blue-600 mt-2">
                                {stats.today.clients_created}
                            </p>
                        </div>

                        <div className="bg-white p-6 rounded-lg shadow">
                            <h3 className="text-gray-600 text-sm font-medium">Active Memberships Today</h3>
                            <p className="text-3xl font-bold text-green-600 mt-2">
                                {stats.today.active_memberships}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* This Month Stats (Superadmin only) */}
            {isSuperAdmin && stats?.this_month && (
                <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-700 mb-4">This Month</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-lg shadow">
                            <h3 className="text-gray-600 text-sm font-medium">Clients Created</h3>
                            <p className="text-3xl font-bold text-blue-600 mt-2">
                                {stats.this_month.clients_created}
                            </p>
                        </div>

                        <div className="bg-white p-6 rounded-lg shadow">
                            <h3 className="text-gray-600 text-sm font-medium">Active Memberships</h3>
                            <p className="text-3xl font-bold text-green-600 mt-2">
                                {stats.this_month.active_memberships}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Overall Stats */}
            <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-700 mb-4">Overall Statistics</h2>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/clients')}>
                        <h3 className="text-gray-600 text-sm font-medium">Total Clients</h3>
                        <p className="text-3xl font-bold text-blue-600 mt-2">
                            {stats?.total?.all_clients || 0}
                        </p>
                    </div>

                    <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/clients')}>
                        <h3 className="text-gray-600 text-sm font-medium">Active Clients</h3>
                        <p className="text-3xl font-bold text-green-600 mt-2">
                            {stats?.total?.active_clients || 0}
                        </p>
                    </div>

                    <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/clients')}>
                        <h3 className="text-gray-600 text-sm font-medium">Inactive Clients</h3>
                        <p className="text-3xl font-bold text-orange-600 mt-2">
                            {stats?.total?.inactive_clients || 0}
                        </p>
                    </div>

                    <button
                        onClick={() => setShowExpiredModal(true)}
                        className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition text-left focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                        <h3 className="text-gray-600 text-sm font-medium">Expired Memberships</h3>
                        <p className="text-3xl font-bold text-red-600 mt-2">
                            {stats?.total?.expired_memberships || 0}
                        </p>
                        {stats?.total?.expired_memberships > 0 && (
                            <p className="text-sm text-red-500 mt-2">Click to view →</p>
                        )}
                    </button>
                </div>
            </div>

            {/* Admins Stats (Superadmin only) */}
            {isSuperAdmin && stats?.admins && (
                <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-700 mb-4">System Users</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/admins')}>
                            <h3 className="text-gray-600 text-sm font-medium">Total Admins</h3>
                            <p className="text-3xl font-bold text-purple-600 mt-2">
                                {stats.admins.total_admins}
                            </p>
                        </div>

                        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/admins')}>
                            <h3 className="text-gray-600 text-sm font-medium">Superadmins</h3>
                            <p className="text-3xl font-bold text-indigo-600 mt-2">
                                {stats.admins.total_superadmins}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Expiring Memberships List */}
            {expiringClients.length > 0 && (
                <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-700 mb-4">
                        ⚠️ Memberships Expiring Soon (1-2 Days)
                    </h2>
                    <div className="bg-white rounded-lg shadow overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Client</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sport</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">End Date</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Days Left</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {expiringClients.map((client) => (
                                    <tr key={client.id} className="hover:bg-yellow-50">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center">
                                                {client.photo ? (
                                                    <img
                                                        src={client.photo}
                                                        alt={client.full_name}
                                                        className="h-10 w-10 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                                                        {client.full_name.charAt(0)}
                                                    </div>
                                                )}
                                                <div className="ml-4">
                                                    <div className="text-sm font-medium text-gray-900">{client.full_name}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">{client.phone}</td>
                                        <td className="px-6 py-4 text-sm text-gray-500 capitalize">{client.sport_type}</td>
                                        <td className="px-6 py-4 text-sm text-gray-500">{client.membership_end_date}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 text-xs font-semibold rounded-full ${client.days_remaining === 1
                                                    ? 'bg-red-100 text-red-800'
                                                    : 'bg-yellow-100 text-yellow-800'
                                                }`}>
                                                {client.days_remaining} day{client.days_remaining > 1 ? 's' : ''}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm space-x-2">
                                            <button
                                                onClick={() => handleRenewClient(client)}
                                                className="bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700"
                                            >
                                                Renew Now
                                            </button>
                                            <button
                                                onClick={() => navigate(`/clients`)}
                                                className="text-blue-600 hover:text-blue-900"
                                            >
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* No Expiring Memberships */}
            {expiringClients.length === 0 && !loading && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                    <svg className="mx-auto h-12 w-12 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-green-800">All Good!</h3>
                    <p className="mt-1 text-sm text-green-600">
                        No memberships expiring in the next 2 days.
                    </p>
                </div>
            )}

            {/* Expired Memberships Modal */}
            {showExpiredModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="p-6 border-b">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800">Expired Memberships</h2>
                                    <p className="text-gray-600 mt-1">{expiredClients.length} client{expiredClients.length !== 1 ? 's' : ''} with expired membership</p>
                                </div>
                                <button
                                    onClick={() => setShowExpiredModal(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            {expiredClients.length === 0 ? (
                                <div className="text-center py-12">
                                    <svg className="mx-auto h-12 w-12 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <h3 className="mt-2 text-lg font-medium text-gray-900">No Expired Memberships!</h3>
                                    <p className="mt-1 text-gray-500">All active clients have valid memberships.</p>
                                </div>
                            ) : (
                                <div className="bg-white rounded-lg shadow overflow-hidden">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Client</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sport</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expired Since</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Duration</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {expiredClients.map((client) => {
                                                const expiredDays = Math.abs(client.days_remaining);
                                                return (
                                                    <tr key={client.id} className="hover:bg-red-50">
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center">
                                                                {client.photo ? (
                                                                    <img
                                                                        src={client.photo}
                                                                        alt={client.full_name}
                                                                        className="h-10 w-10 rounded-full object-cover"
                                                                    />
                                                                ) : (
                                                                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                                                                        {client.full_name.charAt(0)}
                                                                    </div>
                                                                )}
                                                                <div className="ml-4">
                                                                    <div className="text-sm font-medium text-gray-900">{client.full_name}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 text-sm text-gray-500">{client.phone}</td>
                                                        <td className="px-6 py-4 text-sm text-gray-500 capitalize">{client.sport_type}</td>
                                                        <td className="px-6 py-4 text-sm text-gray-500">{client.membership_end_date}</td>
                                                        <td className="px-6 py-4">
                                                            <span className="px-3 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                                                {expiredDays} day{expiredDays !== 1 ? 's' : ''} ago
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 text-sm space-x-2">
                                                            <button
                                                                onClick={() => {
                                                                    handleRenewClient(client);
                                                                    setShowExpiredModal(false);
                                                                }}
                                                                className="bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700"
                                                            >
                                                                Renew
                                                            </button>
                                                            <button
                                                                onClick={() => {
                                                                    setShowExpiredModal(false);
                                                                    navigate('/clients');
                                                                }}
                                                                className="text-blue-600 hover:text-blue-900"
                                                            >
                                                                View
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        <div className="p-6 border-t bg-gray-50">
                            <button
                                onClick={() => setShowExpiredModal(false)}
                                className="w-full bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
