import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { User, Phone, Building, Briefcase } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import Select from 'react-select';

const EmployeePerformanceReport = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [loading, setLoading] = useState(true);
    const [employeeStats, setEmployeeStats] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [filters, setFilters] = useState({
        startDate: searchParams.get('startDate') || '',
        endDate: searchParams.get('endDate') || '',
        employeeId: searchParams.get('employeeId') || null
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
            if (filters.employeeId) params.append('employeeId', filters.employeeId);

            const response = await api.get(`/reports/employee-performance?${params.toString()}`);
            const data = response.data?.data;
            setEmployeeStats(data?.employeeStats || []);
            setEmployees(data?.employees || []);
        } catch (error) {
            console.error('Error loading employee performance:', error);
            toast.error('Failed to load employee performance report');
        } finally {
            setLoading(false);
        }
    };

    const handleFilter = (e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        if (filters.startDate) params.set('startDate', filters.startDate);
        if (filters.endDate) params.set('endDate', filters.endDate);
        if (filters.employeeId) params.set('employeeId', filters.employeeId);
        setSearchParams(params);
        loadData();
    };

    const handleClear = () => {
        setFilters({ startDate: '', endDate: '', employeeId: null });
        setSearchParams({});
        setTimeout(loadData, 100);
    };

    const employeeOptions = employees.map(emp => ({
        value: emp._id,
        label: `${emp.name} - ${emp.phone}`
    }));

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
                <h4 className="text-2xl font-bold text-gray-900">Employee Performance Report</h4>
                <p className="text-gray-600">Individual employee ticket statistics and performance metrics.</p>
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
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Employee</label>
                        <Select
                            value={employeeOptions.find(opt => opt.value === filters.employeeId) || null}
                            onChange={(option) => setFilters({ ...filters, employeeId: option?.value || null })}
                            options={employeeOptions}
                            placeholder="All Employees"
                            isClearable
                        />
                    </div>
                    <div className="flex items-end gap-2">
                        <button
                            type="submit"
                            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            Filter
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

            {/* Employee Stats Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                    <h5 className="font-semibold">Employee Statistics</h5>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Employee</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Phone</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Center</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Department</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Total Assigned</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Solved</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">In Progress</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Solve Rate</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Avg Resolution Time</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {employeeStats.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                                        No data found.
                                    </td>
                                </tr>
                            ) : (
                                employeeStats.map((stat, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 font-semibold text-gray-900">
                                            {stat.employee.name}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600">
                                            {stat.employee.phone}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600">
                                            {stat.employee.center_id?.name || 'N/A'}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600">
                                            {stat.employee.department_id?.name || 'N/A'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-semibold">
                                                {stat.totalAssigned}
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
                                            <span className={`font-semibold ${
                                                parseFloat(stat.solveRate) >= 80 ? 'text-green-600' :
                                                parseFloat(stat.solveRate) >= 60 ? 'text-yellow-600' :
                                                'text-red-600'
                                            }`}>
                                                {stat.solveRate}%
                                            </span>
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

export default EmployeePerformanceReport;
