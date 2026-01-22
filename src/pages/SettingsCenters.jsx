import { useState, useEffect } from 'react';
import { Plus, Search, Edit } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import Select from 'react-select';

const SettingsCenters = () => {
    const [centers, setCenters] = useState([]);
    const [zones, setZones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [zoneFilter, setZoneFilter] = useState('');
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        recordsPerPage: 100
    });
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCenter, setEditingCenter] = useState(null);
    const [formData, setFormData] = useState({ name: '', zone_id: '', status: true });

    useEffect(() => {
        loadZones();
        loadCenters(1);
    }, []);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            loadCenters(1);
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, zoneFilter]);

    const loadZones = async () => {
        try {
            const response = await api.get('/settings/zones?status=1&limit=1000');
            setZones(response.data?.data || []);
        } catch (error) {
            console.error('Error loading zones:', error);
        }
    };

    const loadCenters = async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (searchTerm) params.append('search', searchTerm);
            if (zoneFilter) params.append('zone_id', zoneFilter);
            params.append('page', page);
            params.append('limit', pagination.recordsPerPage);

            const response = await api.get(`/settings/centers?${params.toString()}`);
            setCenters(response.data?.data || []);
            if (response.data?.pagination) {
                setPagination(response.data.pagination);
            }
        } catch (error) {
            console.error('Error loading centers:', error);
            toast.error('Failed to load centers');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!formData.name || !formData.zone_id) {
            toast.error('Name and Zone are required');
            return;
        }
        try {
            if (editingCenter) {
                await api.put(`/settings/centers/${editingCenter._id}`, {
                    name: formData.name,
                    zone_id: formData.zone_id,
                    status: formData.status ? 1 : 0
                });
                toast.success('Center updated successfully');
            } else {
                await api.post('/settings/centers', {
                    name: formData.name,
                    zone_id: formData.zone_id,
                    status: formData.status ? 1 : 0
                });
                toast.success('Center created successfully');
            }
            setModalOpen(false);
            setEditingCenter(null);
            setFormData({ name: '', zone_id: '', status: true });
            loadCenters(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to save center');
        }
    };

    const openEditModal = (center) => {
        setEditingCenter(center);
        setFormData({
            name: center.name,
            zone_id: center.zone_id?._id || center.zone_id || '',
            status: center.status === 1
        });
        setModalOpen(true);
    };

    const clearFilters = () => {
        setSearchTerm('');
        setZoneFilter('');
        loadCenters(1);
    };

    const zoneOptions = zones.map(z => ({ value: z._id, label: z.name }));

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Settings</p>
                    <h1 className="text-2xl font-bold text-gray-900">Centers</h1>
                    <p className="text-gray-600 mt-1">Manage centers and their associated zones.</p>
                </div>
                <button
                    onClick={() => {
                        setEditingCenter(null);
                        setFormData({ name: '', zone_id: '', status: true });
                        setModalOpen(true);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                    <Plus size={20} />
                    Add Center
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-4">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Search by Name</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Enter center name..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="md:col-span-4">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Zone</label>
                        <Select
                            options={zoneOptions}
                            value={zoneOptions.find(opt => opt.value === zoneFilter) || null}
                            onChange={(selected) => setZoneFilter(selected ? selected.value : '')}
                            placeholder="All Zones"
                            isClearable
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                    <div className="md:col-span-4 flex items-end">
                        <button
                            onClick={clearFilters}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2"
                        >
                            Clear Filters
                        </button>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-16">#</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Zone</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">Status</th>
                                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-32">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                                </tr>
                            ) : centers.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                        No centers found. Click "Add Center" to create one.
                                    </td>
                                </tr>
                            ) : (
                                centers.map((center, index) => {
                                    const startIndex = (pagination.currentPage - 1) * pagination.recordsPerPage;
                                    return (
                                        <tr key={center._id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {startIndex + index + 1}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{center.name}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {center.zone_id?.name || 'N/A'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span
                                                    className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                                        center.status === 1
                                                            ? 'bg-green-100 text-green-800'
                                                            : 'bg-gray-100 text-gray-800'
                                                    }`}
                                                >
                                                    {center.status === 1 ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <button
                                                    onClick={() => openEditModal(center)}
                                                    className="text-blue-600 hover:text-blue-900"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
                {pagination.totalPages > 1 && (
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalPages={pagination.totalPages}
                        totalRecords={pagination.totalRecords}
                        recordsPerPage={pagination.recordsPerPage}
                        onPageChange={loadCenters}
                    />
                )}
            </div>

            {/* Modal */}
            <Modal
                isOpen={modalOpen}
                onClose={() => {
                    setModalOpen(false);
                    setEditingCenter(null);
                    setFormData({ name: '', zone_id: '', status: true });
                }}
                title={editingCenter ? 'Edit Center' : 'Add Center'}
                footer={
                    <>
                        <button
                            onClick={() => {
                                setModalOpen(false);
                                setEditingCenter(null);
                                setFormData({ name: '', zone_id: '', status: true });
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            {editingCenter ? 'Update Center' : 'Save Center'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave} className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter center name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Zone <span className="text-red-500">*</span>
                        </label>
                        <Select
                            options={zoneOptions}
                            value={zoneOptions.find(opt => opt.value === formData.zone_id) || null}
                            onChange={(selected) => setFormData({ ...formData, zone_id: selected ? selected.value : '' })}
                            placeholder="Select Zone"
                            isClearable
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id="centerStatus"
                                className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                checked={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.checked })}
                            />
                            <label htmlFor="centerStatus" className="ml-2 text-sm text-gray-700">
                                {formData.status ? 'Active' : 'Inactive'}
                            </label>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Toggle to set status: Active or Inactive</p>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default SettingsCenters;
