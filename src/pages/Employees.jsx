import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Upload, Download, Edit, Eye, X } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import Select from 'react-select';
import * as XLSX from 'xlsx';
import { useAuth } from '../contexts/AuthContext';

const Employees = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        search: '',
        region_id: '',
        zone_id: '',
        center_id: '',
        department_id: '',
        section_id: ''
    });
    const [regions, setRegions] = useState([]);
    const [zones, setZones] = useState([]);
    const [centers, setCenters] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [sections, setSections] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        recordsPerPage: 20
    });
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        region_id: '',
        zone_id: '',
        center_id: '',
        department_id: '',
        section_id: '',
        accountNo: '',
        gender: ''
    });
    const [hasFeature, setHasFeature] = useState({
        upload_excel: false,
        filter_region: false,
        filter_zone: false,
        filter_center: false,
        filter_department: false,
        filter_section: false
    });

    useEffect(() => {
        loadInitialData();
        checkFeatures();
    }, []);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            loadEmployees(1);
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [filters]);

    const checkFeatures = async () => {
        try {
            // Check current page permissions
            const response = await api.get('/auth/me');
            const isAdmin = response.data?.user?.role === 'admin' || response.data?.user?.role === 0;
            
            // For now, set features based on admin status
            // In production, this should come from page permissions API
            setHasFeature({
                upload_excel: isAdmin,
                filter_region: isAdmin,
                filter_zone: isAdmin,
                filter_center: isAdmin,
                filter_department: isAdmin,
                filter_section: isAdmin
            });
        } catch (error) {
            console.error('Error checking features:', error);
        }
    };

    const loadInitialData = async () => {
        try {
            const [regionsRes, zonesRes, centersRes, departmentsRes, sectionsRes] = await Promise.all([
                api.get('/settings/regions?status=1&limit=1000'),
                api.get('/settings/zones?status=1&limit=1000'),
                api.get('/settings/centers?status=1&limit=1000'),
                api.get('/settings/departments?status=1&limit=1000'),
                api.get('/settings/sections?status=1&limit=1000')
            ]);

            setRegions(regionsRes.data?.data || []);
            setZones(zonesRes.data?.data || []);
            setCenters(centersRes.data?.data || []);
            setDepartments(departmentsRes.data?.data || []);
            setSections(sectionsRes.data?.data || []);
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    };

    const loadEmployees = async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.search) params.append('search', filters.search);
            if (filters.region_id) params.append('region_id', filters.region_id);
            if (filters.zone_id) params.append('zone_id', filters.zone_id);
            if (filters.center_id) params.append('center_id', filters.center_id);
            if (filters.department_id) params.append('department_id', filters.department_id);
            if (filters.section_id) params.append('section_id', filters.section_id);
            params.append('page', page);
            params.append('limit', pagination.recordsPerPage);

            const response = await api.get(`/employees?${params.toString()}`);
            setEmployees(response.data?.data || []);
            if (response.data?.pagination) {
                setPagination(response.data.pagination);
            }
        } catch (error) {
            console.error('Error loading employees:', error);
            toast.error('Failed to load employees');
        } finally {
            setLoading(false);
        }
    };

    const clearFilters = () => {
        setFilters({
            search: '',
            region_id: '',
            zone_id: '',
            center_id: '',
            department_id: '',
            section_id: ''
        });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/employees/${selectedEmployee._id}`, {
                name: formData.name,
                phone: formData.phone,
                zone_id: formData.zone_id,
                center_id: formData.center_id,
                department_id: formData.department_id,
                section_id: formData.section_id,
                accountNo: formData.accountNo,
                gender: formData.gender,
                active: true
            });
            toast.success('Employee updated successfully');
            setEditModalOpen(false);
            setSelectedEmployee(null);
            loadEmployees(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update employee');
        }
    };

    const openEditModal = async (employee) => {
        try {
            const response = await api.get(`/employees/${employee._id}`);
            const emp = response.data?.data;
            setSelectedEmployee(emp);
            setFormData({
                name: emp.name || '',
                phone: emp.phone || '',
                region_id: emp.zone_id?.region_id?._id || emp.zone_id?.region_id || '',
                zone_id: emp.zone_id?._id || emp.zone_id || '',
                center_id: emp.center_id?._id || emp.center_id || '',
                department_id: emp.department_id?._id || emp.department_id || '',
                section_id: emp.section_id?._id || emp.section_id || '',
                accountNo: emp.accountNo || '',
                gender: emp.gender || ''
            });
            setEditModalOpen(true);
        } catch (error) {
            toast.error('Failed to load employee data');
        }
    };

    const openViewModal = (employee) => {
        setSelectedEmployee(employee);
        setViewModalOpen(true);
    };

    const exportToExcel = async () => {
        try {
            toast.loading('Preparing export...');
            
            const params = new URLSearchParams();
            if (filters.search) params.append('search', filters.search);
            if (filters.region_id) params.append('region_id', filters.region_id);
            if (filters.zone_id) params.append('zone_id', filters.zone_id);
            if (filters.center_id) params.append('center_id', filters.center_id);
            if (filters.department_id) params.append('department_id', filters.department_id);
            if (filters.section_id) params.append('section_id', filters.section_id);
            params.append('limit', '10000');
            params.append('page', '1');

            const response = await api.get(`/employees?${params.toString()}`);
            const employeesData = response.data?.data || [];

            if (employeesData.length === 0) {
                toast.error('No employees found to export');
                return;
            }

            const excelData = employeesData.map(emp => ({
                'Employee Name': emp.name || '',
                'Mobile No': emp.phone || '',
                'Region': emp.zone_id?.region_id?.name || '',
                'Zone': emp.zone_id?.name || '',
                'Center': emp.center_id?.name || '',
                'Department': emp.department_id?.name || '',
                'Section': emp.section_id?.name || '',
                'Gender': emp.gender || '',
                'Account No': emp.accountNo || '',
                'Active': emp.active !== false ? 'Yes' : 'No'
            }));

            const worksheet = XLSX.utils.json_to_sheet(excelData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Employees');

            const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
            const filename = `employees_export_${timestamp}.xlsx`;
            XLSX.writeFile(workbook, filename);

            toast.success(`Exported ${employeesData.length} employee(s) to Excel`);
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            toast.error('Error exporting employees: ' + (error.message || 'Unknown error'));
        }
    };

    const getFilteredZones = () => {
        if (!filters.region_id) return zones;
        return zones.filter(z => {
            const zRegionId = z.region_id?._id || z.region_id;
            return zRegionId && zRegionId.toString() === filters.region_id.toString();
        });
    };

    const getFilteredCenters = () => {
        if (!filters.zone_id) return centers;
        return centers.filter(c => {
            const cZoneId = c.zone_id?._id || c.zone_id;
            return cZoneId && cZoneId.toString() === filters.zone_id.toString();
        });
    };

    const regionOptions = regions.map(r => ({ value: r._id, label: r.name }));
    const zoneOptions = getFilteredZones().map(z => ({ value: z._id, label: z.name }));
    const centerOptions = getFilteredCenters().map(c => ({ value: c._id, label: c.name }));
    const departmentOptions = departments.map(d => ({ value: d._id, label: d.name }));
    const sectionOptions = sections.map(s => ({ value: s._id, label: s.name }));

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <p className="text-xs text-gray-500 uppercase font-semibold">Employees</p>
                    <h1 className="text-2xl font-bold text-gray-900">Employees List</h1>
                    <p className="text-gray-600 mt-1">Search and filter by center, zone, department, section, gender.</p>
                </div>
                {hasFeature.upload_excel && (
                    <div className="flex gap-2">
                        <button
                            onClick={() => navigate('/employees/upload-excel')}
                            className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 flex items-center gap-2"
                        >
                            <Upload size={18} />
                            Upload Excel
                        </button>
                        <button
                            onClick={exportToExcel}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                        >
                            <Download size={18} />
                            Export Excel
                        </button>
                    </div>
                )}
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Search by name or phone</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="text"
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Enter name or phone"
                                value={filters.search}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            />
                        </div>
                    </div>
                    {hasFeature.filter_region && (
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Region</label>
                            <Select
                                options={regionOptions}
                                value={regionOptions.find(opt => opt.value === filters.region_id) || null}
                                onChange={(selected) => {
                                    setFilters({
                                        ...filters,
                                        region_id: selected ? selected.value : '',
                                        zone_id: '', // Clear zone when region changes
                                        center_id: '' // Clear center when region changes
                                    });
                                }}
                                placeholder="Any"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                    )}
                    {hasFeature.filter_zone && (
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Zone</label>
                            <Select
                                options={zoneOptions}
                                value={zoneOptions.find(opt => opt.value === filters.zone_id) || null}
                                onChange={(selected) => {
                                    setFilters({
                                        ...filters,
                                        zone_id: selected ? selected.value : '',
                                        center_id: '' // Clear center when zone changes
                                    });
                                }}
                                placeholder="Any"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                    )}
                    {hasFeature.filter_center && (
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Center</label>
                            <Select
                                options={centerOptions}
                                value={centerOptions.find(opt => opt.value === filters.center_id) || null}
                                onChange={(selected) => setFilters({ ...filters, center_id: selected ? selected.value : '' })}
                                placeholder="Any"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                    )}
                    {hasFeature.filter_department && (
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Department</label>
                            <Select
                                options={departmentOptions}
                                value={departmentOptions.find(opt => opt.value === filters.department_id) || null}
                                onChange={(selected) => setFilters({ ...filters, department_id: selected ? selected.value : '' })}
                                placeholder="Any"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                    )}
                    {hasFeature.filter_section && (
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Section</label>
                            <Select
                                options={sectionOptions}
                                value={sectionOptions.find(opt => opt.value === filters.section_id) || null}
                                onChange={(selected) => setFilters({ ...filters, section_id: selected ? selected.value : '' })}
                                placeholder="Any"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                    )}
                </div>
                <div className="mt-4 flex justify-end">
                    <button
                        onClick={clearFilters}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center gap-2"
                    >
                        <X size={18} />
                        Clear Filters
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Region</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Zone</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Center</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Section</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gender</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Account No</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Active</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan="11" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                                </tr>
                            ) : employees.length === 0 ? (
                                <tr>
                                    <td colSpan="11" className="px-6 py-8 text-center text-gray-500">No employees found.</td>
                                </tr>
                            ) : (
                                employees.map((emp) => (
                                    <tr key={emp._id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{emp.name || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.phone || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.zone_id?.region_id?.name || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.zone_id?.name || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.center_id?.name || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.department_id?.name || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.section_id?.name || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.gender || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.accountNo || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${emp.active !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                                {emp.active !== false ? 'Yes' : 'No'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <button
                                                onClick={() => openViewModal(emp)}
                                                className="text-blue-600 hover:text-blue-900 mr-3"
                                            >
                                                <Eye size={18} />
                                            </button>
                                            <button
                                                onClick={() => openEditModal(emp)}
                                                className="text-blue-600 hover:text-blue-900"
                                            >
                                                <Edit size={18} />
                                            </button>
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
                        onPageChange={loadEmployees}
                    />
                )}
            </div>

            {/* View Modal */}
            <Modal
                isOpen={viewModalOpen}
                onClose={() => {
                    setViewModalOpen(false);
                    setSelectedEmployee(null);
                }}
                title="Employee Profile"
                footer={
                    <button
                        onClick={() => {
                            setViewModalOpen(false);
                            setSelectedEmployee(null);
                        }}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                        Close
                    </button>
                }
            >
                {selectedEmployee && (
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Name</label>
                            <p className="text-gray-900">{selectedEmployee.name || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Phone</label>
                            <p className="text-gray-900">{selectedEmployee.phone || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Region</label>
                            <p className="text-gray-900">{selectedEmployee.zone_id?.region_id?.name || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Zone</label>
                            <p className="text-gray-900">{selectedEmployee.zone_id?.name || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Center</label>
                            <p className="text-gray-900">{selectedEmployee.center_id?.name || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Department</label>
                            <p className="text-gray-900">{selectedEmployee.department_id?.name || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Section</label>
                            <p className="text-gray-900">{selectedEmployee.section_id?.name || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Gender</label>
                            <p className="text-gray-900">{selectedEmployee.gender || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Account No</label>
                            <p className="text-gray-900">{selectedEmployee.accountNo || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Status</label>
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${selectedEmployee.active !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                {selectedEmployee.active !== false ? 'Active' : 'Inactive'}
                            </span>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Edit Modal */}
            <Modal
                isOpen={editModalOpen}
                onClose={() => {
                    setEditModalOpen(false);
                    setSelectedEmployee(null);
                    setFormData({
                        name: '',
                        phone: '',
                        region_id: '',
                        zone_id: '',
                        center_id: '',
                        department_id: '',
                        section_id: '',
                        accountNo: '',
                        gender: ''
                    });
                }}
                title="Edit Employee"
                size="lg"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setEditModalOpen(false);
                                setSelectedEmployee(null);
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleUpdate}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            Update Employee
                        </button>
                    </>
                }
            >
                <form onSubmit={handleUpdate} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Employee Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Enter employee name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Mobile No <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Enter mobile number"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Region <span className="text-red-500">*</span>
                            </label>
                            <Select
                                options={regionOptions}
                                value={regionOptions.find(opt => opt.value === formData.region_id) || null}
                                onChange={(selected) => {
                                    setFormData({
                                        ...formData,
                                        region_id: selected ? selected.value : '',
                                        zone_id: '', // Clear zone when region changes
                                        center_id: '' // Clear center when region changes
                                    });
                                }}
                                placeholder="Select Region"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Zone <span className="text-red-500">*</span>
                            </label>
                            <Select
                                options={zones.filter(z => {
                                    const zRegionId = z.region_id?._id || z.region_id;
                                    return !formData.region_id || (zRegionId && zRegionId.toString() === formData.region_id.toString());
                                }).map(z => ({ value: z._id, label: z.name }))}
                                value={zones.find(z => z._id === formData.zone_id) ? { value: formData.zone_id, label: zones.find(z => z._id === formData.zone_id).name } : null}
                                onChange={(selected) => {
                                    setFormData({
                                        ...formData,
                                        zone_id: selected ? selected.value : '',
                                        center_id: '' // Clear center when zone changes
                                    });
                                }}
                                placeholder="Select Zone"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Center <span className="text-red-500">*</span>
                            </label>
                            <Select
                                options={centers.filter(c => {
                                    const cZoneId = c.zone_id?._id || c.zone_id;
                                    return !formData.zone_id || (cZoneId && cZoneId.toString() === formData.zone_id.toString());
                                }).map(c => ({ value: c._id, label: c.name }))}
                                value={centers.find(c => c._id === formData.center_id) ? { value: formData.center_id, label: centers.find(c => c._id === formData.center_id).name } : null}
                                onChange={(selected) => setFormData({ ...formData, center_id: selected ? selected.value : '' })}
                                placeholder="Select Center"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Department <span className="text-red-500">*</span>
                            </label>
                            <Select
                                options={departmentOptions}
                                value={departmentOptions.find(opt => opt.value === formData.department_id) || null}
                                onChange={(selected) => setFormData({ ...formData, department_id: selected ? selected.value : '' })}
                                placeholder="Select Department"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Section <span className="text-red-500">*</span>
                            </label>
                            <Select
                                options={sectionOptions}
                                value={sectionOptions.find(opt => opt.value === formData.section_id) || null}
                                onChange={(selected) => setFormData({ ...formData, section_id: selected ? selected.value : '' })}
                                placeholder="Select Section"
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Account No <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Enter account number"
                                value={formData.accountNo}
                                onChange={(e) => setFormData({ ...formData, accountNo: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Gender <span className="text-red-500">*</span>
                            </label>
                            <select
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                value={formData.gender}
                                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                                required
                            >
                                <option value="">Select Gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                            </select>
                        </div>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default Employees;
