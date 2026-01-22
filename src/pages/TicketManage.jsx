import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, X, Edit, CheckCircle, Clock, AlertCircle, Users, Mail, MessageSquare, MoreVertical, ChevronDown, Calendar } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import Select from 'react-select';
import { useAuth } from '../contexts/AuthContext';

const TicketManage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        search: '',
        startDate: '',
        endDate: '',
        status: '',
        priority: ''
    });
    const [priorities, setPriorities] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [users, setUsers] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        recordsPerPage: 10
    });
    
    // Modals
    const [releaseModalOpen, setReleaseModalOpen] = useState(false);
    const [assignModalOpen, setAssignModalOpen] = useState(false);
    const [ccModalOpen, setCcModalOpen] = useState(false);
    const [statusModalOpen, setStatusModalOpen] = useState(false);
    const [completeModalOpen, setCompleteModalOpen] = useState(false);
    const [extendDeadlineModalOpen, setExtendDeadlineModalOpen] = useState(false);
    
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [releaseComment, setReleaseComment] = useState('');
    const [assignEmployees, setAssignEmployees] = useState([]);
    const [ccUsers, setCcUsers] = useState([]);
    const [newStatus, setNewStatus] = useState('');
    const [newDeadline, setNewDeadline] = useState('');
    const [deadlineComment, setDeadlineComment] = useState('');
    const [openDropdownId, setOpenDropdownId] = useState(null);
    const dropdownRefs = useRef({});

    const statusOptions = [
        { value: '', label: 'All Statuses' },
        { value: 'NEW', label: 'New' },
        { value: 'OPEN', label: 'Open' },
        { value: 'IN_PROGRESS', label: 'In Progress' },
        { value: 'ON_PROGRESS', label: 'On Progress' },
        { value: 'EXPIRED', label: 'Expired' },
        { value: 'SOLVED', label: 'Solved' },
        { value: 'CLOSED', label: 'Closed' }
    ];

    useEffect(() => {
        loadInitialData();
    }, []);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            loadTickets(1);
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [filters]);

    const loadInitialData = async () => {
        try {
            const [prioritiesRes, employeesRes, usersRes] = await Promise.all([
                api.get('/priorities?status=active&limit=1000'),
                api.get('/employees?limit=1000'),
                api.get('/admins?limit=1000')
            ]);

            setPriorities(prioritiesRes.data?.data || []);
            setEmployees(employeesRes.data?.data || []);
            setUsers(usersRes.data?.data || []);
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    };

    const loadTickets = async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.search) params.append('search', filters.search);
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);
            if (filters.status) params.append('status', filters.status);
            if (filters.priority) params.append('priority', filters.priority);
            params.append('page', page);
            params.append('limit', pagination.recordsPerPage);

            const response = await api.get(`/tickets?${params.toString()}`);
            setTickets(response.data?.data || []);
            if (response.data?.pagination) {
                setPagination(response.data.pagination);
            }
        } catch (error) {
            console.error('Error loading tickets:', error);
            toast.error('Failed to load tickets');
        } finally {
            setLoading(false);
        }
    };

    const handleRelease = async () => {
        if (!selectedTicket) return;
        
        try {
            await api.post(`/tickets/${selectedTicket._id}/release`, {
                ticketId: selectedTicket._id,
                comment: releaseComment
            });
            toast.success('Ticket released successfully');
            setReleaseModalOpen(false);
            setReleaseComment('');
            setSelectedTicket(null);
            loadTickets(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to release ticket');
        }
    };

    const handleManageAssignments = async () => {
        if (!selectedTicket) return;
        
        try {
            const employeeInfo = assignEmployees.map(empId => ({ employee_id: empId }));
            await api.post(`/tickets/${selectedTicket._id}/manage-assignments`, {
                ticketId: selectedTicket._id,
                employeeInfo
            });
            toast.success('Assignments updated successfully');
            setAssignModalOpen(false);
            setAssignEmployees([]);
            setSelectedTicket(null);
            loadTickets(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update assignments');
        }
    };

    const handleAddCC = async () => {
        if (!selectedTicket) return;
        
        try {
            const userIds = ccUsers.map(u => u.value || u);
            await api.post(`/tickets/${selectedTicket._id}/add-cc`, {
                ticketId: selectedTicket._id,
                userId: userIds
            });
            toast.success('CC users added successfully');
            setCcModalOpen(false);
            setCcUsers([]);
            setSelectedTicket(null);
            loadTickets(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to add CC users');
        }
    };

    const handleStatusChange = async () => {
        if (!selectedTicket || !newStatus) return;
        
        try {
            await api.post(`/tickets/${selectedTicket._id}/status`, {
                ticketId: selectedTicket._id,
                status: newStatus
            });
            toast.success('Status updated successfully');
            setStatusModalOpen(false);
            setNewStatus('');
            setSelectedTicket(null);
            loadTickets(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update status');
        }
    };

    const handleComplete = async () => {
        if (!selectedTicket) return;
        
        try {
            await api.post(`/tickets/${selectedTicket._id}/complete`, {
                ticketId: selectedTicket._id
            });
            toast.success('Ticket marked as complete');
            setCompleteModalOpen(false);
            setSelectedTicket(null);
            loadTickets(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to mark ticket as complete');
        }
    };

    const handleExtendDeadline = async () => {
        if (!selectedTicket || !newDeadline) return;
        
        try {
            await api.post(`/tickets/${selectedTicket._id}/extend-deadline`, {
                ticketId: selectedTicket._id,
                newDeadline: newDeadline,
                comment: deadlineComment
            });
            toast.success('Deadline extended successfully');
            setExtendDeadlineModalOpen(false);
            setNewDeadline('');
            setDeadlineComment('');
            setSelectedTicket(null);
            loadTickets(pagination.currentPage);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to extend deadline');
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            NEW: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'New' },
            OPEN: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Open' },
            IN_PROGRESS: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'In Progress' },
            ON_PROGRESS: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'On Progress' },
            SOLVED: { bg: 'bg-green-100', text: 'text-green-800', label: 'Solved' },
            CLOSED: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Closed' },
            EXPIRED: { bg: 'bg-red-100', text: 'text-red-800', label: 'Expired' }
        };
        const config = statusConfig[status] || { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
        return (
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${config.bg} ${config.text}`}>
                {config.label}
            </span>
        );
    };

    const getPriorityBadge = (priority) => {
        if (!priority) return null;
        const color = priority.color || '#6c757d';
        return (
            <span 
                className="px-2 py-1 text-xs font-semibold rounded-full text-white"
                style={{ backgroundColor: color }}
            >
                {priority.name}
            </span>
        );
    };

    const employeeOptions = employees.map(emp => ({
        value: emp._id,
        label: `${emp.name} | ${emp.phone || ''} | ${emp.zone_id?.name || ''} | ${emp.center_id?.name || ''}`
    }));

    const userOptions = users.map(u => ({
        value: u._id,
        label: `${u.name || u.username} | ${u.phone || u.username || ''}`
    }));

    const priorityOptions = [
        { value: '', label: 'All Priorities' },
        ...priorities.map(p => ({ value: p._id, label: p.name }))
    ];

    const isAdmin = user?.role === 'admin' || user?.role === 0;

    // Close dropdown when clicking outside
    useEffect(() => {
        if (!openDropdownId) return;

        const handleClickOutside = (event) => {
            const ref = dropdownRefs.current[openDropdownId];
            if (ref && !ref.contains(event.target)) {
                setOpenDropdownId(null);
            }
        };

        // Use a small delay to avoid immediate closure
        const timeoutId = setTimeout(() => {
            document.addEventListener('mousedown', handleClickOutside);
        }, 10);

        return () => {
            clearTimeout(timeoutId);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [openDropdownId]);

    const handleActionClick = (actionId, ticket) => {
        setOpenDropdownId(null);
        
        switch (actionId) {
            case 'open-chat':
                navigate(`/Ticket/${ticket._id}`);
                break;
            case 'manage-assignments':
                setSelectedTicket(ticket);
                setAssignEmployees(ticket.assignedTo?.map(e => e._id || e) || []);
                setAssignModalOpen(true);
                break;
            case 'add-cc':
                setSelectedTicket(ticket);
                setCcModalOpen(true);
                break;
            case 'release':
                setSelectedTicket(ticket);
                setReleaseModalOpen(true);
                break;
            case 'mark-complete':
                setSelectedTicket(ticket);
                setCompleteModalOpen(true);
                break;
            case 'extend-deadline':
                setSelectedTicket(ticket);
                // Set default deadline to tomorrow if ticket has a deadline, otherwise set to 7 days from now
                const currentDeadline = ticket.deadline ? new Date(ticket.deadline) : new Date();
                const defaultDeadline = new Date(currentDeadline);
                defaultDeadline.setDate(defaultDeadline.getDate() + 7);
                // Format as datetime-local string (YYYY-MM-DDTHH:mm)
                const formattedDeadline = defaultDeadline.toISOString().slice(0, 16);
                setNewDeadline(formattedDeadline);
                setExtendDeadlineModalOpen(true);
                break;
            default:
                break;
        }
    };

    const getAvailableActions = (ticket) => {
        const actions = [];
        const isCompleted = ticket.status === 'SOLVED';
        
        // Check if current user created this ticket
        const isCreator = ticket.created_by && (
            ticket.created_by._id === user?.id || 
            ticket.created_by.id === user?.id ||
            ticket.created_by.toString() === user?.id
        );
        
        // Open Chat - available to all
        actions.push({
            id: 'open-chat',
            label: 'Open Chat',
            icon: MessageSquare
        });

        // Admin actions - always show all actions for admins
        if (isAdmin) {
            // Hide "Manage Assignments" and "Release Ticket" when ticket is completed
            if (!isCompleted) {
                actions.push({
                    id: 'manage-assignments',
                    label: 'Manage Assignments',
                    icon: Users
                });
                actions.push({
                    id: 'release',
                    label: 'Release Ticket',
                    icon: X
                });
            }
            // "Add CC" is always available for admins
            actions.push({
                id: 'add-cc',
                label: 'Add CC',
                icon: Mail
            });
        } 
        // Sub-admin actions - show all actions only if they created the ticket
        else if (isCreator) {
            // Sub-admin created the ticket - show all actions
            if (!isCompleted) {
                actions.push({
                    id: 'manage-assignments',
                    label: 'Manage Assignments',
                    icon: Users
                });
                actions.push({
                    id: 'release',
                    label: 'Release Ticket',
                    icon: X
                });
            }
            actions.push({
                id: 'add-cc',
                label: 'Add CC',
                icon: Mail
            });
        }
        // If sub-admin didn't create the ticket, they only see "Open Chat" and "Mark as Complete"
        // (which are already added above and below)

        // Mark Complete - only if not already solved
        if (!isCompleted) {
            actions.push({
                id: 'mark-complete',
                label: 'Mark as Complete',
                icon: CheckCircle
            });
        }

        // Extend Deadline - only for expired tickets
        if (ticket.status === 'EXPIRED') {
            actions.push({
                id: 'extend-deadline',
                label: 'Extend Deadline',
                icon: Calendar
            });
        }

        return actions;
    };

    const toggleDropdown = (ticketId, e) => {
        if (e) {
            e.stopPropagation();
        }
        setOpenDropdownId(openDropdownId === ticketId ? null : ticketId);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Ticket Management</h1>
                    <p className="text-gray-600 mt-1">Manage and track all tickets.</p>
                </div>
                <button
                    onClick={() => navigate('/Ticket/create')}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                    <Plus size={18} />
                    New Ticket
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                    <div className="md:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Search Title or ID</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="text"
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                placeholder="Search Title or ID..."
                                value={filters.search}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Start Date</label>
                        <input
                            type="date"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            value={filters.startDate}
                            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">End Date</label>
                        <input
                            type="date"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            value={filters.endDate}
                            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
                        <Select
                            options={statusOptions}
                            value={statusOptions.find(opt => opt.value === filters.status) || statusOptions[0]}
                            onChange={(selected) => setFilters({ ...filters, status: selected.value })}
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Priority</label>
                        <Select
                            options={priorityOptions}
                            value={priorityOptions.find(opt => opt.value === filters.priority) || priorityOptions[0]}
                            onChange={(selected) => setFilters({ ...filters, priority: selected.value })}
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                </div>
                <div className="mt-4 flex justify-end">
                    <button
                        onClick={() => setFilters({ search: '', startDate: '', endDate: '', status: '', priority: '' })}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
                    >
                        <X size={18} />
                        Clear Filters
                    </button>
                </div>
            </div>

            {/* Tickets Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created By</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created At</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan="9" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                                </tr>
                            ) : tickets.length === 0 ? (
                                <tr>
                                    <td colSpan="9" className="px-6 py-8 text-center text-gray-500">No tickets found.</td>
                                </tr>
                            ) : (
                                tickets.map((ticket) => (
                                    <tr key={ticket._id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <button
                                                onClick={() => navigate(`/Ticket/${ticket._id}`)}
                                                className="text-blue-600 hover:text-blue-900 font-mono text-sm"
                                            >
                                                {ticket._id.toString().substring(0, 8)}...
                                            </button>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-medium text-gray-900 max-w-xs truncate">{ticket.title}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {ticket.type?.name || 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getPriorityBadge(ticket.priority)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getStatusBadge(ticket.status)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-wrap gap-1">
                                                {ticket.assignedTo && ticket.assignedTo.length > 0 ? (
                                                    ticket.assignedTo.slice(0, 2).map((emp, idx) => (
                                                        <span key={idx} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                                            {emp.name || 'N/A'}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span className="text-xs text-gray-500">Unassigned</span>
                                                )}
                                                {ticket.assignedTo && ticket.assignedTo.length > 2 && (
                                                    <span className="text-xs text-gray-500">+{ticket.assignedTo.length - 2}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {ticket.created_by?.name || ticket.created_by?.username || 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {new Date(ticket.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="relative inline-block text-left" ref={el => dropdownRefs.current[ticket._id] = el}>
                                                <button
                                                    type="button"
                                                    onClick={(e) => toggleDropdown(ticket._id, e)}
                                                    className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                                >
                                                    Actions
                                                    <ChevronDown size={16} className={`transition-transform ${openDropdownId === ticket._id ? 'rotate-180' : ''}`} />
                                                </button>

                                                {openDropdownId === ticket._id && (
                                                    <div 
                                                        className="fixed z-[9999] mt-2 w-56 origin-top-right bg-white rounded-lg shadow-xl ring-1 ring-black ring-opacity-5 focus:outline-none"
                                                        onClick={(e) => e.stopPropagation()}
                                                        style={{
                                                            top: dropdownRefs.current[ticket._id] 
                                                                ? `${dropdownRefs.current[ticket._id].getBoundingClientRect().bottom + window.scrollY + 4}px`
                                                                : '0px',
                                                            right: dropdownRefs.current[ticket._id]
                                                                ? `${window.innerWidth - dropdownRefs.current[ticket._id].getBoundingClientRect().right}px`
                                                                : '0px'
                                                        }}
                                                    >
                                                        <div className="py-1">
                                                            {getAvailableActions(ticket).map((action) => {
                                                                const IconComponent = action.icon;
                                                                return (
                                                                    <button
                                                                        key={action.id}
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleActionClick(action.id, ticket);
                                                                        }}
                                                                        className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors text-left"
                                                                    >
                                                                        <IconComponent size={18} className="text-gray-500 flex-shrink-0" />
                                                                        <span>{action.label}</span>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}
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
                        onPageChange={loadTickets}
                    />
                )}
            </div>

            {/* Release Modal */}
            <Modal
                isOpen={releaseModalOpen}
                onClose={() => {
                    setReleaseModalOpen(false);
                    setReleaseComment('');
                    setSelectedTicket(null);
                }}
                title="Release Ticket"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setReleaseModalOpen(false);
                                setReleaseComment('');
                                setSelectedTicket(null);
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleRelease}
                            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                        >
                            Release Ticket
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <p className="text-gray-600">
                        Are you sure you want to release ticket: <strong>{selectedTicket?.title}</strong>?
                    </p>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Comment (Optional)</label>
                        <textarea
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 min-h-[100px]"
                            placeholder="Enter release comment..."
                            value={releaseComment}
                            onChange={(e) => setReleaseComment(e.target.value)}
                        />
                    </div>
                </div>
            </Modal>

            {/* Manage Assignments Modal */}
            <Modal
                isOpen={assignModalOpen}
                onClose={() => {
                    setAssignModalOpen(false);
                    setAssignEmployees([]);
                    setSelectedTicket(null);
                }}
                title="Manage Assignments"
                size="lg"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setAssignModalOpen(false);
                                setAssignEmployees([]);
                                setSelectedTicket(null);
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleManageAssignments}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                            Update Assignments
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <p className="text-gray-600">
                        Assign employees to ticket: <strong>{selectedTicket?.title}</strong>
                    </p>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Select Employees</label>
                        <Select
                            isMulti
                            options={employeeOptions}
                            value={employeeOptions.filter(opt => assignEmployees.includes(opt.value))}
                            onChange={(selected) => {
                                setAssignEmployees(selected ? selected.map(opt => opt.value) : []);
                            }}
                            placeholder="Search and select employees..."
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                </div>
            </Modal>

            {/* Add CC Modal */}
            <Modal
                isOpen={ccModalOpen}
                onClose={() => {
                    setCcModalOpen(false);
                    setCcUsers([]);
                    setSelectedTicket(null);
                }}
                title="Add CC Users"
                size="lg"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setCcModalOpen(false);
                                setCcUsers([]);
                                setSelectedTicket(null);
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleAddCC}
                            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                        >
                            Add CC Users
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <p className="text-gray-600">
                        Add CC users to ticket: <strong>{selectedTicket?.title}</strong>
                    </p>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Select Users</label>
                        <Select
                            isMulti
                            options={userOptions}
                            value={userOptions.filter(opt => ccUsers.some(cu => (cu.value || cu) === opt.value))}
                            onChange={(selected) => {
                                setCcUsers(selected || []);
                            }}
                            placeholder="Search and select users..."
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                </div>
            </Modal>

            {/* Change Status Modal */}
            <Modal
                isOpen={statusModalOpen}
                onClose={() => {
                    setStatusModalOpen(false);
                    setNewStatus('');
                    setSelectedTicket(null);
                }}
                title="Change Status"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setStatusModalOpen(false);
                                setNewStatus('');
                                setSelectedTicket(null);
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleStatusChange}
                            disabled={!newStatus}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Update Status
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <p className="text-gray-600">
                        Change status for ticket: <strong>{selectedTicket?.title}</strong>
                    </p>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">New Status</label>
                        <Select
                            options={statusOptions.filter(opt => opt.value !== '')}
                            value={statusOptions.find(opt => opt.value === newStatus) || null}
                            onChange={(selected) => setNewStatus(selected ? selected.value : '')}
                            placeholder="Select status..."
                            className="react-select-container"
                            classNamePrefix="react-select"
                        />
                    </div>
                </div>
            </Modal>

            {/* Mark Complete Modal */}
            <Modal
                isOpen={completeModalOpen}
                onClose={() => {
                    setCompleteModalOpen(false);
                    setSelectedTicket(null);
                }}
                title="Mark as Complete"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setCompleteModalOpen(false);
                                setSelectedTicket(null);
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleComplete}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                            Mark as Complete
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <p className="text-gray-600">
                        Are you sure you want to mark this ticket as complete?
                    </p>
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <p className="font-semibold text-sm text-gray-700 mb-1">Ticket:</p>
                        <p className="text-gray-900">{selectedTicket?.title}</p>
                    </div>
                </div>
            </Modal>

            {/* Extend Deadline Modal */}
            <Modal
                isOpen={extendDeadlineModalOpen}
                onClose={() => {
                    setExtendDeadlineModalOpen(false);
                    setNewDeadline('');
                    setDeadlineComment('');
                    setSelectedTicket(null);
                }}
                title="Extend Deadline"
                footer={
                    <>
                        <button
                            onClick={() => {
                                setExtendDeadlineModalOpen(false);
                                setNewDeadline('');
                                setDeadlineComment('');
                                setSelectedTicket(null);
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleExtendDeadline}
                            disabled={!newDeadline}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Extend Deadline
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <p className="text-gray-600">
                        Extend deadline for ticket: <strong>{selectedTicket?.title}</strong>
                    </p>
                    {selectedTicket?.deadline && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                            <p className="text-sm text-gray-700">
                                <span className="font-semibold">Current Deadline:</span>{' '}
                                {new Date(selectedTicket.deadline).toLocaleString()}
                            </p>
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            New Deadline <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="datetime-local"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            value={newDeadline}
                            onChange={(e) => setNewDeadline(e.target.value)}
                            min={new Date().toISOString().slice(0, 16)}
                            required
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Select a new deadline date and time. The ticket status will be changed from EXPIRED to OPEN.
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Comment (Optional)</label>
                        <textarea
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 min-h-[100px]"
                            placeholder="Enter a comment about the deadline extension..."
                            value={deadlineComment}
                            onChange={(e) => setDeadlineComment(e.target.value)}
                        />
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default TicketManage;
