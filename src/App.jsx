import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ToastProvider from './components/ToastProvider';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CreateIssue from './pages/CreateIssue';
import AdminIssues from './pages/AdminIssues';
import CustomerIssues from './pages/CustomerIssues';
import SystemIssues from './pages/SystemIssues';
import AssignIssues from './pages/AssignIssues';
import SystemCatalog from './pages/SystemCatalog';
import SystemTemplates from './pages/SystemTemplates';
import Employees from './pages/Employees';
import UploadExcel from './pages/UploadExcel';
import Admins from './pages/Admins';
import Pages from './pages/Pages';
import Roles from './pages/Roles';
import Reports from './pages/Reports';
import PerformanceReport from './pages/reports/PerformanceReport';
import EmployeePerformanceReport from './pages/reports/EmployeePerformanceReport';
import TicketTypeAnalysis from './pages/reports/TicketTypeAnalysis';
import PriorityAnalysis from './pages/reports/PriorityAnalysis';
import TimeTrends from './pages/reports/TimeTrends';
import DepartmentCenterReport from './pages/reports/DepartmentCenterReport';
import OrganizationalReport from './pages/reports/OrganizationalReport';
import Settings from './pages/Settings';
import TicketCreate from './pages/TicketCreate';
import TicketManage from './pages/TicketManage';
import TicketChat from './pages/TicketChat';
import TicketTypes from './pages/TicketTypes';
import TicketPriority from './pages/TicketPriority';
import SettingsRegions from './pages/SettingsRegions';
import SettingsZones from './pages/SettingsZones';
import SettingsCenters from './pages/SettingsCenters';
import SettingsDepartments from './pages/SettingsDepartments';
import SettingsSections from './pages/SettingsSections';

function App() {
  return (
    <AuthProvider>
      <ToastProvider />
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            
            {/* Ticket Routes - Specific routes first to avoid conflicts */}
            <Route path="/Ticket/create" element={<TicketCreate />} />
            <Route path="/Ticket/manage" element={<TicketManage />} />
            <Route path="/Ticket/types" element={<TicketTypes />} />
            <Route path="/Ticket/priority" element={<TicketPriority />} />
            <Route path="/Ticket/:id" element={<TicketChat />} />
            
            {/* Legacy Issue Routes */}
            <Route path="/issues/create" element={<CreateIssue />} />
            <Route path="/issues/admin" element={<AdminIssues />} />
            <Route path="/issues/customer" element={<CustomerIssues />} />
            <Route path="/issues/system" element={<SystemIssues />} />
            <Route path="/issues/assign" element={<AssignIssues />} />
            
            {/* System Routes */}
            <Route path="/system/catalog" element={<SystemCatalog />} />
            <Route path="/system/templates" element={<SystemTemplates />} />
            
            {/* Employee Routes */}
            <Route path="/employees" element={<Employees />} />
            <Route path="/employees/upload-excel" element={<UploadExcel />} />
            
            {/* Admin Routes */}
            <Route path="/admins" element={<Admins />} />
            <Route path="/pages" element={<Pages />} />
            <Route path="/roles" element={<Roles />} />
            
            {/* Reports Routes */}
            <Route path="/reports" element={<Reports />} />
            <Route path="/reports/performance" element={<PerformanceReport />} />
            <Route path="/reports/employee-performance" element={<EmployeePerformanceReport />} />
            <Route path="/reports/ticket-type-analysis" element={<TicketTypeAnalysis />} />
            <Route path="/reports/priority-analysis" element={<PriorityAnalysis />} />
            <Route path="/reports/time-trends" element={<TimeTrends />} />
            <Route path="/reports/department-center" element={<DepartmentCenterReport />} />
            <Route path="/reports/organizational" element={<OrganizationalReport />} />
            
            {/* Settings Routes */}
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/regions" element={<SettingsRegions />} />
            <Route path="/settings/zones" element={<SettingsZones />} />
            <Route path="/settings/centers" element={<SettingsCenters />} />
            <Route path="/settings/departments" element={<SettingsDepartments />} />
            <Route path="/settings/sections" element={<SettingsSections />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
