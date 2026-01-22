import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, X } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import Modal from '../components/common/Modal';
import Select from 'react-select';

const Pages = () => {
    const [pages, setPages] = useState([]);
    const [filteredPages, setFilteredPages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingPage, setEditingPage] = useState(null);
    const [filters, setFilters] = useState({
        search: '',
        type: '',
        status: ''
    });
    const [formData, setFormData] = useState({
        name: '',
        type: '',
        parent_id: '',
        url: '',
        icon: 'bi-circle',
        order: 0,
        active: true
    });

    useEffect(() => {
        loadPages();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [filters, pages]);

    const loadPages = async () => {
        setLoading(true);
        try {
            const response = await api.get('/pages');
            setPages(response.data?.data || []);
        } catch (error) {
            console.error('Error loading pages:', error);
            toast.error('Failed to load pages');
        } finally {
            setLoading(false);
        }
    };

    const applyFilters = () => {
        let filtered = [...pages];
        
        if (filters.search) {
            filtered = filtered.filter(p => 
                p.name.toLowerCase().includes(filters.search.toLowerCase())
            );
        }
        
        if (filters.type) {
            filtered = filtered.filter(p => p.type === filters.type);
        }
        
        if (filters.status !== '') {
            filtered = filtered.filter(p => p.active.toString() === filters.status);
        }
        
        setFilteredPages(filtered);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const data = {
                name: formData.name,
                type: formData.type,
                url: formData.url,
                icon: formData.icon || 'bi-circle',
                order: parseInt(formData.order) || 0,
                active: formData.active ? 1 : 0
            };

            if (formData.type === 'Child') {
                if (!formData.parent_id) {
                    toast.error('Please select a parent page for Child pages');
                    return;
                }
                data.parent_id = formData.parent_id;
            }

            if (editingPage) {
                await api.put(`/pages/${editingPage._id}`, data);
                toast.success('Page updated successfully');
            } else {
                await api.post('/pages', data);
                toast.success('Page created successfully');
            }

            setModalOpen(false);
            resetForm();
            loadPages();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to save page');
        }
    };

    const handleEdit = (page) => {
        setEditingPage(page);
        setFormData({
            name: page.name || '',
            type: page.type || '',
            parent_id: page.parent_id?._id || page.parent_id || '',
            url: page.url || '',
            icon: page.icon || 'bi-circle',
            order: page.order || 0,
            active: page.active === 1
        });
        setModalOpen(true);
    };

    const handleDelete = async (id) => {
        const page = pages.find(p => p._id === id);
        if (!window.confirm(`Are you sure you want to delete "${page?.name}"? This action cannot be undone.`)) {
            return;
        }

        try {
            await api.delete(`/pages/${id}`);
            toast.success('Page deleted successfully');
            loadPages();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to delete page');
        }
    };

    const resetForm = () => {
        setEditingPage(null);
        setFormData({
            name: '',
            type: '',
            parent_id: '',
            url: '',
            icon: 'bi-circle',
            order: 0,
            active: true
        });
    };

    const mainPages = pages.filter(p => p.type === 'Main' && p.active === 1);
    const parentOptions = mainPages.map(p => ({ value: p._id, label: p.name }));

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Pages Management</p>
                    <h1 className="text-2xl font-bold text-gray-900">Pages</h1>
                    <p className="text-gray-600 mt-1">Manage Main and Child pages for the navigation menu.</p>
                </div>
                <button
                    onClick={() => {
                        resetForm();
                        setModalOpen(true);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                    <Plus size={18} />
                    Add Page
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Search by Name</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="text"
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Search pages by name..."
                                value={filters.search}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Type</label>
                        <Select
                            options={[
                                { value: '', label: 'All' },
                                { value: 'Main', label: 'Main' },
                                { value: 'Child', label: 'Child' }
                            ]}
                            value={{ value: filters.type, label: filters.type || 'All' }}
                            onChange={(selected) => setFilters({ ...filters, type: selected.value })}
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Status</label>
                        <Select
                            options={[
                                { value: '', label: 'All' },
                                { value: '1', label: 'Active' },
                                { value: '0', label: 'Inactive' }
                            ]}
                            value={{ value: filters.status, label: filters.status === '1' ? 'Active' : filters.status === '0' ? 'Inactive' : 'All' }}
                            onChange={(selected) => setFilters({ ...filters, status: selected.value })}
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                    <div className="flex items-end">
                        <button
                            onClick={() => setFilters({ search: '', type: '', status: '' })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2"
                        >
                            <X size={18} />
                            Clear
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
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '60px' }}>#</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '100px' }}>Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Parent</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">URL</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '100px' }}>Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '80px' }}>Order</th>
                                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '150px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                                </tr>
                            ) : filteredPages.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="px-6 py-8 text-center text-gray-500">
                                        {pages.length === 0 ? 'No pages found. Create your first page!' : 'No pages match your filters.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredPages.map((page, index) => (
                                    <tr key={page._id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">{index + 1}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{page.name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${page.type === 'Main' ? 'bg-blue-100 text-blue-800' : 'bg-cyan-100 text-cyan-800'}`}>
                                                {page.type}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {page.parent_id?.name || (page.parent_id ? 'N/A' : '-')}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <code className="text-blue-600 text-sm">{page.url}</code>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${page.active === 1 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                                {page.active === 1 ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{page.order || 0}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                                            <button
                                                onClick={() => handleEdit(page)}
                                                className="text-blue-600 hover:text-blue-900 mr-3"
                                                title="Edit"
                                            >
                                                <Edit size={18} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(page._id)}
                                                className="text-red-600 hover:text-red-900"
                                                title="Delete"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Create/Edit Modal */}
            <Modal
                isOpen={modalOpen}
                onClose={() => {
                    setModalOpen(false);
                    resetForm();
                }}
                title={editingPage ? 'Edit Page' : 'Add Page'}
                size="lg"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setModalOpen(false);
                                resetForm();
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSubmit}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            {editingPage ? 'Update Page' : 'Save Page'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Page Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter page name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Page Type <span className="text-red-500">*</span>
                        </label>
                        <Select
                            options={[
                                { value: 'Main', label: 'Main' },
                                { value: 'Child', label: 'Child' }
                            ]}
                            value={{ value: formData.type, label: formData.type || 'Select Type' }}
                            onChange={(selected) => {
                                setFormData({
                                    ...formData,
                                    type: selected.value,
                                    parent_id: selected.value === 'Main' ? '' : formData.parent_id
                                });
                            }}
                            placeholder="Select Type"
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>

                    {formData.type === 'Child' && (
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Parent Page <span className="text-red-500">*</span>
                            </label>
                            <Select
                                options={parentOptions}
                                value={parentOptions.find(opt => opt.value === formData.parent_id) || null}
                                onChange={(selected) => setFormData({ ...formData, parent_id: selected ? selected.value : '' })}
                                placeholder="Select Parent Page"
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            URL <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="e.g., /dashboard, /settings/regions"
                            value={formData.url}
                            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                            required
                        />
                        <small className="text-gray-500 text-sm mt-1 block">Must start with /</small>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Icon <span className="text-gray-500">(Optional)</span>
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="e.g., bi-speedometer2, bi-gear"
                            value={formData.icon}
                            onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                        />
                        <small className="text-gray-500 text-sm mt-1 block">Bootstrap Icons class name (e.g., bi-speedometer2)</small>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Order</label>
                            <input
                                type="number"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                value={formData.order}
                                onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                                min="0"
                            />
                            <small className="text-gray-500 text-sm mt-1 block">Lower numbers appear first</small>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
                            <div className="flex items-center gap-2 mt-2">
                                <input
                                    type="checkbox"
                                    id="pageActive"
                                    checked={formData.active}
                                    onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <label htmlFor="pageActive" className="text-sm text-gray-700">
                                    {formData.active ? 'Active' : 'Inactive'}
                                </label>
                            </div>
                        </div>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default Pages;
