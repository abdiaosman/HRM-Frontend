import { useState, useEffect } from 'react';
import { Search, Calendar, Filter } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import Pagination from '../components/common/Pagination';
import { format } from 'date-fns';

const Reports = () => {
    const [tickets, setTickets] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        solved: 0,
        inProgress: 0,
        expired: 0
    });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: format(new Date(), 'yyyy-MM-dd'),
        ticketType: '',
        status: '',
        priority: ''
    });
    const [types, setTypes] = useState([]);
    const [priorities, setPriorities] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        recordsPerPage: 20
    });

    useEffect(() => {
        loadInitialData();
    }, []);

    useEffect(() => {
        if (filters.startDate && filters.endDate) {
            loadTickets(1);
        }
    }, [filters]);

    const loadInitialData = async () => {
        try {
            const [typesRes, prioritiesRes] = await Promise.all([
                api.get('/ticket-types?limit=1000'),
                api.get('/priorities?limit=1000')
            ]);
            setTypes(typesRes.data?.data || []);
            setPriorities(prioritiesRes.data?.data || []);
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    };

    const loadTickets = async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);
            if (filters.ticketType) params.append('ticketType', filters.ticketType);
            if (filters.status) params.append('status', filters.status);
            if (filters.priority) params.append('priority', filters.priority);
            params.append('page', page);
            params.append('limit', pagination.recordsPerPage);

            const response = await api.get(`/reports?${params.toString()}`);
            setTickets(response.data?.tickets || []);
            if (response.data?.stats) {
                setStats(response.data.stats);
            }
            if (response.data?.pagination) {
                setPagination(response.data.pagination);
            }
        } catch (error) {
            console.error('Error loading tickets:', error);
            toast.error('Failed to load reports');
        } finally {
            setLoading(false);
        }
    };

    const handleFilter = (e) => {
        e.preventDefault();
        loadTickets(1);
    };

    const clearFilters = () => {
        const today = format(new Date(), 'yyyy-MM-dd');
        setFilters({
            startDate: today,
            endDate: today,
            ticketType: '',
            status: '',
            priority: ''
        });
    };

    const getStatusBadgeClass = (status) => {
        switch (status) {
            case 'SOLVED':
                return 'bg-green-100 text-green-800';
            case 'NEW':
                return 'bg-blue-100 text-blue-800';
            case 'EXPIRED':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const formatTicketId = (id) => {
        return `#${id.toString().slice(-6).toUpperCase()}`;
    };

    return (
        <div className="space-y-6">
            <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Reports</p>
                <h1 className="text-2xl font-bold text-gray-900">Ticket Reports</h1>
                <p className="text-gray-600 mt-1">Filter by date, type, status, assignment, and priority.</p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <form onSubmit={handleFilter} className="grid grid-cols-1 md:grid-cols-6 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Start Date</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="date"
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                value={filters.startDate}
                                onChange={(e) => {
                                    setFilters({ ...filters, startDate: e.target.value });
                                    if (filters.endDate && e.target.value > filters.endDate) {
                                        setFilters({ ...filters, startDate: e.target.value, endDate: e.target.value });
                                    }
                                }}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">End Date</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="date"
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                value={filters.endDate}
                                onChange={(e) => {
                                    setFilters({ ...filters, endDate: e.target.value });
                                    if (filters.startDate && e.target.value < filters.startDate) {
                                        setFilters({ ...filters, startDate: e.target.value, endDate: e.target.value });
                                    }
                                }}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Ticket Type</label>
                        <select
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            value={filters.ticketType}
                            onChange={(e) => setFilters({ ...filters, ticketType: e.target.value })}
                        >
                            <option value="">All Types</option>
                            {types.map(type => (
                                <option key={type._id} value={type._id}>{type.name}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
                        <select
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            value={filters.status}
                            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                        >
                            <option value="">Any Status</option>
                            <option value="NEW">NEW</option>
                            <option value="IN_PROGRESS">IN PROGRESS</option>
                            <option value="EXPIRED">EXPIRED</option>
                            <option value="SOLVED">SOLVED</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Priority</label>
                        <select
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            value={filters.priority}
                            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
                        >
                            <option value="">All Priorities</option>
                            {priorities.map(priority => (
                                <option key={priority._id} value={priority._id}>{priority.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex items-end gap-2">
                        <button
                            type="submit"
                            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            Apply Filters
                        </button>
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                            Clear
                        </button>
                    </div>
                </form>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <p className="text-sm text-gray-600 mb-2">Total tickets</p>
                    <p className="text-4xl font-bold text-gray-900">{stats.total}</p>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <p className="text-sm text-gray-600 mb-2">Solved</p>
                    <p className="text-4xl font-bold text-green-600">{stats.solved}</p>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <p className="text-sm text-gray-600 mb-2">In Progress</p>
                    <p className="text-4xl font-bold text-yellow-600">{stats.inProgress}</p>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <p className="text-sm text-gray-600 mb-2">Expired</p>
                    <p className="text-4xl font-bold text-red-600">{stats.expired}</p>
                </div>
            </div>

            {/* Tickets Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ticket ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Send SMS</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created By</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                                </tr>
                            ) : tickets.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="px-6 py-8 text-center text-gray-500">No tickets found.</td>
                                </tr>
                            ) : (
                                tickets.map((ticket) => (
                                    <tr key={ticket._id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <a
                                                href={`/Ticket/${ticket._id}`}
                                                className="text-sm font-mono text-blue-600 hover:text-blue-800"
                                            >
                                                {formatTicketId(ticket._id)}
                                            </a>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {ticket.type?.name || 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {ticket.priority ? (
                                                <span
                                                    className="px-2 py-1 text-xs font-semibold rounded-full text-white"
                                                    style={{ backgroundColor: ticket.priority.color }}
                                                >
                                                    {ticket.priority.name}
                                                </span>
                                            ) : (
                                                <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                                                    Not Set
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadgeClass(ticket.status)}`}>
                                                {ticket.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {ticket.assignedTo && ticket.assignedTo.length > 0 ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {ticket.assignedTo.map((emp, idx) => (
                                                        <span
                                                            key={idx}
                                                            className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800"
                                                        >
                                                            {emp.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-sm text-gray-500">Unassigned</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span
                                                className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                                    ticket.allowSMS
                                                        ? 'bg-blue-100 text-blue-800'
                                                        : 'bg-gray-100 text-gray-800'
                                                }`}
                                            >
                                                {ticket.allowSMS ? 'Yes' : 'No'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {ticket.created_by?.name || 'Unknown'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {format(new Date(ticket.created_at), 'MMM dd, yyyy')}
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
        </div>
    );
};

export default Reports;
