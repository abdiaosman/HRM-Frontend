import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, MapPin, Users, Briefcase, FolderTree, User, Calendar, Eye, ChevronRight } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import Modal from '../../components/common/Modal';

const OrganizationalReport = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({
        regions: [],
        zones: [],
        centers: [],
        departments: [],
        sections: [],
        employees: []
    });
    const [filters, setFilters] = useState({
        startDate: searchParams.get('startDate') || '',
        endDate: searchParams.get('endDate') || ''
    });
    const [activeTab, setActiveTab] = useState('regions');
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [detailData, setDetailData] = useState(null);
    const [detailType, setDetailType] = useState('');

    useEffect(() => {
        loadData();
    }, [searchParams]);

    const loadData = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);

            const response = await api.get(`/reports/organizational?${params.toString()}`);
            setData(response.data?.data || {
                regions: [],
                zones: [],
                centers: [],
                departments: [],
                sections: [],
                employees: []
            });
        } catch (error) {
            console.error('Error loading organizational report:', error);
            toast.error('Failed to load organizational report');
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

    const viewDetails = async (item, type) => {
        try {
            // Fetch detailed tickets for this item
            const params = new URLSearchParams();
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);
            
            // Build query based on type
            let employeeIds = [];
            if (type === 'employee') {
                employeeIds = [item._id];
            } else if (type === 'section') {
                const employeesRes = await api.get(`/employees?section_id=${item._id}&limit=1000`);
                employeeIds = (employeesRes.data?.data || []).map(e => e._id);
            } else if (type === 'department') {
                const employeesRes = await api.get(`/employees?department_id=${item._id}&limit=1000`);
                employeeIds = (employeesRes.data?.data || []).map(e => e._id);
            } else if (type === 'center') {
                const employeesRes = await api.get(`/employees?center_id=${item._id}&limit=1000`);
                employeeIds = (employeesRes.data?.data || []).map(e => e._id);
            } else if (type === 'zone') {
                const employeesRes = await api.get(`/employees?zone_id=${item._id}&limit=1000`);
                employeeIds = (employeesRes.data?.data || []).map(e => e._id);
            } else if (type === 'region') {
                // Get zones in region, then centers, then employees
                const zonesRes = await api.get(`/settings/zones?regionId=${item._id}&limit=1000`);
                const zones = zonesRes.data?.data || [];
                const centerIds = [];
                for (const zone of zones) {
                    const centersRes = await api.get(`/settings/centers?zoneId=${zone._id}&limit=1000`);
                    const centers = centersRes.data?.data || [];
                    centerIds.push(...centers.map(c => c._id));
                }
                // Get employees for all centers
                for (const centerId of centerIds) {
                    const employeesRes = await api.get(`/employees?center_id=${centerId}&limit=1000`);
                    employeeIds.push(...(employeesRes.data?.data || []).map(e => e._id));
                }
            }

            if (employeeIds.length === 0) {
                setDetailData({ tickets: [], item, type, completed: [], inProgress: [], expired: [] });
                setDetailType(type);
                setDetailModalOpen(true);
                return;
            }

            // Fetch all tickets in date range and filter by employee IDs client-side
            const ticketsRes = await api.get(`/tickets?${params.toString()}&limit=1000`);
            const allTickets = ticketsRes.data?.data || [];
            
            // Filter tickets assigned to any of the employee IDs
            const employeeIdSet = new Set(employeeIds.map(id => id.toString()));
            const filteredTickets = allTickets.filter(ticket => 
                ticket.assignedTo && ticket.assignedTo.some(assigned => {
                    const assignedId = typeof assigned === 'object' ? assigned._id?.toString() : assigned?.toString();
                    return assignedId && employeeIdSet.has(assignedId);
                })
            );

            // Filter by status
            const completed = filteredTickets.filter(t => t.status === 'SOLVED');
            const inProgress = filteredTickets.filter(t => ['OPEN', 'IN_PROGRESS', 'ON_PROGRESS'].includes(t.status));
            const expired = filteredTickets.filter(t => t.status === 'EXPIRED');

            setDetailData({
                item,
                type,
                tickets: filteredTickets,
                completed,
                inProgress,
                expired
            });
            setDetailType(type);
            setDetailModalOpen(true);
        } catch (error) {
            console.error('Error loading details:', error);
            toast.error('Failed to load ticket details');
        }
    };

    const tabs = [
        { id: 'regions', label: 'Regions', icon: MapPin, data: data.regions },
        { id: 'zones', label: 'Zones', icon: Building2, data: data.zones },
        { id: 'centers', label: 'Centers', icon: Building2, data: data.centers },
        { id: 'departments', label: 'Departments', icon: Briefcase, data: data.departments },
        { id: 'sections', label: 'Sections', icon: FolderTree, data: data.sections },
        { id: 'employees', label: 'Employees', icon: User, data: data.employees }
    ];

    const renderTable = (items, type) => {
        if (loading) {
            return (
                <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                </tr>
            );
        }

        if (items.length === 0) {
            return (
                <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500">No data found.</td>
                </tr>
            );
        }

        return items.map((item) => (
            <tr key={item._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {item.name}
                </td>
                {type === 'zones' && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {item.region || 'N/A'}
                    </td>
                )}
                {type === 'centers' && (
                    <>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {item.zone || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {item.region || 'N/A'}
                        </td>
                    </>
                )}
                {type === 'employees' && (
                    <>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {item.phone || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {item.region || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {item.zone || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {item.center || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {item.department || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {item.section || 'N/A'}
                        </td>
                    </>
                )}
                <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                        {item.completed || 0}
                    </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                        {item.inProgress || 0}
                    </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                        {item.expired || 0}
                    </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {item.total || 0}
                    </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                        onClick={() => viewDetails(item, type)}
                        className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                    >
                        <Eye size={16} />
                        View Details
                    </button>
                </td>
            </tr>
        ));
    };

    const getTableHeaders = (type) => {
        const baseHeaders = ['Name'];
        if (type === 'zones') {
            return [...baseHeaders, 'Region', 'Completed', 'In Progress', 'Expired', 'Total', 'Actions'];
        }
        if (type === 'centers') {
            return [...baseHeaders, 'Zone', 'Region', 'Completed', 'In Progress', 'Expired', 'Total', 'Actions'];
        }
        if (type === 'employees') {
            return [...baseHeaders, 'Phone', 'Region', 'Zone', 'Center', 'Department', 'Section', 'Completed', 'In Progress', 'Expired', 'Total', 'Actions'];
        }
        return [...baseHeaders, 'Completed', 'In Progress', 'Expired', 'Total', 'Actions'];
    };

    const currentTab = tabs.find(t => t.id === activeTab);

    return (
        <div className="space-y-6">
            <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Reports</p>
                <h1 className="text-2xl font-bold text-gray-900">Organizational Structure Report</h1>
                <p className="text-gray-600 mt-1">View ticket statistics by organizational hierarchy.</p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <form onSubmit={handleFilter} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Start Date</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="date"
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                value={filters.startDate}
                                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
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
                                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                            />
                        </div>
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

            {/* Clickable Category Labels (replacing tabs) */}
            <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex flex-wrap gap-3">
                    {tabs.map((tab) => {
                        const IconComponent = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                                    activeTab === tab.id
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                            >
                                <IconComponent size={18} />
                                {tab.label}
                                <span className={`ml-2 px-2 py-1 text-xs font-semibold rounded-full ${
                                    activeTab === tab.id
                                        ? 'bg-white text-blue-600'
                                        : 'bg-gray-200 text-gray-600'
                                }`}>
                                    {tab.data.length}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                {getTableHeaders(activeTab).map((header) => (
                                    <th
                                        key={header}
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                                    >
                                        {header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {renderTable(currentTab?.data || [], activeTab)}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Detail Modal */}
            <Modal
                isOpen={detailModalOpen}
                onClose={() => {
                    setDetailModalOpen(false);
                    setDetailData(null);
                }}
                title={`Ticket Details - ${detailData?.item?.name || ''}`}
                size="xl"
            >
                {detailData && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-4">
                            <div className="bg-green-50 p-4 rounded-lg">
                                <p className="text-sm text-gray-600">Completed</p>
                                <p className="text-2xl font-bold text-green-600">{detailData.completed?.length || 0}</p>
                            </div>
                            <div className="bg-yellow-50 p-4 rounded-lg">
                                <p className="text-sm text-gray-600">In Progress</p>
                                <p className="text-2xl font-bold text-yellow-600">{detailData.inProgress?.length || 0}</p>
                            </div>
                            <div className="bg-red-50 p-4 rounded-lg">
                                <p className="text-sm text-gray-600">Expired</p>
                                <p className="text-2xl font-bold text-red-600">{detailData.expired?.length || 0}</p>
                            </div>
                        </div>

                        <div className="max-h-96 overflow-y-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 sticky top-0">
                                    <tr>
                                        <th className="px-4 py-2 text-left">Ticket ID</th>
                                        <th className="px-4 py-2 text-left">Title</th>
                                        <th className="px-4 py-2 text-left">Status</th>
                                        <th className="px-4 py-2 text-left">Priority</th>
                                        <th className="px-4 py-2 text-left">Created</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {detailData.tickets && detailData.tickets.length > 0 ? (
                                        detailData.tickets.map((ticket) => (
                                            <tr key={ticket._id} className="hover:bg-gray-50">
                                                <td className="px-4 py-2 font-mono text-xs">
                                                    {ticket._id.toString().slice(-6).toUpperCase()}
                                                </td>
                                                <td className="px-4 py-2">{ticket.title}</td>
                                                <td className="px-4 py-2">
                                                    <span className={`px-2 py-1 text-xs rounded-full ${
                                                        ticket.status === 'SOLVED' ? 'bg-green-100 text-green-800' :
                                                        ['OPEN', 'IN_PROGRESS', 'ON_PROGRESS'].includes(ticket.status) ? 'bg-yellow-100 text-yellow-800' :
                                                        ticket.status === 'EXPIRED' ? 'bg-red-100 text-red-800' :
                                                        'bg-gray-100 text-gray-800'
                                                    }`}>
                                                        {ticket.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2">
                                                    {ticket.priority ? (
                                                        <span
                                                            className="px-2 py-1 text-xs rounded-full text-white"
                                                            style={{ backgroundColor: ticket.priority.color }}
                                                        >
                                                            {ticket.priority.name}
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-400">N/A</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-2 text-gray-500">
                                                    {new Date(ticket.created_at).toLocaleDateString()}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                                                No tickets found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default OrganizationalReport;
