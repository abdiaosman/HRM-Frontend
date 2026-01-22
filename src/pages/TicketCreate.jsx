import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { X, Upload, Calendar, FileText } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import Select from 'react-select';

const TicketCreate = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        ticketType: '',
        priority: '',
        allowSMS: false,
        deadline: '',
        description: '',
        assignedTo: []
    });
    const [types, setTypes] = useState([]);
    const [priorities, setPriorities] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [files, setFiles] = useState([]);
    const descriptionRef = useRef(null);
    const MAX_FILES = 6;

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            const [typesRes, prioritiesRes, employeesRes] = await Promise.all([
                api.get('/ticket-types'),
                api.get('/priorities'),
                api.get('/employees?limit=1000')
            ]);

            console.log('Ticket Types Response:', typesRes.data);
            console.log('Priorities Response:', prioritiesRes.data);
            console.log('Employees Response:', employeesRes.data);

            setTypes(typesRes.data?.data || []);
            setPriorities(prioritiesRes.data?.data || []);
            setEmployees(employeesRes.data?.data || []);
        } catch (error) {
            console.error('Error fetching initial data:', error);
            console.error('Error details:', error.response?.data || error.message);
            toast.error(error.response?.data?.error || 'Failed to load form data');
        }
    };

    const onDrop = (acceptedFiles) => {
        if (files.length + acceptedFiles.length > MAX_FILES) {
            toast.error(`You can only upload a maximum of ${MAX_FILES} files.`);
            return;
        }
        setFiles(prev => [...prev, ...acceptedFiles]);
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.gif'],
            'application/pdf': ['.pdf'],
            'application/msword': ['.doc'],
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
        },
        maxFiles: MAX_FILES
    });

    const removeFile = (index) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.title || !formData.ticketType || !formData.description) {
            toast.error('Please fill in all required fields');
            return;
        }

        setLoading(true);
        try {
            const submitData = new FormData();
            submitData.append('title', formData.title);
            submitData.append('ticketType', formData.ticketType);
            if (formData.priority) submitData.append('priority', formData.priority);
            submitData.append('allowSMS', formData.allowSMS);
            if (formData.deadline) submitData.append('deadline', formData.deadline);
            submitData.append('description', formData.description);
            
            formData.assignedTo.forEach(id => {
                submitData.append('assignedTo', id);
            });

            files.forEach(file => {
                submitData.append('attachments', file);
            });

            const response = await api.post('/tickets', submitData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                },
                withCredentials: true
            });

            toast.success('Ticket created successfully!');
            navigate('/Ticket/manage');
        } catch (error) {
            console.error('Error creating ticket:', error);
            toast.error(error.response?.data?.error || 'Failed to create ticket');
        } finally {
            setLoading(false);
        }
    };

    const employeeOptions = employees.map(emp => ({
        value: emp._id,
        label: `${emp.name} | ${emp.phone || ''} | ${emp.zone_id?.name || ''} | ${emp.center_id?.name || ''} | ${emp.department_id?.name || ''} | ${emp.section_id?.name || ''}`,
        employee: emp
    }));

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">Create New Ticket</h1>
                    <p className="text-gray-600 mt-1">Fill in the details to create a new ticket.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Title */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Title <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="Please Enter ticket"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            required
                        />
                        <p className="text-sm text-gray-500 mt-1">A good title helps others understand the issue quickly</p>
                    </div>

                    {/* Ticket Type and Priority */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Ticket Type <span className="text-red-500">*</span>
                            </label>
                            <Select
                                options={types.map(type => ({
                                    value: type._id,
                                    label: type.name
                                }))}
                                value={types.find(t => t._id === formData.ticketType) ? {
                                    value: formData.ticketType,
                                    label: types.find(t => t._id === formData.ticketType)?.name || ''
                                } : null}
                                onChange={(selected) => {
                                    setFormData({ ...formData, ticketType: selected ? selected.value : '' });
                                }}
                                placeholder="Search and select ticket type..."
                                isSearchable
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                                required
                            />
                            <p className="text-sm text-gray-500 mt-1">Search and choose the type of ticket you're creating</p>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Priority
                            </label>
                            <Select
                                options={priorities.map(priority => ({
                                    value: priority._id,
                                    label: priority.name,
                                    color: priority.color
                                }))}
                                value={priorities.find(p => p._id === formData.priority) ? {
                                    value: formData.priority,
                                    label: priorities.find(p => p._id === formData.priority)?.name || ''
                                } : null}
                                onChange={(selected) => {
                                    setFormData({ ...formData, priority: selected ? selected.value : '' });
                                }}
                                placeholder="Search and select priority..."
                                isSearchable
                                isClearable
                                className="react-select-container"
                                classNamePrefix="react-select"
                                formatOptionLabel={({ label, color }) => (
                                    <div className="flex items-center">
                                        {color && (
                                            <span
                                                className="w-3 h-3 rounded-full mr-2"
                                                style={{ backgroundColor: color }}
                                            />
                                        )}
                                        <span>{label}</span>
                                    </div>
                                )}
                            />
                            <p className="text-sm text-gray-500 mt-1">Search and set the priority level for this ticket</p>
                        </div>
                    </div>

                    {/* SMS Notification and Deadline */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                SMS Notification
                            </label>
                            <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border">
                                <input
                                    type="checkbox"
                                    id="allowSMS"
                                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                    checked={formData.allowSMS}
                                    onChange={(e) => setFormData({ ...formData, allowSMS: e.target.checked })}
                                />
                                <label htmlFor="allowSMS" className="text-sm font-semibold text-gray-700">
                                    Enable SMS notifications for this ticket
                                </label>
                            </div>
                            <p className="text-sm text-gray-500 mt-1">Send SMS updates to assigned employees</p>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Ticket Deadline
                            </label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                                <input
                                    type="datetime-local"
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    value={formData.deadline}
                                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                                />
                            </div>
                            <p className="text-sm text-gray-500 mt-1">Set a deadline for ticket resolution</p>
                        </div>
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            ref={descriptionRef}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[200px]"
                            placeholder="Describe the issue in detail..."
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            required
                        />
                        <p className="text-sm text-gray-500 mt-1">Provide a detailed description of the issue or request.</p>
                    </div>

                    {/* Attachments */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Attachments
                        </label>
                        <div
                            {...getRootProps()}
                            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                                isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                            }`}
                        >
                            <input {...getInputProps()} />
                            <Upload className="mx-auto text-gray-400 mb-2" size={48} />
                            <p className="text-sm font-semibold text-gray-600 mb-1">
                                Drag & Drop files here or <span className="text-blue-600 underline">browse</span>
                            </p>
                            <p className="text-xs text-gray-500">Max {MAX_FILES} files. Supported: Images, PDF, Docs</p>
                        </div>

                        {files.length > 0 && (
                            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {files.map((file, index) => (
                                    <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg border">
                                        <FileText className="text-blue-500 mr-3" size={24} />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold truncate">{file.name}</p>
                                            <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removeFile(index)}
                                            className="ml-2 text-red-500 hover:text-red-700"
                                        >
                                            <X size={20} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Assign To */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Assign To
                        </label>
                        <Select
                            isMulti
                            options={employeeOptions}
                            value={employeeOptions.filter(opt => formData.assignedTo.includes(opt.value))}
                            onChange={(selected) => {
                                setFormData({
                                    ...formData,
                                    assignedTo: selected ? selected.map(opt => opt.value) : []
                                });
                            }}
                            placeholder="Search employees..."
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                        <p className="text-sm text-gray-500 mt-1">
                            Search by name, phone, zone, center, department, or section. You can select multiple employees.
                        </p>
                    </div>

                    {/* Submit Buttons */}
                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <button
                            type="button"
                            onClick={() => navigate('/Ticket/manage')}
                            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <span>Create Ticket</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default TicketCreate;
