import { useState, useEffect } from 'react';
import api from '../api/axios';
import MembershipCard from '../components/MembershipCard';

const Clients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [error, setError] = useState(null);
  const [showCardModal, setShowCardModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  
  // Search and filters
  const [search, setSearch] = useState('');
  const [sexFilter, setSexFilter] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [perPage] = useState(10);

  // Form data
  const [formData, setFormData] = useState({
    full_name: '',
    sex: 'male',
    phone: '',
    address: '',
    sport_type: 'karate',
    membership_duration_months: 1,
    status: 'active',
  });
  const [photoFile, setPhotoFile] = useState(null);

  useEffect(() => {
    fetchClients();
  }, [search, sexFilter, sportFilter, statusFilter, currentPage]);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: perPage,
        search: search || undefined,
        sex: sexFilter || undefined,
        sport_type: sportFilter || undefined,
        status: statusFilter || undefined,
      };
      
      const response = await api.get('/clients', { params });
      setClients(response.data.data.clients);
      setTotalPages(response.data.data.pagination.last_page);
      setError(null);
    } catch (err) {
      console.error('Error fetching clients:', err);
      setError('Failed to load clients');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = new FormData();
      Object.keys(formData).forEach(key => {
        data.append(key, formData[key]);
      });
      
      if (photoFile) {
        data.append('photo', photoFile);
      }

      let createdClient;

      if (editingClient) {
        await api.post(`/clients/${editingClient.id}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' },
          params: { _method: 'PUT' }
        });
      } else {
        const response = await api.post('/clients', data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        createdClient = response.data.data;
      }

      setShowModal(false);
      resetForm();
      fetchClients();

      // Show card for new client
      if (createdClient) {
        setSelectedClient(createdClient);
        setShowCardModal(true);
      }
    } catch (err) {
      console.error('Error saving client:', err);
      alert(err.response?.data?.message || 'Failed to save client');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (client) => {
    setEditingClient(client);
    setFormData({
      full_name: client.full_name,
      sex: client.sex,
      phone: client.phone,
      address: client.address || '',
      sport_type: client.sport_type,
      membership_duration_months: client.membership_duration_months,
      status: client.status,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this client?')) return;
    
    try {
      await api.delete(`/clients/${id}`);
      fetchClients();
    } catch (err) {
      console.error('Error deleting client:', err);
      alert('Failed to delete client');
    }
  };

  const handleRenew = async (client) => {
    const months = prompt('Enter membership duration (months):', '3');
    if (!months) return;

    try {
      await api.post(`/clients/${client.id}/renew`, {
        membership_duration_months: parseInt(months)
      });
      fetchClients();
      alert('Membership renewed successfully!');
    } catch (err) {
      console.error('Error renewing membership:', err);
      alert('Failed to renew membership');
    }
  };

  const resetForm = () => {
    setFormData({
      full_name: '',
      sex: 'male',
      phone: '',
      address: '',
      sport_type: 'karate',
      membership_duration_months: 1,
      status: 'active',
    });
    setPhotoFile(null);
    setEditingClient(null);
  };

  const clearFilters = () => {
    setSearch('');
    setSexFilter('');
    setSportFilter('');
    setStatusFilter('');
    setCurrentPage(1);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Clients</h1>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          + Add Client
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <input
            type="text"
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2 border rounded-lg"
          />
          
          <select
            value={sexFilter}
            onChange={(e) => setSexFilter(e.target.value)}
            className="px-4 py-2 border rounded-lg"
          >
            <option value="">All Genders</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>

          <select
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="px-4 py-2 border rounded-lg"
          >
            <option value="">All Sports</option>
            <option value="karate">Karate</option>
            <option value="kickboxing">Kickboxing</option>
            <option value="both">Both</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border rounded-lg"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            onClick={clearFilters}
            className="bg-gray-200 px-4 py-2 rounded-lg hover:bg-gray-300"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded mb-4">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      )}

      {/* Clients Table */}
      {!loading && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Photo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sport</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Membership</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created By</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {clients.map((client) => (
                <tr key={client.id}>
                  <td className="px-6 py-4">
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
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{client.full_name}</div>
                    <div className="text-sm text-gray-500">{client.sex}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{client.phone}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{client.sport_type}</td>
                  <td className="px-6 py-4 text-sm">
                    <div>{client.membership_end_date}</div>
                    <div className={`text-xs ${client.is_expired ? 'text-red-600' : 'text-green-600'}`}>
                      {client.is_expired ? 'Expired' : `${client.days_remaining} days left`}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {client.created_by ? (
                      <div>
                        <div className="text-sm font-medium text-gray-900">{client.created_by.name}</div>
                        <div className="text-xs text-gray-500">{client.created_by.role}</div>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">N/A</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      client.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {client.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm space-x-2">
                    <button
                      onClick={() => {
                        setSelectedClient(client);
                        setShowCardModal(true);
                      }}
                      className="text-purple-600 hover:text-purple-900"
                      title="Generate Membership Card"
                    >
                      🎫 Card
                    </button>
                    <button
                      onClick={() => handleEdit(client)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleRenew(client)}
                      className="text-green-600 hover:text-green-900"
                    >
                      Renew
                    </button>
                    <button
                      onClick={() => handleDelete(client.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="bg-gray-50 px-6 py-4 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Page {currentPage} of {totalPages}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 border rounded disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 border rounded disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-4">
                {editingClient ? 'Edit Client' : 'Add New Client'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Full Name *</label>
                    <input
                      type="text"
                      value={formData.full_name}
                      onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Sex *</label>
                    <select
                      value={formData.sex}
                      onChange={(e) => setFormData({...formData, sex: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Phone *</label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Sport Type *</label>
                    <select
                      value={formData.sport_type}
                      onChange={(e) => setFormData({...formData, sport_type: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                    >
                      <option value="karate">Karate</option>
                      <option value="kickboxing">Kickboxing</option>
                      <option value="both">Both</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Duration (Months) *</label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={formData.membership_duration_months}
                      onChange={(e) => setFormData({...formData, membership_duration_months: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({...formData, status: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Address</label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    className="w-full px-4 py-2 border rounded-lg"
                    rows="2"
                  ></textarea>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPhotoFile(e.target.files[0])}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>

                <div className="flex justify-end space-x-4 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      resetForm();
                    }}
                    className="px-6 py-2 border rounded-lg hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : (editingClient ? 'Update' : 'Create')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Membership Card Modal */}
      {showCardModal && selectedClient && (
        <MembershipCard
          client={selectedClient}
          onClose={() => setShowCardModal(false)}
        />
      )}
    </div>
  );
};

export default Clients;
