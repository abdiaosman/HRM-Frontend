import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building, Briefcase } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import Select from 'react-select';

const DepartmentCenterReport = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [loading, setLoading] = useState(true);
    const [centerStats, setCenterStats] = useState([]);
    const [departmentStats, setDepartmentStats] = useState([]);
    const [centers, setCenters] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [filters, setFilters] = useState({
        startDate: searchParams.get('startDate') || '',
        endDate: searchParams.get('endDate') || '',
        centerId: searchParams.get('centerId') || null,
        departmentId: searchParams.get('departmentId') || null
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
            if (filters.centerId) params.append('centerId', filters.centerId);
            if (filters.departmentId) params.append('departmentId', filters.departmentId);

            const response = await api.get(`/reports/department-center?${params.toString()}`);
            const data = response.data?.data;
            setCenterStats(data?.centerStats || []);
            setDepartmentStats(data?.departmentStats || []);
            setCenters(data?.centers || []);
            setDepartments(data?.departments || []);
        } catch (error) {
            console.error('Error loading department/center report:', error);
            toast.error('Failed to load department & center report');
        } finally {
            setLoading(false);
        }
    };

    const handleFilter = (e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        if (filters.startDate) params.set('startDate', filters.startDate);
        if (filters.endDate) params.set('endDate', filters.endDate);
        if (filters.centerId) params.set('centerId', filters.centerId);
        if (filters.departmentId) params.set('departmentId', filters.departmentId);
        setSearchParams(params);
        loadData();
    };

    const handleClear = () => {
        setFilters({ startDate: '', endDate: '', centerId: null, departmentId: null });
        setSearchParams({});
        setTimeout(loadData, 100);
    };

    const centerOptions = centers.map(c => ({ value: c._id, label: c.name }));
    const departmentOptions = departments.map(d => ({ value: d._id, label: d.name }));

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
                <h4 className="text-2xl font-bold text-gray-900">Department & Center Report</h4>
                <p className="text-gray-600">Ticket statistics by department and center.</p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <form onSubmit={handleFilter} className="grid grid-cols-1 md:grid-cols-5 gap-4">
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
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Center</label>
                        <Select
                            value={centerOptions.find(opt => opt.value === filters.centerId) || null}
                            onChange={(option) => setFilters({ ...filters, centerId: option?.value || null })}
                            options={centerOptions}
                            placeholder="All Centers"
                            isClearable
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Department</label>
                        <Select
                            value={departmentOptions.find(opt => opt.value === filters.departmentId) || null}
                            onChange={(option) => setFilters({ ...filters, departmentId: option?.value || null })}
                            options={departmentOptions}
                            placeholder="All Departments"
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

            {/* Center Stats */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                    <h5 className="font-semibold flex items-center">
                        <Building className="mr-2" size={20} />
                        Center Statistics
                    </h5>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Center</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Zone</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Total</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Solved</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">In Progress</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Solve Rate</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {centerStats.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                                        No data found.
                                    </td>
                                </tr>
                            ) : (
                                centerStats.map((stat, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 font-semibold">{stat.center.name}</td>
                                        <td className="px-4 py-3 text-sm text-gray-600">
                                            {stat.center.zone_id?.name || 'N/A'}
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
                                        <td className="px-4 py-3 text-center font-semibold">
                                            {stat.solveRate}%
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Department Stats */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                    <h5 className="font-semibold flex items-center">
                        <Briefcase className="mr-2" size={20} />
                        Department Statistics
                    </h5>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Department</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Total</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Solved</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">In Progress</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Solve Rate</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {departmentStats.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                                        No data found.
                                    </td>
                                </tr>
                            ) : (
                                departmentStats.map((stat, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 font-semibold">{stat.department.name}</td>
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
                                        <td className="px-4 py-3 text-center font-semibold">
                                            {stat.solveRate}%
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

export default DepartmentCenterReport;
