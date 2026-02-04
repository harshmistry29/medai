import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Layout, Calendar, Settings, LogOut, ChevronLeft, ChevronRight, Sun, Moon } from 'lucide-react';
import useStore from '../store/useStore';

const MainLayout = () => {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const { user, logout } = useStore();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <div className="flex h-screen w-full bg-slate-50 text-slate-900 overflow-hidden">
            {/* Sidebar */}
            <aside className={`bg-white border-r border-slate-200 transition-all duration-300 flex flex-col ${sidebarCollapsed ? 'w-16' : 'w-64'}`}>
                <div className="p-4 flex items-center justify-between">
                    {!sidebarCollapsed && <span className="text-xl font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">Orbit</span>}
                    <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="p-1 hover:bg-slate-100 rounded">
                        {sidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                    </button>
                </div>

                <nav className="flex-1 px-2 py-4 space-y-1">
                    <SidebarItem icon={<Layout size={20} />} label="Today" to="/" collapsed={sidebarCollapsed} />
                    <SidebarItem icon={<Calendar size={20} />} label="Calendar" to="/calendar" collapsed={sidebarCollapsed} />
                    <SidebarItem icon={<Settings size={20} />} label="Settings" to="/settings" collapsed={sidebarCollapsed} />
                </nav>

                <div className="p-4 border-t border-slate-200">
                    {!sidebarCollapsed && (
                        <div className="mb-4 flex items-center space-x-3 px-2">
                            <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white text-xs font-bold">
                                {user?.username?.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 overflow-hidden">
                                <p className="text-sm font-medium truncate">{user?.username}</p>
                            </div>
                        </div>
                    )}
                    <button onClick={handleLogout} className="w-full flex items-center space-x-3 px-2 py-2 text-slate-600 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                        <LogOut size={20} />
                        {!sidebarCollapsed && <span className="text-sm font-medium">Logout</span>}
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto bg-slate-50">
                <Outlet />
            </main>
        </div>
    );
};

const SidebarItem = ({ icon, label, to, collapsed }) => (
    <NavLink
        to={to}
        className={({ isActive }) => `flex items-center space-x-3 px-3 py-2 rounded-lg transition-all ${isActive ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-100'}`}
    >
        {icon}
        {!collapsed && <span className="text-sm font-medium">{label}</span>}
    </NavLink>
);

export default MainLayout;
