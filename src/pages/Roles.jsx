import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Shield, Plus, MoreVertical, Edit, Trash2, Search, X, User, Phone, Save, AlertCircle, CheckCircle, Info } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const Roles = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [roles, setRoles] = useState([]);
    const [pages, setPages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedSubAdmin, setSelectedSubAdmin] = useState(null);
    const [phoneSearch, setPhoneSearch] = useState('');
    const [searchState, setSearchState] = useState('initial'); // initial, loading, found, notFound
    const [selectedRoleId, setSelectedRoleId] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [roleForm, setRoleForm] = useState({ name: '', description: '', pages: [] });

    useEffect(() => {
        loadRoles();
        loadPages();
        
        // Check for phone parameter in URL
        const phoneParam = searchParams.get('phone');
        if (phoneParam) {
            setPhoneSearch(phoneParam);
            setTimeout(() => {
                handleSearchSubAdmin(phoneParam);
            }, 300);
        }
    }, []);

    const loadRoles = async () => {
        try {
            const response = await api.get('/roles');
            setRoles(response.data?.data || []);
        } catch (error) {
            console.error('Error loading roles:', error);
            toast.error('Failed to load roles');
        } finally {
            setLoading(false);
        }
    };

    const loadPages = async () => {
        try {
            const response = await api.get('/pages');
            setPages(response.data?.data || []);
        } catch (error) {
            console.error('Error loading pages:', error);
            toast.error('Failed to load pages');
        }
    };

    const handleCreateRole = async () => {
        if (!roleForm.name.trim()) {
            toast.error('Role name is required');
            return;
        }

        try {
            await api.post('/roles', roleForm);
            toast.success('Role created successfully!');
            setShowCreateModal(false);
            setRoleForm({ name: '', description: '', pages: [] });
            loadRoles();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to create role');
        }
    };

    const handleEditRole = (role) => {
        setEditingRole(role);
        const selectedPageIds = role.pages ? role.pages.map(p => 
            typeof p === 'object' ? p._id.toString() : p.toString()
        ) : [];
        setRoleForm({
            name: role.name,
            description: role.description || '',
            pages: selectedPageIds
        });
        setShowEditModal(true);
    };

    const handleUpdateRole = async () => {
        if (!roleForm.name.trim()) {
            toast.error('Role name is required');
            return;
        }

        try {
            await api.put(`/roles/${editingRole._id}`, roleForm);
            toast.success('Role updated successfully!');
            setShowEditModal(false);
            setEditingRole(null);
            setRoleForm({ name: '', description: '', pages: [] });
            loadRoles();
            if (selectedSubAdmin) {
                handleSearchSubAdmin(selectedSubAdmin.phone);
            }
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update role');
        }
    };

    const handleDeleteRole = async (roleId, roleName) => {
        if (!window.confirm(`Are you sure you want to delete the role "${roleName}"? This action cannot be undone.`)) {
            return;
        }

        try {
            await api.delete(`/roles/${roleId}`);
            toast.success('Role deleted successfully!');
            loadRoles();
            if (selectedSubAdmin) {
                handleSearchSubAdmin(selectedSubAdmin.phone);
            }
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to delete role');
        }
    };

    const handleSearchSubAdmin = async (phone = null) => {
        const searchPhone = phone || phoneSearch.trim();
        if (!searchPhone) {
            toast.error('Please enter a phone number');
            return;
        }

        setSearchState('loading');
        try {
            const response = await api.get(`/admins/by-phone/${encodeURIComponent(searchPhone)}`);
            if (response.data?.data) {
                setSelectedSubAdmin(response.data.data);
                // Set the selected role ID from the SubAdmin's current role_id
                const currentRoleId = response.data.data.role_id ? 
                    (typeof response.data.data.role_id === 'object' ? response.data.data.role_id._id.toString() : response.data.data.role_id.toString()) : 
                    null;
                setSelectedRoleId(currentRoleId);
                setSearchState('found');
            } else {
                setSelectedSubAdmin(null);
                setSelectedRoleId(null);
                setSearchState('notFound');
            }
        } catch (error) {
            setSelectedSubAdmin(null);
            setSelectedRoleId(null);
            setSearchState('notFound');
            if (error.response?.status !== 404) {
                toast.error('Error searching for SubAdmin');
            }
        }
    };

    const handleSaveRoleAssignment = async () => {
        if (!selectedSubAdmin || selectedSubAdmin.role !== 1) {
            toast.error('Only SubAdmin users can have roles assigned');
            return;
        }

        try {
            await api.put(`/admins/${selectedSubAdmin._id}/permissions`, {
                role_id: selectedRoleId || null
            });
            toast.success('Role assigned successfully!');
            // Refresh SubAdmin data
            const response = await api.get(`/admins/by-phone/${encodeURIComponent(selectedSubAdmin.phone)}`);
            if (response.data?.data) {
                setSelectedSubAdmin(response.data.data);
                // Update selectedRoleId to match the new assignment
                const newRoleId = response.data.data.role_id ? 
                    (typeof response.data.data.role_id === 'object' ? response.data.data.role_id._id.toString() : response.data.data.role_id.toString()) : 
                    null;
                setSelectedRoleId(newRoleId);
            }
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to assign role');
        }
    };

    const handleClearSearch = () => {
        setPhoneSearch('');
        setSelectedSubAdmin(null);
        setSelectedRoleId(null);
        setSearchState('initial');
    };

    const togglePageSelection = (pageId, isMain = false) => {
        const pageIdStr = pageId.toString();
        setRoleForm(prev => {
            const newPages = [...prev.pages];
            const index = newPages.indexOf(pageIdStr);
            
            if (index > -1) {
                newPages.splice(index, 1);
                // If unchecking main page, also uncheck all children
                if (isMain) {
                    const mainPage = pages.find(p => p._id.toString() === pageIdStr);
                    if (mainPage) {
                        const children = pages.filter(p => 
                            p.type === 'Child' && 
                            (p.parent_id?._id?.toString() === pageIdStr || p.parent_id?.toString() === pageIdStr)
                        );
                        children.forEach(child => {
                            const childIndex = newPages.indexOf(child._id.toString());
                            if (childIndex > -1) {
                                newPages.splice(childIndex, 1);
                            }
                        });
                    }
                }
            } else {
                newPages.push(pageIdStr);
                // If checking main page, also check all children
                if (isMain) {
                    const mainPage = pages.find(p => p._id.toString() === pageIdStr);
                    if (mainPage) {
                        const children = pages.filter(p => 
                            p.type === 'Child' && 
                            (p.parent_id?._id?.toString() === pageIdStr || p.parent_id?.toString() === pageIdStr)
                        );
                        children.forEach(child => {
                            if (!newPages.includes(child._id.toString())) {
                                newPages.push(child._id.toString());
                            }
                        });
                    }
                }
            }
            return { ...prev, pages: newPages };
        });
    };

    const renderPagesCheckboxList = (selectedPageIds = []) => {
        const selectedSet = new Set(selectedPageIds.map(id => id.toString()));
        const mainPages = pages.filter(p => p.type === 'Main');
        const childPages = pages.filter(p => p.type === 'Child');
        
        // Build a map of parent_id to child pages
        const childrenByParent = {};
        childPages.forEach(child => {
            const parentId = child.parent_id ? 
                (typeof child.parent_id === 'object' ? child.parent_id._id.toString() : child.parent_id.toString()) : 
                null;
            if (parentId) {
                if (!childrenByParent[parentId]) {
                    childrenByParent[parentId] = [];
                }
                childrenByParent[parentId].push(child);
            }
        });

        return (
            <div className="space-y-2 max-h-72 overflow-y-auto border rounded-lg p-3">
                {mainPages.length === 0 ? (
                    <div className="text-center text-gray-500 py-3">No pages available</div>
                ) : (
                    mainPages.map(mainPage => {
                        const mainPageId = mainPage._id.toString();
                        const mainChildren = childrenByParent[mainPageId] || [];
                        
                        if (mainChildren.length === 0) return null;
                        
                        return (
                            <div key={mainPageId} className="border-b pb-2 mb-2">
                                <label className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                                    <input
                                        type="checkbox"
                                        checked={selectedSet.has(mainPageId)}
                                        onChange={() => togglePageSelection(mainPageId, true)}
                                        className="w-4 h-4 text-blue-600 rounded"
                                    />
                                    <span className="font-semibold flex items-center">
                                        <Shield size={16} className="mr-2 text-blue-500" />
                                        {mainPage.name}
                                    </span>
                                </label>
                                <div className="ml-6 mt-2 space-y-1">
                                    {mainChildren.map(child => {
                                        const childId = child._id.toString();
                                        return (
                                            <label key={childId} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedSet.has(childId)}
                                                    onChange={() => togglePageSelection(childId, false)}
                                                    className="w-4 h-4 text-blue-600 rounded"
                                                />
                                                <span className="flex items-center text-sm">
                                                    <Info size={14} className="mr-2 text-cyan-500" />
                                                    {child.name}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        );
    };

    const renderRoleAssignment = () => {
        if (!selectedSubAdmin || selectedSubAdmin.role !== 1) {
            return (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <div className="flex items-center">
                        <AlertCircle className="text-yellow-600 mr-2" size={20} />
                        <strong className="text-yellow-800">Only SubAdmin users can have roles assigned.</strong>
                    </div>
                </div>
            );
        }

        const currentRoleId = selectedSubAdmin.role_id ? 
            (typeof selectedSubAdmin.role_id === 'object' ? selectedSubAdmin.role_id._id.toString() : selectedSubAdmin.role_id.toString()) : 
            null;
        const activeRoles = roles.filter(r => r.active === 1);

        return (
            <div className="space-y-3">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Select Role</label>
                    <select
                        id="roleSelect"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        value={selectedRoleId || currentRoleId || ''}
                        onChange={(e) => setSelectedRoleId(e.target.value || null)}
                    >
                        <option value="">-- No Role Assigned --</option>
                        {activeRoles.map(role => (
                            <option key={role._id} value={role._id}>
                                {role.name}
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-2 flex items-center">
                        <Info size={14} className="mr-1" />
                        The Sub-Admin will only be able to access pages assigned to the selected role.
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleSaveRoleAssignment}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                    >
                        <Save size={18} />
                        Save Role Assignment
                    </button>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <div className="text-xs uppercase text-gray-500 font-semibold">Permissions</div>
                    <h4 className="text-2xl font-bold text-gray-900">Roles & Permissions</h4>
                    <p className="text-gray-600">Create roles, assign pages to roles, and assign roles to Sub-Admins.</p>
                </div>
            </div>

            <div className="space-y-6">
                {/* Role Management Section */}
                <div className="bg-white rounded-xl shadow-lg">
                    <div className="p-6 border-b border-gray-200 flex justify-between items-center">
                        <h5 className="font-bold text-lg flex items-center">
                            <Shield className="mr-2 text-blue-500" size={20} />
                            Role Management
                        </h5>
                        <button
                            onClick={() => {
                                setRoleForm({ name: '', description: '', pages: [] });
                                setShowCreateModal(true);
                            }}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
                        >
                            <Plus size={18} className="mr-2" />
                            Create Role
                        </button>
                    </div>
                    <div className="p-6">
                        {roles.length === 0 ? (
                            <div className="text-center text-gray-500 py-8">
                                <Shield size={48} className="mx-auto mb-2 opacity-50" />
                                <p>No roles created yet</p>
                                <small>Click "Create Role" to get started</small>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {roles.map(role => {
                                    const pageCount = role.pages ? role.pages.length : 0;
                                    return (
                                        <div key={role._id} className="border border-gray-200 rounded-lg p-4 hover:border-blue-500 hover:shadow-md transition-all">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex-1">
                                                    <h6 className="font-bold text-gray-900">{role.name}</h6>
                                                    {role.description && (
                                                        <small className="text-gray-500">{role.description}</small>
                                                    )}
                                                </div>
                                                <div className="relative group">
                                                    <button className="p-1 hover:bg-gray-100 rounded">
                                                        <MoreVertical size={18} />
                                                    </button>
                                                    <div className="absolute right-0 mt-1 w-32 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                                                        <button
                                                            onClick={() => handleEditRole(role)}
                                                            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center"
                                                        >
                                                            <Edit size={14} className="mr-2" />
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteRole(role._id, role.name)}
                                                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center"
                                                        >
                                                            <Trash2 size={14} className="mr-2" />
                                                            Delete
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="mt-2 flex gap-2">
                                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-semibold">
                                                    {pageCount} Page{pageCount !== 1 ? 's' : ''}
                                                </span>
                                                {role.active === 0 && (
                                                    <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs font-semibold">
                                                        Inactive
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Sub-Admin Role Assignment Section */}
                <div className="bg-white rounded-xl shadow-lg">
                    <div className="p-6 border-b border-gray-200">
                        <h5 className="font-bold text-lg flex items-center">
                            <User className="mr-2 text-blue-500" size={20} />
                            Assign Role to Sub-Admin
                        </h5>
                    </div>
                    <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Search Section */}
                            <div className="md:col-span-1">
                                <h6 className="font-semibold mb-3">Search SubAdmin</h6>
                                
                                <div className="mb-3">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
                                    <div className="flex gap-2">
                                        <div className="flex-1 relative">
                                            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Enter phone number..."
                                                value={phoneSearch}
                                                onChange={(e) => setPhoneSearch(e.target.value)}
                                                onKeyPress={(e) => e.key === 'Enter' && handleSearchSubAdmin()}
                                            />
                                        </div>
                                        <button
                                            onClick={() => handleSearchSubAdmin()}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
                                        >
                                            <Search size={18} />
                                        </button>
                                    </div>
                                </div>

                                {/* SubAdmin Info Display */}
                                {searchState === 'found' && selectedSubAdmin && (
                                    <div className="bg-gray-50 border rounded-lg p-3 mb-3">
                                        <div className="flex items-center mb-2">
                                            <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center mr-3">
                                                <User size={20} />
                                            </div>
                                            <div className="flex-1">
                                                <h6 className="font-bold">{selectedSubAdmin.name || selectedSubAdmin.username || 'N/A'}</h6>
                                                <small className="text-gray-500">{selectedSubAdmin.phone || 'N/A'}</small>
                                            </div>
                                        </div>
                                        <div className="mt-2">
                                            <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                                selectedSubAdmin.status === 1 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                            }`}>
                                                {selectedSubAdmin.status === 1 ? 'Active' : 'Inactive'}
                                            </span>
                                        </div>
                                        <button
                                            onClick={handleClearSearch}
                                            className="mt-2 w-full px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-100 flex items-center justify-center text-sm"
                                        >
                                            <X size={16} className="mr-1" />
                                            Clear Search
                                        </button>
                                    </div>
                                )}

                                {/* No Results Message */}
                                {searchState === 'notFound' && (
                                    <div className="text-center text-gray-500 py-4">
                                        <User size={48} className="mx-auto mb-2 opacity-50" />
                                        <p>No SubAdmin found</p>
                                        <small>Please check the phone number and try again</small>
                                    </div>
                                )}

                                {/* Initial State */}
                                {searchState === 'initial' && (
                                    <div className="text-center text-gray-500 py-4">
                                        <Search size={48} className="mx-auto mb-2 opacity-50" />
                                        <p>Enter a phone number to search</p>
                                    </div>
                                )}

                                {searchState === 'loading' && (
                                    <div className="text-center py-4">
                                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                                    </div>
                                )}
                            </div>

                            {/* Role Assignment Section */}
                            <div className="md:col-span-2">
                                <h6 className="font-semibold mb-3">Select Role</h6>
                                
                                {searchState === 'found' && selectedSubAdmin ? (
                                    renderRoleAssignment()
                                ) : (
                                    <div className="text-center text-gray-500 py-8">
                                        <Search size={48} className="mx-auto mb-2 opacity-50" />
                                        <p>Search for a SubAdmin to assign a role</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Create Role Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
                            <h5 className="text-xl font-bold">Create New Role</h5>
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X size={24} />
                            </button>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                                        Role Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                        placeholder="e.g., Engineering, Finance"
                                        value={roleForm.name}
                                        onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                                    <textarea
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                        rows={2}
                                        placeholder="Optional description"
                                        value={roleForm.description}
                                        onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Assign Pages</label>
                                    {renderPagesCheckboxList(roleForm.pages)}
                                </div>
                            </div>
                        </div>
                        <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateRole}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                                Create Role
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Role Modal */}
            {showEditModal && editingRole && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
                            <h5 className="text-xl font-bold">Edit Role</h5>
                            <button
                                onClick={() => {
                                    setShowEditModal(false);
                                    setEditingRole(null);
                                }}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X size={24} />
                            </button>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                                        Role Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                        value={roleForm.name}
                                        onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                                    <textarea
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                        rows={2}
                                        value={roleForm.description}
                                        onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Assign Pages</label>
                                    {renderPagesCheckboxList(roleForm.pages)}
                                </div>
                            </div>
                        </div>
                        <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setShowEditModal(false);
                                    setEditingRole(null);
                                }}
                                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleUpdateRole}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                                Update Role
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Roles;
