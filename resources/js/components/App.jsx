import React, { useState, Suspense, lazy } from 'react';
import LoginPage from '../pages/auth/LoginPage';
import { hasPermission } from '@/lib/permissions';

const ComputerSpecsView = lazy(() => import('./specs/ComputerSpecsView'));
const FloorPlanInteractiveView = lazy(() => import('./floorplan/FloorPlanInteractiveView'));
const ProductManagement = lazy(() => import('./products/ProductManagement'));
const DepartmentsPage = lazy(() => import('../pages/DepartmentsPage'));
const EmployeesPage = lazy(() => import('../pages/EmployeesPage'));
const UserManagement = lazy(() => import('./users/UserManagement'));
const ReportsManagement = lazy(() => import('./reports/ReportsManagement'));
const AuditView = lazy(() => import('./audit/AuditView'));

import { NAV_ITEMS } from './navItems';
import useAuth from '../hooks/useAuth';
import useResponsiveLayout from '../hooks/useResponsiveLayout';
import DesktopSidebar from './layout/DesktopSidebar';
import MobileDrawer from './layout/MobileDrawer';
import PortraitHeader from './layout/PortraitHeader';

export default function App() {
    const { isLoggedIn, checkingAuth, loginError, currentUser, handleLogin, handleLogout } = useAuth();
    const isPortraitOrVertical = useResponsiveLayout();
    const [activeView, setActiveView] = useState('specs');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    if (checkingAuth) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!isLoggedIn) {
        return (
            <div>
                {loginError && (
                    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-5 py-3 rounded-xl shadow-lg flex items-center space-x-2 animate-fadeIn">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                        </svg>
                        <span>{loginError}</span>
                    </div>
                )}
                <LoginPage onSubmit={handleLogin} />
            </div>
        );
    }

    const userInitial = currentUser?.name?.charAt(0)?.toUpperCase() ?? currentUser?.username?.charAt(0)?.toUpperCase() ?? 'U';
    const userName = currentUser?.name ?? currentUser?.username ?? 'User';
    const userRole = currentUser?.role ?? 'IT Administrator';
    const isITAdmin = userRole === 'IT Administrator';

    const canViewModule = (key) => {
        if (key === 'users') return isITAdmin;
        return hasPermission(currentUser, key, 'view');
    };

    const visibleNavItems = NAV_ITEMS.filter(item => canViewModule(item.key));
    const activeNavItem = NAV_ITEMS.find(item => item.key === activeView);

    const onLogout = () => handleLogout(() => {
        setActiveView('specs');
        setIsMobileMenuOpen(false);
    });

    const handleSelectView = (key) => {
        setActiveView(key);
        setIsMobileMenuOpen(false);
    };

    return (
        <div className={`min-h-screen ${activeView === 'floorplan' || activeView === 'map' ? 'bg-[#eef2f6] h-screen max-h-screen overflow-hidden' : 'bg-slate-50'} text-slate-800 flex flex-col font-sans relative`}>
            {/* Ambient background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-5%] w-[550px] h-[550px] rounded-full bg-indigo-400/8 blur-[120px] animate-pulse" />
                <div className="absolute bottom-[5%] right-[-5%] w-[600px] h-[600px] rounded-full bg-cyan-400/8 blur-[140px] animate-pulse" />
            </div>

            {isPortraitOrVertical ? (
                <PortraitHeader
                    navItems={visibleNavItems}
                    activeView={activeView}
                    activeLabel={activeNavItem?.label}
                    onSelect={handleSelectView}
                    isMobileMenuOpen={isMobileMenuOpen}
                    onToggleMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    userInitial={userInitial}
                    userName={userName}
                    userRole={userRole}
                    isITAdmin={isITAdmin}
                    onLogout={onLogout}
                />
            ) : (
                <DesktopSidebar
                    navItems={visibleNavItems}
                    activeView={activeView}
                    onSelect={setActiveView}
                    userInitial={userInitial}
                    userName={userName}
                    userRole={userRole}
                    isITAdmin={isITAdmin}
                    onLogout={onLogout}
                />
            )}

            {/* Mobile Navigation Slide-Over Drawer */}
            <MobileDrawer
                isOpen={isMobileMenuOpen}
                onClose={() => setIsMobileMenuOpen(false)}
                navItems={visibleNavItems}
                activeView={activeView}
                onSelect={handleSelectView}
                userInitial={userInitial}
                userName={userName}
                userRole={userRole}
                isITAdmin={isITAdmin}
                onLogout={onLogout}
            />

            {/* Main Content Container */}
            <main className={`flex-grow z-10 min-w-0 transition-all animate-dashboard-in ${activeView === 'floorplan'
                ? 'flex-1 flex flex-col min-h-0 h-full overflow-hidden p-3 sm:p-4 md:p-5'
                : 'p-4 sm:p-6 md:p-8 space-y-6'
                } ${isPortraitOrVertical ? 'pl-3 sm:pl-4 md:pl-5' : 'pl-3 sm:pl-4 md:pl-5 lg:pl-[18.5rem]'
                }`}>
                <Suspense fallback={
                    <div className="flex items-center justify-center h-64">
                        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                }>
                    {activeView === 'specs' && <ComputerSpecsView currentUser={currentUser} />}
                    {activeView === 'floorplan' && <FloorPlanInteractiveView currentUser={currentUser} />}
                    {activeView === 'reports' && <ReportsManagement currentUser={currentUser} />}
                    {activeView === 'products' && <ProductManagement currentUser={currentUser} />}
                    {activeView === 'employees' && <EmployeesPage currentUser={currentUser} />}
                    {activeView === 'departments' && <DepartmentsPage currentUser={currentUser} />}
                    {activeView === 'users' && isITAdmin && <UserManagement currentUser={currentUser} />}
                    {activeView === 'audit' && <AuditView currentUser={currentUser} />}
                </Suspense>
            </main>
        </div>
    );
}
