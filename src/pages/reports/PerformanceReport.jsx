import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { TrendingUp, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const PerformanceReport = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [tickets, setTickets] = useState([]);
    const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, total: 0 });
    const [filters, setFilters] = useState({
        startDate: searchParams.get('startDate') || '',
        endDate: searchParams.get('endDate') || ''
    });

    useEffect(() => {
        loadData();
    }, [searchParams]);

    const loadData = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);
            const page = searchParams.get('page') || 1;
            params.append('page', page);

            const response = await api.get(`/reports/performance?${params.toString()}`);
            const data = response.data?.data;
            setStats(data?.stats);
            setTickets(data?.tickets || []);
            setPagination(data?.pagination || { currentPage: 1, totalPages: 1, total: 0 });
        } catch (error) {
            console.error('Error loading performance report:', error);
            toast.error('Failed to load performance report');
        } finally {
            setLoading(false);
        }
    };

    const handleFilter = (e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        if (filters.startDate) params.set('startDate', filters.startDate);
        if (filters.endDate) params.set('endDate', filters.endDate);
        setSearchParams(params);
        loadData();
    };

    const handleClear = () => {
        setFilters({ startDate: '', endDate: '' });
        setSearchParams({});
        setTimeout(loadData, 100);
    };

    const getStatusBadge = (status) => {
        const config = {
            SOLVED: 'bg-green-100 text-green-800',
            NEW: 'bg-blue-100 text-blue-800',
            EXPIRED: 'bg-red-100 text-red-800',
            IN_PROGRESS: 'bg-yellow-100 text-yellow-800',
            ON_PROGRESS: 'bg-yellow-100 text-yellow-800',
            OPEN: 'bg-yellow-100 text-yellow-800'
        };
        return config[status] || 'bg-gray-100 text-gray-800';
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
            <div>
                <div className="text-xs uppercase text-gray-500 font-semibold">Reports</div>
                <h4 className="text-2xl font-bold text-gray-900">Performance Report</h4>
                <p className="text-gray-600">SLA metrics, response times, and resolution times analysis.</p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <form onSubmit={handleFilter} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Start Date</label>
                        <input
                            type="date"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            value={filters.startDate}
                            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">End Date</label>
                        <input
                            type="date"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            value={filters.endDate}
                            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                        />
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
                            onClick={handleClear}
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
                    <div className="text-sm text-gray-500 mb-1">Total Tickets</div>
                    <div className="text-3xl font-bold">{stats?.total || 0}</div>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <div className="text-sm text-gray-500 mb-1">Avg Response Time</div>
                    <div className="text-3xl font-bold text-blue-600">{stats?.avgResponseTime || 0}h</div>
                    <div className="text-xs text-gray-500 mt-1">Target: 24h</div>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <div className="text-sm text-gray-500 mb-1">Avg Resolution Time</div>
                    <div className="text-3xl font-bold text-green-600">{stats?.avgResolutionTime || 0}h</div>
                    <div className="text-xs text-gray-500 mt-1">Target: 72h</div>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <div className="text-sm text-gray-500 mb-1">SLA Compliance</div>
                    <div className="text-3xl font-bold text-blue-600">{stats?.slaResponseRate || 0}%</div>
                    <div className="text-xs text-gray-500 mt-1">Response SLA Met</div>
                </div>
            </div>

            {/* SLA Progress Bars */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <h5 className="font-semibold mb-3">Response Time SLA</h5>
                    <div className="flex justify-between items-center mb-2">
                        <span>Met Target (≤24h)</span>
                        <span className="font-bold text-green-600">
                            {stats?.slaResponseMet || 0} / {stats?.withResponse || 0}
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-6">
                        <div
                            className="bg-green-500 h-6 rounded-full flex items-center justify-center text-white text-xs font-semibold"
                            style={{ width: `${Math.min(stats?.slaResponseRate || 0, 100)}%` }}
                        >
                            {stats?.slaResponseRate || 0}%
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <h5 className="font-semibold mb-3">Resolution Time SLA</h5>
                    <div className="flex justify-between items-center mb-2">
                        <span>Met Target (≤72h)</span>
                        <span className="font-bold text-green-600">
                            {stats?.slaResolutionMet || 0} / {stats?.resolved || 0}
                        </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-6">
                        <div
                            className="bg-green-500 h-6 rounded-full flex items-center justify-center text-white text-xs font-semibold"
                            style={{ width: `${Math.min(stats?.slaResolutionRate || 0, 100)}%` }}
                        >
                            {stats?.slaResolutionRate || 0}%
                        </div>
                    </div>
                </div>
            </div>

            {/* Tickets Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                    <h5 className="font-semibold">Ticket Details</h5>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Ticket ID</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Type</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Priority</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Status</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Assigned To</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Created</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {tickets.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                                        No tickets found.
                                    </td>
                                </tr>
                            ) : (
                                tickets.map((ticket) => (
                                    <tr key={ticket._id} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 text-sm">
                                            <Link
                                                to={`/Ticket/${ticket._id}`}
                                                className="font-mono text-blue-600 hover:underline"
                                            >
                                                #{ticket._id.toString().slice(-6).toUpperCase()}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-900">
                                            {ticket.type?.name || 'N/A'}
                                        </td>
                                        <td className="px-4 py-3 text-sm">
                                            {ticket.priority ? (
                                                <span
                                                    className="px-2 py-1 rounded-full text-xs font-semibold text-white"
                                                    style={{ backgroundColor: ticket.priority.color }}
                                                >
                                                    {ticket.priority.name}
                                                </span>
                                            ) : (
                                                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-200 text-gray-700">
                                                    Not Set
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-sm">
                                            <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusBadge(ticket.status)}`}>
                                                {ticket.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-sm">
                                            {ticket.assignedTo && ticket.assignedTo.length > 0 ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {ticket.assignedTo.map((emp, idx) => (
                                                        <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs border">
                                                            {emp.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-gray-400 text-xs">Unassigned</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-500">
                                            {new Date(ticket.created_at).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {pagination.totalPages > 1 && (
                    <div className="p-4 border-t border-gray-200 flex justify-center">
                        <div className="flex gap-2">
                            <button
                                onClick={() => {
                                    const params = new URLSearchParams(searchParams);
                                    params.set('page', Math.max(1, pagination.currentPage - 1).toString());
                                    setSearchParams(params);
                                }}
                                disabled={pagination.currentPage === 1}
                                className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                            >
                                Previous
                            </button>
                            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
                                <button
                                    key={page}
                                    onClick={() => {
                                        const params = new URLSearchParams(searchParams);
                                        params.set('page', page.toString());
                                        setSearchParams(params);
                                    }}
                                    className={`px-3 py-1 border rounded-lg ${
                                        pagination.currentPage === page
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'border-gray-300 hover:bg-gray-50'
                                    }`}
                                >
                                    {page}
                                </button>
                            ))}
                            <button
                                onClick={() => {
                                    const params = new URLSearchParams(searchParams);
                                    params.set('page', Math.min(pagination.totalPages, pagination.currentPage + 1).toString());
                                    setSearchParams(params);
                                }}
                                disabled={pagination.currentPage === pagination.totalPages}
                                className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PerformanceReport;
