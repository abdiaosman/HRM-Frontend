import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit, Shield, Key, Search, X, Eye, EyeOff } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import Select from 'react-select';

const Admins = () => {
    const navigate = useNavigate();
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        role: '',
        status: ''
    });
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        recordsPerPage: 100
    });
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [resetPasswordModalOpen, setResetPasswordModalOpen] = useState(false);
    const [selectedAdmin, setSelectedAdmin] = useState(null);
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [searchedEmployee, setSearchedEmployee] = useState(null);
    const [adminExists, setAdminExists] = useState(false);
    const [formData, setFormData] = useState({
        phone: '',
        password: '',
        role: '',
        name: ''
    });
    const [resetPasswordData, setResetPasswordData] = useState({
        newPassword: '',
        confirmPassword: '',
        showPassword: false,
        showConfirmPassword: false
    });

    useEffect(() => {
        loadAdmins(1);
    }, [filters]);

    const loadAdmins = async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.role !== '') params.append('role', filters.role);
            if (filters.status !== '') params.append('status', filters.status);
            params.append('page', page);
            params.append('limit', pagination.recordsPerPage);

            const response = await api.get(`/admins?${params.toString()}`);
            setAdmins(response.data?.data || []);
            if (response.data?.pagination) {
                setPagination(response.data.pagination);
            }
        } catch (error) {
            console.error('Error loading admins:', error);
            toast.error('Failed to load admins');
        } finally {
            setLoading(false);
        }
    };

    const searchEmployee = async () => {
        if (!employeeSearch.trim()) {
            toast.error('Please enter a phone number');
            return;
        }

        try {
            const response = await api.get(`/employees/by-phone/${encodeURIComponent(employeeSearch.trim())}`);
            const employee = response.data?.data;
            
            if (employee) {
                // Check if admin already exists
                try {
                    const adminCheck = await api.get(`/admins/by-employee/${employee._id}`);
                    if (adminCheck.data?.data) {
                        setAdminExists(true);
                        setSearchedEmployee(null);
                        toast.error('This employee is already registered as an Admin/SubAdmin');
                        return;
                    }
                } catch (err) {
                    // Admin doesn't exist, continue
                }

                setSearchedEmployee(employee);
                setAdminExists(false);
                setFormData({
                    ...formData,
                    phone: employee.phone,
                    name: employee.name
                });
            } else {
                setSearchedEmployee(null);
                setAdminExists(false);
                toast.error('Employee not found');
            }
        } catch (error) {
            console.error('Error searching employee:', error);
            setSearchedEmployee(null);
            setAdminExists(false);
            toast.error('Employee not found');
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        
        if (!searchedEmployee) {
            toast.error('Please search and select an employee first');
            return;
        }

        if (!formData.password || formData.password.length < 6) {
            toast.error('Password must be at least 6 characters long');
            return;
        }

        if (!formData.role) {
            toast.error('Please select a role');
            return;
        }

        try {
            const roleNum = formData.role === 'admin' ? 0 : 1;
            await api.post('/admins', {
                username: formData.phone,
                phone: formData.phone,
                password: formData.password,
                role: roleNum,
                employee_id: searchedEmployee._id,
                name: formData.name || searchedEmployee.name
            });
            
            toast.success('Admin created successfully');
            setCreateModalOpen(false);
            resetCreateForm();
            loadAdmins(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to create admin');
        }
    };

    const handleEdit = async (e) => {
        e.preventDefault();
        try {
            const roleNum = formData.role === 'admin' ? 0 : 1;
            const updateData = {
                name: formData.name,
                username: formData.phone,
                phone: formData.phone,
                role: roleNum,
                status: 1
            };

            if (formData.password && formData.password.trim()) {
                if (formData.password.length < 6) {
                    toast.error('Password must be at least 6 characters long');
                    return;
                }
                updateData.password = formData.password;
            }

            await api.put(`/admins/${selectedAdmin._id}`, updateData);
            toast.success('Admin updated successfully');
            setEditModalOpen(false);
            setSelectedAdmin(null);
            resetEditForm();
            loadAdmins(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update admin');
        }
    };

    const openEditModal = (admin) => {
        setSelectedAdmin(admin);
        setFormData({
            phone: admin.phone || admin.username || '',
            password: '',
            role: admin.role === 0 ? 'admin' : 'subadmin',
            name: admin.name || ''
        });
        setEditModalOpen(true);
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        
        if (resetPasswordData.newPassword.length < 6) {
            toast.error('Password must be at least 6 characters long');
            return;
        }

        if (resetPasswordData.newPassword !== resetPasswordData.confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        try {
            await api.post(`/admins/${selectedAdmin._id}/reset-password`, {
                newPassword: resetPasswordData.newPassword
            });
            toast.success('Password reset successfully');
            setResetPasswordModalOpen(false);
            setSelectedAdmin(null);
            setResetPasswordData({
                newPassword: '',
                confirmPassword: '',
                showPassword: false,
                showConfirmPassword: false
            });
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to reset password');
        }
    };

    const openResetPasswordModal = (admin) => {
        setSelectedAdmin(admin);
        setResetPasswordModalOpen(true);
    };

    const grantPermissions = (phone) => {
        navigate(`/roles?phone=${encodeURIComponent(phone)}`);
    };

    const resetCreateForm = () => {
        setEmployeeSearch('');
        setSearchedEmployee(null);
        setAdminExists(false);
        setFormData({
            phone: '',
            password: '',
            role: '',
            name: ''
        });
    };

    const resetEditForm = () => {
        setFormData({
            phone: '',
            password: '',
            role: '',
            name: ''
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Admins</p>
                    <h1 className="text-2xl font-bold text-gray-900">Admin & Subadmin</h1>
                    <p className="text-gray-600 mt-1">Create admins and subadmins, reset password, toggle status.</p>
                </div>
                <button
                    onClick={() => {
                        resetCreateForm();
                        setCreateModalOpen(true);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                    <Plus size={18} />
                    Create Admin
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Role</label>
                        <Select
                            options={[
                                { value: '', label: 'All' },
                                { value: '0', label: 'Admin' },
                                { value: '1', label: 'SubAdmin' }
                            ]}
                            value={{ value: filters.role, label: filters.role === '0' ? 'Admin' : filters.role === '1' ? 'SubAdmin' : 'All' }}
                            onChange={(selected) => setFilters({ ...filters, role: selected.value })}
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
                            onClick={() => setFilters({ role: '', status: '' })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2"
                        >
                            <X size={18} />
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
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username/Phone</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                                </tr>
                            ) : admins.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">No admins found. Click "Create Admin" to add one.</td>
                                </tr>
                            ) : (
                                admins.map((admin) => (
                                    <tr key={admin._id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{admin.name || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {admin.username || ''}{admin.phone ? (admin.username ? ' / ' : '') + admin.phone : ''}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">
                                            {admin.role === 0 ? 'Admin' : 'Subadmin'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${admin.status === 1 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                                {admin.status === 1 ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex justify-end gap-2">
                                                {admin.role === 1 && (
                                                    <button
                                                        onClick={() => grantPermissions(admin.phone || admin.username)}
                                                        className="px-3 py-1 border border-green-600 text-green-600 rounded-lg hover:bg-green-50 flex items-center gap-1 text-xs"
                                                        title="Grant Permissions"
                                                    >
                                                        <Shield size={14} />
                                                        Grant Permissions
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => openResetPasswordModal(admin)}
                                                    className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-1 text-xs"
                                                    title="Reset Password"
                                                >
                                                    <Key size={14} />
                                                    Reset password
                                                </button>
                                                <button
                                                    onClick={() => openEditModal(admin)}
                                                    className="px-3 py-1 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 flex items-center gap-1 text-xs"
                                                    title="Edit"
                                                >
                                                    <Edit size={14} />
                                                    Edit
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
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
                        onPageChange={loadAdmins}
                    />
                )}
            </div>

            {/* Create Modal */}
            <Modal
                isOpen={createModalOpen}
                onClose={() => {
                    setCreateModalOpen(false);
                    resetCreateForm();
                }}
                title="Create Admin"
                size="lg"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setCreateModalOpen(false);
                                resetCreateForm();
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleCreate}
                            disabled={!searchedEmployee}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Save Admin
                        </button>
                    </>
                }
            >
                <form onSubmit={handleCreate} className="space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                        <p className="text-sm text-blue-800">
                            <strong>Note:</strong> Only employees registered in the system can be created as Admin or SubAdmin.
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Search Employee by Phone Number <span className="text-red-500">*</span>
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Enter employee phone number..."
                                value={employeeSearch}
                                onChange={(e) => setEmployeeSearch(e.target.value)}
                            />
                            <button
                                type="button"
                                onClick={searchEmployee}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                            >
                                <Search size={18} />
                                Search
                            </button>
                        </div>
                        <small className="text-gray-500 text-sm mt-1 block">Enter the phone number of an existing employee</small>
                    </div>

                    {adminExists && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <p className="text-sm text-red-800">
                                <strong>Admin Already Exists:</strong> This employee is already registered as an Admin/SubAdmin.
                            </p>
                        </div>
                    )}

                    {searchedEmployee && (
                        <>
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
                                <div className="flex justify-between items-start mb-3">
                                    <h6 className="font-semibold">Employee Information</h6>
                                    <button
                                        type="button"
                                        onClick={resetCreateForm}
                                        className="text-sm text-gray-600 hover:text-gray-800"
                                    >
                                        Change Employee
                                    </button>
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-sm">
                                    <div>
                                        <span className="text-gray-600">Name:</span>
                                        <span className="ml-2 font-medium">{searchedEmployee.name || 'N/A'}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-600">Phone:</span>
                                        <span className="ml-2 font-medium">{searchedEmployee.phone || 'N/A'}</span>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Phone Number <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed"
                                    value={formData.phone}
                                    readOnly
                                />
                                <small className="text-gray-500 text-sm mt-1 block">Phone number will be used for login</small>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Password <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="Enter password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    minLength={6}
                                    required
                                />
                                <small className="text-gray-500 text-sm mt-1 block">Password must be at least 6 characters long</small>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Role <span className="text-red-500">*</span>
                                </label>
                                <Select
                                    options={[
                                        { value: 'admin', label: 'Admin' },
                                        { value: 'subadmin', label: 'Subadmin' }
                                    ]}
                                    value={{ value: formData.role, label: formData.role === 'admin' ? 'Admin' : formData.role === 'subadmin' ? 'Subadmin' : 'Select Role' }}
                                    onChange={(selected) => setFormData({ ...formData, role: selected.value })}
                                    placeholder="Select Role"
                                    className="react-select-container"
                                    classNamePrefix="react-select"
                                />
                            </div>
                        </>
                    )}
                </form>
            </Modal>

            {/* Edit Modal */}
            <Modal
                isOpen={editModalOpen}
                onClose={() => {
                    setEditModalOpen(false);
                    setSelectedAdmin(null);
                    resetEditForm();
                }}
                title="Edit Admin"
                size="lg"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setEditModalOpen(false);
                                setSelectedAdmin(null);
                                resetEditForm();
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleEdit}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            Update Admin
                        </button>
                    </>
                }
            >
                <form onSubmit={handleEdit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Phone Number <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed"
                            value={formData.phone}
                            readOnly
                        />
                        <small className="text-gray-500 text-sm mt-1 block">Phone number is used for login</small>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Role <span className="text-red-500">*</span>
                        </label>
                        <Select
                            options={[
                                { value: 'admin', label: 'Admin' },
                                { value: 'subadmin', label: 'Subadmin' }
                            ]}
                            value={{ value: formData.role, label: formData.role === 'admin' ? 'Admin' : 'Subadmin' }}
                            onChange={(selected) => setFormData({ ...formData, role: selected.value })}
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Password <span className="text-gray-500">(Leave blank to keep current password)</span>
                        </label>
                        <input
                            type="password"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter new password (optional)"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            minLength={6}
                        />
                        <small className="text-gray-500 text-sm mt-1 block">Leave blank to keep current password. Minimum 6 characters if changing.</small>
                    </div>
                </form>
            </Modal>

            {/* Reset Password Modal */}
            <Modal
                isOpen={resetPasswordModalOpen}
                onClose={() => {
                    setResetPasswordModalOpen(false);
                    setSelectedAdmin(null);
                    setResetPasswordData({
                        newPassword: '',
                        confirmPassword: '',
                        showPassword: false,
                        showConfirmPassword: false
                    });
                }}
                title="Reset Password"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setResetPasswordModalOpen(false);
                                setSelectedAdmin(null);
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleResetPassword}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            Reset Password
                        </button>
                    </>
                }
            >
                <form onSubmit={handleResetPassword} className="space-y-4">
                    <p className="text-gray-600">
                        Reset password for admin: <strong>{selectedAdmin?.name || selectedAdmin?.username}</strong>
                    </p>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            New Password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <input
                                type={resetPasswordData.showPassword ? 'text' : 'password'}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 pr-10"
                                placeholder="Enter new password"
                                value={resetPasswordData.newPassword}
                                onChange={(e) => setResetPasswordData({ ...resetPasswordData, newPassword: e.target.value })}
                                minLength={6}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setResetPasswordData({ ...resetPasswordData, showPassword: !resetPasswordData.showPassword })}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                                {resetPasswordData.showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                        <small className="text-gray-500 text-sm mt-1 block">Password must be at least 6 characters long</small>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Confirm Password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <input
                                type={resetPasswordData.showConfirmPassword ? 'text' : 'password'}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 pr-10"
                                placeholder="Confirm new password"
                                value={resetPasswordData.confirmPassword}
                                onChange={(e) => setResetPasswordData({ ...resetPasswordData, confirmPassword: e.target.value })}
                                minLength={6}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setResetPasswordData({ ...resetPasswordData, showConfirmPassword: !resetPasswordData.showConfirmPassword })}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                                {resetPasswordData.showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default Admins;
