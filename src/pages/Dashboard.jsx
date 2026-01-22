import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { Calendar, TrendingUp } from 'lucide-react';

const Dashboard = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState({
        totalTickets: 0,
        solvedTickets: 0,
        unsolvedTickets: 0,
        progressPercentage: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardStats();
    }, []);

    const loadDashboardStats = async () => {
        try {
            const response = await api.get('/dashboard/stats');
            const data = response.data?.data;
            if (data) {
                setStats({
                    totalTickets: data.totalTickets || 0,
                    solvedTickets: data.solvedTickets || 0,
                    unsolvedTickets: data.unsolvedTickets || 0,
                    progressPercentage: data.progressPercentage || 0
                });
            }
        } catch (error) {
            console.error('Error loading dashboard stats:', error);
            // Set default values on error
            setStats({
                totalTickets: 0,
                solvedTickets: 0,
                unsolvedTickets: 0,
                progressPercentage: 0
            });
        } finally {
            setLoading(false);
        }
    };

    const isAdmin = user?.role === 'admin' || user?.role === 0;

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-sm uppercase font-semibold opacity-90">Dashboard</p>
                        <h1 className="text-3xl font-bold mt-1">Example dashboard overview and content summary</h1>
                        <p className="mt-2 opacity-90">Use this template to monitor tickets and operational KPIs.</p>
                    </div>
                    <button className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg flex items-center gap-2 backdrop-blur-sm">
                        <Calendar size={18} />
                        Today
                    </button>
                </div>
            </div>

            {/* Welcome Card and Progress Tracker */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 bg-white rounded-xl shadow-lg p-6">
                    <h5 className="font-bold text-lg mb-3">Welcome to Ticketing Portal</h5>
                    <p className="text-gray-600 mb-4">Browse prebuilt app pages, components, and utilities.</p>
                    <div className="flex gap-3 items-center">
                        <div className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center">
                            <i className="bi bi-person-workspace text-xl"></i>
                        </div>
                        <div>
                            <div className="font-semibold text-sm">Logged in as</div>
                            <div className="text-gray-600 text-sm">{user?.name || user?.username || 'User'} ({isAdmin ? 'Admin' : 'SubAdmin'})</div>
                        </div>
                    </div>
                </div>
                <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6">
                    <h6 className="font-bold mb-4">Progress Tracker</h6>
                    <div className="mb-3">
                        <div className="flex justify-between text-sm mb-2">
                            <span>My Ticket Progress</span>
                            <span className="font-semibold">{stats.progressPercentage}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-8 overflow-hidden">
                            <div
                                className="bg-gradient-to-r from-blue-500 to-purple-600 h-full flex items-center justify-center text-white font-semibold text-sm transition-all duration-500"
                                style={{ width: `${stats.progressPercentage}%` }}
                            >
                                {stats.solvedTickets} / {stats.totalTickets} Solved
                            </div>
                        </div>
                        <div className="text-sm text-gray-600 mt-2">
                            {stats.solvedTickets} out of {stats.totalTickets} assigned tickets completed
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <div className="text-gray-600 text-sm mb-2">Total Tickets</div>
                    <div className="text-5xl font-bold mb-2">{stats.totalTickets}</div>
                    <div className="text-sm text-gray-500">
                        {isAdmin
                            ? 'All tickets across Admin, Customer, and System.'
                            : 'Tickets assigned to you.'}
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <div className="text-gray-600 text-sm mb-2">Total Tickets Solved</div>
                    <div className="text-5xl font-bold text-green-600 mb-2">{stats.solvedTickets}</div>
                    <div className="text-sm text-gray-500">Tickets with status SOLVED.</div>
                </div>
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <div className="text-gray-600 text-sm mb-2">Total Tickets Unsolved</div>
                    <div className="text-5xl font-bold text-red-600 mb-2">{stats.unsolvedTickets}</div>
                    <div className="text-sm text-gray-500">NEW, OPEN, IN_PROGRESS, CLOSED, or EXPIRED.</div>
                </div>
            </div>

        </div>
    );
};

export default Dashboard;
