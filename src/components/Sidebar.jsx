import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
    ChevronDown,
    LogOut,
    Menu,
    X
} from 'lucide-react';
import api from '../services/api';

// Map Bootstrap icons to Lucide icons
const iconMap = {
    'bi-layout-text-sidebar': 'LayoutDashboard',
    'bi-speedometer2': 'Gauge',
    'bi-ticket': 'Ticket',
    'bi-people': 'Users',
    'bi-shield-check': 'Shield',
    'bi-file-text': 'FileText',
    'bi-gear': 'Settings',
    'bi-graph-up': 'TrendingUp',
    'bi-circle': 'Circle',
    'bi-person': 'User',
    'bi-person-plus': 'UserPlus',
    'bi-list-ul': 'List',
    'bi-folder': 'Folder',
    'bi-calendar': 'Calendar',
    'bi-bar-chart': 'BarChart',
    'bi-pie-chart': 'PieChart',
    'bi-clock': 'Clock',
    'bi-building': 'Building',
    'bi-upload': 'Upload',
    'bi-download': 'Download',
};

// Fallback icon component
const DefaultIcon = ({ className }) => (
    <div className={`w-4 h-4 rounded-full bg-gray-300 ${className}`} />
);

const Sidebar = () => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [navigation, setNavigation] = useState([]);
    const [expandedSections, setExpandedSections] = useState({});
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchNavigation();
    }, [user]);

    useEffect(() => {
        // Auto-expand section containing active route
        navigation.forEach((section, index) => {
            const hasActiveLink = section.items?.some(item => item.href === location.pathname);
            if (hasActiveLink) {
                setExpandedSections(prev => ({ ...prev, [index]: true }));
            }
        });
    }, [location.pathname, navigation]);

    const fetchNavigation = async () => {
        try {
            const response = await api.get('/navigation');
            setNavigation(response.data?.data || []);
        } catch (error) {
            console.error('Error fetching navigation:', error);
            setNavigation([]);
        } finally {
            setLoading(false);
        }
    };

    const toggleSection = (index) => {
        setExpandedSections(prev => ({ ...prev, [index]: !prev[index] }));
    };

    const getUserInitial = () => {
        return (user?.name || user?.username || 'U').charAt(0).toUpperCase();
    };

    const getUserRole = () => {
        return user?.role === 'admin' || user?.role === 0 ? 'Admin' : 'Subadmin';
    };

    const getIconComponent = (iconClass) => {
        // If it's already a Lucide icon name, try to import it
        if (iconClass && !iconClass.startsWith('bi-')) {
            try {
                // Try to dynamically import from lucide-react
                const iconName = iconClass.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '');
                return DefaultIcon;
            } catch {
                return DefaultIcon;
            }
        }
        
        // Map Bootstrap icon to a simple display
        const iconName = iconMap[iconClass] || 'Circle';
        return DefaultIcon;
    };

    if (loading) {
        return (
            <aside className="fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 flex flex-col">
                <div className="flex-1 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
            </aside>
        );
    }

    return (
        <>
            {/* Mobile menu button */}
            <button
                onClick={() => setIsMobileOpen(!isMobileOpen)}
                className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-white shadow-lg"
            >
                {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Overlay */}
            {isMobileOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
                    onClick={() => setIsMobileOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 bg-white border-r border-gray-200
          flex flex-col
          transform transition-transform duration-300 ease-in-out
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
            >
                {/* Header */}
                <div className="p-4 border-b border-gray-200 flex items-center">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-sm">T</span>
                    </div>
                    <span className="ml-3 font-bold text-lg">Ticketing</span>
                </div>

                {/* User Info */}
                {user && (
                    <div className="p-4 border-b border-gray-200">
                        <div className="flex items-center">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                                {getUserInitial()}
                            </div>
                            <div className="ml-3 flex-1 min-w-0">
                                <div className="font-semibold text-sm truncate">
                                    {user.name || user.username || 'User'}
                                </div>
                                <span className={`inline-block px-2 py-0.5 text-xs rounded ${getUserRole() === 'Admin'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-gray-100 text-gray-700'
                                    }`}>
                                    {getUserRole()}
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto p-4">
                    {navigation.length === 0 ? (
                        <div className="text-center text-gray-500 text-sm py-8">
                            No navigation items available
                        </div>
                    ) : (
                        navigation.map((section, index) => (
                            <div key={index} className="mb-2">
                                <button
                                    onClick={() => toggleSection(index)}
                                    className="w-full flex items-center justify-between px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                                >
                                    <div className="flex items-center">
                                        <span className="text-blue-600 mr-2">
                                            <i className={section.icon || 'bi-circle'}></i>
                                        </span>
                                        <span>{section.label}</span>
                                    </div>
                                    <ChevronDown
                                        size={16}
                                        className={`transition-transform ${expandedSections[index] ? 'rotate-180' : ''
                                            }`}
                                    />
                                </button>

                                {expandedSections[index] && section.items && (
                                    <div className="mt-1 ml-4 space-y-1">
                                        {section.items.map((item, itemIndex) => (
                                            <Link
                                                key={itemIndex}
                                                to={item.href}
                                                onClick={() => setIsMobileOpen(false)}
                                                className={`
                        flex items-center px-3 py-2 text-sm rounded-lg transition-colors
                        ${location.pathname === item.href
                                                        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                                                        : 'text-gray-600 hover:bg-gray-50'
                                                    }
                      `}
                                            >
                                                <span className="mr-2">
                                                    <i className={item.icon || 'bi-circle'}></i>
                                                </span>
                                                <span>{item.label}</span>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </nav>

                {/* Logout */}
                <div className="p-4 border-t border-gray-200">
                    <button
                        onClick={async () => {
                            await logout();
                            navigate('/login');
                        }}
                        className="w-full flex items-center justify-center px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                        <LogOut size={18} />
                        <span className="ml-2">Logout</span>
                    </button>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
