import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tag, TrendingUp } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const TicketTypeAnalysis = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [loading, setLoading] = useState(true);
    const [typeStats, setTypeStats] = useState([]);
    const [trendData, setTrendData] = useState([]);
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

            const response = await api.get(`/reports/ticket-type-analysis?${params.toString()}`);
            const data = response.data?.data;
            setTypeStats(data?.typeStats || []);
            setTrendData(data?.trendData || []);
        } catch (error) {
            console.error('Error loading ticket type analysis:', error);
            toast.error('Failed to load ticket type analysis');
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
                <h4 className="text-2xl font-bold text-gray-900">Ticket Type Analysis</h4>
                <p className="text-gray-600">Distribution and trends analysis by ticket type.</p>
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

            {/* Type Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {typeStats.map((stat, idx) => (
                    <div key={idx} className="bg-white rounded-xl shadow-lg p-6">
                        <div className="flex items-center mb-4">
                            <Tag className="text-blue-500 mr-2" size={20} />
                            <h5 className="font-semibold text-lg">{stat.type.name}</h5>
                        </div>
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Total</span>
                                <span className="font-semibold">{stat.total}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Solved</span>
                                <span className="font-semibold text-green-600">{stat.solved}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">In Progress</span>
                                <span className="font-semibold text-yellow-600">{stat.inProgress}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">New</span>
                                <span className="font-semibold text-blue-600">{stat.new}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Expired</span>
                                <span className="font-semibold text-red-600">{stat.expired}</span>
                            </div>
                            <div className="mt-3 pt-3 border-t">
                                <div className="flex justify-between mb-1">
                                    <span className="text-sm font-semibold">Solve Rate</span>
                                    <span className="font-semibold">{stat.solveRate}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                        className="bg-green-500 h-2 rounded-full"
                                        style={{ width: `${Math.min(parseFloat(stat.solveRate), 100)}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Trend Table */}
            {trendData.length > 0 && (
                <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                    <div className="p-4 border-b border-gray-200">
                        <h5 className="font-semibold flex items-center">
                            <TrendingUp className="mr-2" size={20} />
                            6-Month Trend
                        </h5>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Month</th>
                                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Ticket Count</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {trendData.map((trend, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 text-sm font-semibold">{trend.month}</td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded text-sm font-semibold">
                                                {trend.count}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TicketTypeAnalysis;
