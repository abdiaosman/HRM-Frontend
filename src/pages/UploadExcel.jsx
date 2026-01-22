import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Download, FileSpreadsheet, UserPlus, Eye, CheckCircle, AlertCircle, X } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import Select from 'react-select';

const UploadExcel = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('manual');
    const [loading, setLoading] = useState(false);
    const [previewData, setPreviewData] = useState([]);
    const [showPreview, setShowPreview] = useState(false);
    const [excelFile, setExcelFile] = useState(null);
    
    // Filter data
    const [regions, setRegions] = useState([]);
    const [zones, setZones] = useState([]);
    const [centers, setCenters] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [sections, setSections] = useState([]);
    
    // Form state
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        region: null,
        zone: null,
        center: null,
        department: null,
        section: null,
        accountNo: '',
        gender: null
    });

    useEffect(() => {
        loadFilterData();
    }, []);

    useEffect(() => {
        // Update zones when region changes
        if (formData.region) {
            const filteredZones = zones.filter(z => {
                const zoneRegionId = z.region_id?._id?.toString() || z.region_id?.toString();
                return zoneRegionId === formData.region.value;
            });
            // If current zone is not in filtered list, clear it
            if (formData.zone && !filteredZones.find(z => z._id.toString() === formData.zone.value)) {
                setFormData(prev => ({ ...prev, zone: null, center: null }));
            }
        } else {
            setFormData(prev => ({ ...prev, zone: null, center: null }));
        }
    }, [formData.region, zones]);

    useEffect(() => {
        // Update centers when zone changes
        if (formData.zone) {
            const filteredCenters = centers.filter(c => {
                const centerZoneId = c.zone_id?._id?.toString() || c.zone_id?.toString();
                return centerZoneId === formData.zone.value;
            });
            // If current center is not in filtered list, clear it
            if (formData.center && !filteredCenters.find(c => c._id.toString() === formData.center.value)) {
                setFormData(prev => ({ ...prev, center: null }));
            }
        } else {
            setFormData(prev => ({ ...prev, center: null }));
        }
    }, [formData.zone, centers]);

    const loadFilterData = async () => {
        try {
            const [regionsRes, zonesRes, centersRes, departmentsRes, sectionsRes] = await Promise.all([
                api.get('/settings/regions'),
                api.get('/settings/zones'),
                api.get('/settings/centers'),
                api.get('/settings/departments'),
                api.get('/settings/sections')
            ]);

            setRegions(regionsRes.data?.data || []);
            setZones(zonesRes.data?.data || []);
            setCenters(centersRes.data?.data || []);
            setDepartments(departmentsRes.data?.data || []);
            setSections(sectionsRes.data?.data || []);
        } catch (error) {
            console.error('Error loading filter data:', error);
            toast.error('Failed to load filter data');
        }
    };

    const standardize = (str, fieldType = '') => {
        if (!str) return str;
        const trimmed = String(str).trim();
        
        if (fieldType === 'department' || fieldType === 'section') {
            // Sales variations
            const salesVariations = [
                /^sales\s*\/\s*marketing$/i,
                /^sales\s+and\s+marketing$/i,
                /^sales\s*&\s*marketing$/i,
                /^sales\s*&amp;\s*marketing$/i
            ];
            if (salesVariations.some(regex => regex.test(trimmed))) {
                return 'Sales & Marketing';
            }
            
            // Watchman variations
            const watchmanVariations = [
                /^watch\s+man$/i,
                /^watch\s+man\s/i,
                /^wach\s+man$/i,
                /^wach\s+man\s/i
            ];
            if (watchmanVariations.some(regex => regex.test(trimmed))) {
                return 'Watchman';
            }
        }
        
        return trimmed;
    };

    const handleCreateEmployee = async () => {
        // Validation
        if (!formData.name || !formData.phone || !formData.region || !formData.zone || 
            !formData.center || !formData.department || !formData.section || 
            !formData.accountNo || !formData.gender) {
            toast.error('Please fill in all required fields');
            return;
        }

        // Validate phone number
        if (formData.phone.length < 10 || !/^[0-9+\-\s()]+$/.test(formData.phone)) {
            toast.error('Please enter a valid phone number');
            return;
        }

        // Check if phone number already exists
        try {
            await api.get(`/employees/by-phone/${encodeURIComponent(formData.phone)}`);
            toast.error('An employee with this phone number already exists');
            return;
        } catch (error) {
            // 404 is expected if employee doesn't exist
            if (error.response?.status !== 404) {
                console.error('Error checking phone number:', error);
            }
        }

        setLoading(true);
        try {
            // Get names from selected options
            const region = regions.find(r => r._id.toString() === formData.region.value);
            const zone = zones.find(z => z._id.toString() === formData.zone.value);
            const center = centers.find(c => c._id.toString() === formData.center.value);
            const department = departments.find(d => d._id.toString() === formData.department.value);
            const section = sections.find(s => s._id.toString() === formData.section.value);

            const employeeData = {
                name: formData.name.trim(),
                phone: formData.phone.trim(),
                zone: standardize(zone.name, 'zone'),
                center: standardize(center.name, 'center'),
                department: standardize(department.name, 'department'),
                section: standardize(section.name, 'section'),
                accountNo: formData.accountNo.trim(),
                gender: formData.gender.value,
                active: true
            };

            const response = await api.post('/employees/upload-excel', {
                rows: [employeeData]
            });

            if (response.data?.log?.inserted_count > 0) {
                toast.success('Employee created successfully!');
                // Reset form
                setFormData({
                    name: '',
                    phone: '',
                    region: null,
                    zone: null,
                    center: null,
                    department: null,
                    section: null,
                    accountNo: '',
                    gender: null
                });
                // Redirect after delay
                setTimeout(() => {
                    navigate('/employees');
                }, 2000);
            } else if (response.data?.skipped > 0) {
                toast.error('An employee with this phone number already exists');
            } else {
                toast.error('Employee was not created. Please check the data and try again.');
            }
        } catch (error) {
            console.error('Error creating employee:', error);
            toast.error(error.response?.data?.error || 'Error creating employee');
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setExcelFile(file);
            setPreviewData([]);
            setShowPreview(false);
        }
    };

    const handlePreview = async () => {
        if (!excelFile) {
            toast.error('Please select an Excel file first');
            return;
        }

        try {
            const data = await excelFile.arrayBuffer();
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

            if (jsonData.length === 0) {
                toast.error('The Excel file appears to be empty');
                return;
            }

            // Get headers (first row)
            const headers = jsonData[0].map(h => String(h || '').trim());

            // Map column names (case-insensitive matching)
            const columnMap = {
                name: headers.findIndex(h => /name/i.test(h)),
                phone: headers.findIndex(h => /phone|mobile/i.test(h)),
                center: headers.findIndex(h => /center/i.test(h)),
                zone: headers.findIndex(h => /zone/i.test(h)),
                department: headers.findIndex(h => /department/i.test(h)),
                section: headers.findIndex(h => /section/i.test(h)),
                gender: headers.findIndex(h => /gender/i.test(h)),
                accountNo: headers.findIndex(h => /account/i.test(h))
            };

            // Check required columns
            const requiredColumns = [
                { key: 'name', label: 'Employee Name', index: columnMap.name },
                { key: 'phone', label: 'Mobile No', index: columnMap.phone },
                { key: 'center', label: 'Center', index: columnMap.center },
                { key: 'zone', label: 'Zone', index: columnMap.zone },
                { key: 'department', label: 'Department', index: columnMap.department },
                { key: 'section', label: 'Section', index: columnMap.section },
                { key: 'gender', label: 'Gender', index: columnMap.gender },
                { key: 'accountNo', label: 'Account No', index: columnMap.accountNo }
            ];

            const missingColumns = requiredColumns.filter(col => col.index === -1);

            if (missingColumns.length > 0) {
                const missingLabels = missingColumns.map(col => col.label).join(', ');
                toast.error(`Missing required headers: ${missingLabels}`);
                return;
            }

            // Process data rows
            const processedData = [];
            for (let i = 1; i < jsonData.length; i++) {
                const row = jsonData[i];
                if (!row || row.every(cell => !cell || String(cell).trim() === '')) continue;

                processedData.push({
                    name: row[columnMap.name] ? String(row[columnMap.name]).trim() : '',
                    phone: row[columnMap.phone] ? String(row[columnMap.phone]).trim() : '',
                    center: row[columnMap.center] ? String(row[columnMap.center]).trim() : '',
                    zone: row[columnMap.zone] ? String(row[columnMap.zone]).trim() : '',
                    department: row[columnMap.department] ? String(row[columnMap.department]).trim() : '',
                    section: row[columnMap.section] ? String(row[columnMap.section]).trim() : '',
                    gender: row[columnMap.gender] ? String(row[columnMap.gender]).trim() : '',
                    accountNo: row[columnMap.accountNo] ? String(row[columnMap.accountNo]).trim() : ''
                });
            }

            if (processedData.length > 0) {
                setPreviewData(processedData);
                setShowPreview(true);
                toast.success(`${processedData.length} employee(s) found and ready for import`);
            } else {
                toast.error('No valid data rows found in the Excel file');
            }
        } catch (error) {
            console.error('Error parsing Excel file:', error);
            toast.error('Error reading Excel file. Please make sure it is a valid .xlsx or .xls file.');
        }
    };

    const handleImport = async () => {
        if (previewData.length === 0) {
            toast.error('Please preview the Excel file first');
            return;
        }

        if (!window.confirm(`Are you sure you want to import ${previewData.length} employee(s)?`)) {
            return;
        }

        setLoading(true);
        try {
            const response = await api.post('/employees/upload-excel', {
                rows: previewData
            });

            const inserted = response.data?.log?.inserted_count || 0;
            const skipped = response.data?.skipped || 0;
            const errorCount = response.data?.log?.errors?.length || 0;

            let message = `${inserted} employee(s) inserted.`;
            if (skipped > 0) {
                message += ` ${skipped} employee(s) skipped (already exist).`;
            }
            if (errorCount > 0) {
                message += ` ${errorCount} error(s) occurred.`;
            }

            toast.success(message);
            setPreviewData([]);
            setShowPreview(false);
            setExcelFile(null);
            
            // Reset file input
            const fileInput = document.getElementById('excelFileInput');
            if (fileInput) fileInput.value = '';

            // Redirect after delay
            setTimeout(() => {
                navigate('/employees');
            }, 2000);
        } catch (error) {
            console.error('Error importing employees:', error);
            toast.error(error.response?.data?.error || 'Error importing employees');
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadTemplate = () => {
        const headers = ['Name', 'Phone', 'Center', 'Zone', 'Department', 'Section', 'Gender', 'Account No'];
        const csvContent = headers.join(',') + '\n';
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'employee_template.csv';
        a.click();
        window.URL.revokeObjectURL(url);
    };

    // Prepare options for Select components
    const regionOptions = regions.map(r => ({ value: r._id, label: r.name }));
    const zoneOptions = zones
        .filter(z => {
            if (!formData.region) return true;
            const zoneRegionId = z.region_id?._id?.toString() || z.region_id?.toString();
            return zoneRegionId === formData.region?.value;
        })
        .map(z => ({ value: z._id, label: z.name }));
    const centerOptions = centers
        .filter(c => {
            if (!formData.zone) return true;
            const centerZoneId = c.zone_id?._id?.toString() || c.zone_id?.toString();
            return centerZoneId === formData.zone?.value;
        })
        .map(c => ({ value: c._id, label: c.name }));
    const departmentOptions = departments.map(d => ({ value: d._id, label: d.name }));
    const sectionOptions = sections.map(s => ({ value: s._id, label: s.name }));
    const genderOptions = [
        { value: 'Male', label: 'Male' },
        { value: 'Female', label: 'Female' }
    ];

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <div className="text-xs uppercase text-gray-500 font-semibold">Employees</div>
                    <h4 className="text-2xl font-bold text-gray-900">Add Employees</h4>
                    <p className="text-gray-600">Import from Excel or create employees manually.</p>
                </div>
                <button
                    onClick={handleDownloadTemplate}
                    className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 flex items-center"
                >
                    <Download size={18} className="mr-2" />
                    Download template
                </button>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-xl shadow-lg">
                <div className="border-b border-gray-200">
                    <div className="flex">
                        <button
                            onClick={() => setActiveTab('manual')}
                            className={`px-6 py-3 font-semibold border-b-2 transition-colors ${
                                activeTab === 'manual'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            <UserPlus size={18} className="inline mr-2" />
                            Create Manually
                        </button>
                        <button
                            onClick={() => setActiveTab('excel')}
                            className={`px-6 py-3 font-semibold border-b-2 transition-colors ${
                                activeTab === 'excel'
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            <FileSpreadsheet size={18} className="inline mr-2" />
                            Import from Excel
                        </button>
                    </div>
                </div>

                <div className="p-6">
                    {/* Manual Creation Tab */}
                    {activeTab === 'manual' && (
                        <form onSubmit={(e) => { e.preventDefault(); handleCreateEmployee(); }}>
                            <div className="space-y-4">
                                <h5 className="font-semibold text-lg mb-4">Employee Information</h5>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            Employee Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            placeholder="Enter employee name"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            Mobile No <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            placeholder="Enter mobile number"
                                            value={formData.phone}
                                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            Region <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            value={formData.region}
                                            onChange={(option) => setFormData({ ...formData, region: option, zone: null, center: null })}
                                            options={regionOptions}
                                            placeholder="Select Region"
                                            isClearable
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            Zone <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            value={formData.zone}
                                            onChange={(option) => setFormData({ ...formData, zone: option, center: null })}
                                            options={zoneOptions}
                                            placeholder="Select Zone"
                                            isClearable
                                            isDisabled={!formData.region}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            Center <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            value={formData.center}
                                            onChange={(option) => setFormData({ ...formData, center: option })}
                                            options={centerOptions}
                                            placeholder="Select Center"
                                            isClearable
                                            isDisabled={!formData.zone}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            Department <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            value={formData.department}
                                            onChange={(option) => setFormData({ ...formData, department: option })}
                                            options={departmentOptions}
                                            placeholder="Select Department"
                                            isClearable
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            Section <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            value={formData.section}
                                            onChange={(option) => setFormData({ ...formData, section: option })}
                                            options={sectionOptions}
                                            placeholder="Select Section"
                                            isClearable
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            Account No <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            placeholder="Enter account number"
                                            value={formData.accountNo}
                                            onChange={(e) => setFormData({ ...formData, accountNo: e.target.value })}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                                            Gender <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            value={formData.gender}
                                            onChange={(option) => setFormData({ ...formData, gender: option })}
                                            options={genderOptions}
                                            placeholder="Select Gender"
                                            isClearable
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3 pt-4 border-t">
                                    <button
                                        type="button"
                                        onClick={() => setFormData({
                                            name: '',
                                            phone: '',
                                            region: null,
                                            zone: null,
                                            center: null,
                                            department: null,
                                            section: null,
                                            accountNo: '',
                                            gender: null
                                        })}
                                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                                    >
                                        Reset
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center"
                                    >
                                        {loading ? (
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        ) : (
                                            <UserPlus size={18} className="mr-2" />
                                        )}
                                        Create Employee
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}

                    {/* Excel Import Tab */}
                    {activeTab === 'excel' && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                <div className="md:col-span-1">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                                        Upload Excel file
                                    </label>
                                    <input
                                        id="excelFileInput"
                                        type="file"
                                        accept=".xlsx,.xls"
                                        onChange={handleFileChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                                <div>
                                    <button
                                        onClick={handlePreview}
                                        disabled={!excelFile || loading}
                                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center"
                                    >
                                        <Eye size={18} className="mr-2" />
                                        Preview
                                    </button>
                                </div>
                                <div>
                                    <button
                                        onClick={handleImport}
                                        disabled={previewData.length === 0 || loading}
                                        className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center justify-center"
                                    >
                                        {loading ? (
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        ) : (
                                            <Upload size={18} className="mr-2" />
                                        )}
                                        Import
                                    </button>
                                </div>
                            </div>

                            {showPreview && previewData.length > 0 && (
                                <div className="overflow-x-auto border rounded-lg">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Name</th>
                                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Phone</th>
                                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Center</th>
                                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Zone</th>
                                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Department</th>
                                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Section</th>
                                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Gender</th>
                                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Account No</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {previewData.map((row, idx) => (
                                                <tr key={idx} className="hover:bg-gray-50">
                                                    <td className="px-4 py-3 text-sm text-gray-900">{row.name || '-'}</td>
                                                    <td className="px-4 py-3 text-sm text-gray-900">{row.phone || '-'}</td>
                                                    <td className="px-4 py-3 text-sm text-gray-900">{row.center || '-'}</td>
                                                    <td className="px-4 py-3 text-sm text-gray-900">{row.zone || '-'}</td>
                                                    <td className="px-4 py-3 text-sm text-gray-900">{row.department || '-'}</td>
                                                    <td className="px-4 py-3 text-sm text-gray-900">{row.section || '-'}</td>
                                                    <td className="px-4 py-3 text-sm text-gray-900">{row.gender || '-'}</td>
                                                    <td className="px-4 py-3 text-sm text-gray-900">{row.accountNo || '-'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <div className="font-semibold text-blue-900 mb-2">Import rules</div>
                                <ul className="text-sm text-blue-800 space-y-1">
                                    <li>• Mobile No is unique key; existing phones update.</li>
                                    <li>• Store import logs (user, date, counts).</li>
                                    <li>• Show errors: invalid phone or missing required columns.</li>
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UploadExcel;
