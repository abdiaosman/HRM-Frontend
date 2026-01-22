import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const PriorityAnalysis = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [loading, setLoading] = useState(true);
    const [priorityStats, setPriorityStats] = useState([]);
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

            const response = await api.get(`/reports/priority-analysis?${params.toString()}`);
            const data = response.data?.data;
            setPriorityStats(data?.priorityStats || []);
        } catch (error) {
            console.error('Error loading priority analysis:', error);
            toast.error('Failed to load priority analysis');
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
                <h4 className="text-2xl font-bold text-gray-900">Priority Analysis Report</h4>
                <p className="text-gray-600">Ticket distribution and performance metrics by priority level.</p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <form onSubmit={handleFilter} className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

            {/* Priority Stats Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                    <h5 className="font-semibold">Priority Statistics</h5>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Priority</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Total</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Solved</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">In Progress</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Expired</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Solve Rate</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Avg Resolution Time</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {priorityStats.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                                        No data found.
                                    </td>
                                </tr>
                            ) : (
                                priorityStats.map((stat, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                        <td className="px-4 py-3">
                                            <span
                                                className="px-3 py-1 rounded-full text-xs font-semibold text-white"
                                                style={{ backgroundColor: stat.priority.color }}
                                            >
                                                {stat.priority.name}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-semibold">
                                                {stat.total}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold">
                                                {stat.solved}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-semibold">
                                                {stat.inProgress}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">
                                                {stat.expired}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="font-semibold">{stat.solveRate}%</span>
                                        </td>
                                        <td className="px-4 py-3 text-center text-sm text-gray-600">
                                            {stat.avgResolutionTime}h
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PriorityAnalysis;
