import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  Store, 
  Users, 
  Bike, 
  ClipboardList, 
  LogOut,
  Menu,
  X
} from 'lucide-react';

export default function AdminLayout({ children, activeTab, setActiveTab }) {
  // State to control the mobile hamburger menu drawer
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close the mobile menu automatically whenever a tab is selected
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [activeTab]);

  // Master navigation matrix for platform oversight
  const menuItems = [
    { id: 'dashboard', name: 'HQ Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'hotels', name: 'Partner Hotels', icon: <Building2 size={20} /> },
    { id: 'kitchens', name: 'Kitchen Hubs', icon: <Store size={20} /> },
    { id: 'customers', name: 'Customers', icon: <Users size={20} /> },
    { id: 'riders', name: 'Rider Fleet', icon: <Bike size={20} /> },
    { id: 'orders', name: 'Global Orders', icon: <ClipboardList size={20} /> },
  ];

  return (
    <div className="flex h-[100dvh] bg-[#F8F7FC] font-sans text-slate-900 overflow-hidden relative w-full">
      
      {/* 📱 MOBILE HEADER (Visible only on small screens) */}
      <div className="md:hidden absolute top-0 left-0 right-0 h-16 bg-white border-b border-gray-100 px-4 flex items-center justify-between z-30 shadow-sm">
        
        {/* Left Side: Hamburger Menu */}
        <button 
          onClick={() => setIsMobileMenuOpen(true)}
          className="p-2 -ml-2 text-gray-600 hover:bg-gray-50 rounded-xl transition-colors relative z-10"
        >
          <Menu size={24} />
        </button>

        {/* Center: Logo and Name */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="w-8 h-8 bg-gray-900 rounded-lg flex items-center justify-center text-white shadow-md shadow-gray-900/20">
              <span className="font-black text-xs tracking-tighter">HQ</span>
            </div>
            <h1 className="text-lg font-black tracking-tight text-gray-900 leading-none">VALO</h1>
          </div>
        </div>

        {/* Right Side: Spacer to keep flex layout balanced */}
        <div className="w-10"></div>
      </div>

      {/* 🌑 MOBILE OVERLAY BACKDROP */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-40 md:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* 🚀 RESPONSIVE SIDEBAR NAVIGATION */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-100 flex flex-col shrink-0 shadow-sm
        transform transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-6 md:p-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-900 rounded-xl flex items-center justify-center text-white shadow-lg shadow-gray-900/20">
              <span className="font-black text-lg tracking-tighter">HQ</span>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-gray-900 leading-none">VALO</h1>
              <span className="text-[#6C2BFF] font-black text-[10px] uppercase tracking-widest">Super Admin</span>
            </div>
          </div>

          {/* Mobile Close Button inside Sidebar */}
          <button 
            className="md:hidden p-2 text-gray-400 hover:bg-gray-50 rounded-xl transition-colors"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto no-scrollbar">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
                activeTab === item.id 
                  ? 'bg-[#6C2BFF] text-white shadow-lg shadow-[#6C2BFF]/20' 
                  : 'text-gray-400 hover:bg-gray-50 hover:text-gray-700'
              }`}
            >
              {item.icon}
              {item.name}
            </button>
          ))}
        </nav>

        {/* Actionable Logout Button */}
        <div className="p-5 border-t border-gray-100">
          <button 
            onClick={() => {
              // Clear admin session and redirect to login screen
              localStorage.removeItem('valo_admin');
              window.location.href = '/';
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-red-500 font-black uppercase tracking-wider text-xs hover:bg-red-50 rounded-xl transition-all active:scale-95"
          >
            <LogOut size={16} /> Logout System
          </button>
        </div>
      </aside>

      {/* 🖥️ MAIN CONTENT WORKSPACE */}
      <main className="flex-1 flex flex-col min-w-0 w-full h-full pt-16 md:pt-0 relative">
        
        {/* Top Header Bar (Desktop) */}
        <header className="hidden md:flex h-20 bg-white border-b border-gray-100 px-8 items-center justify-between shrink-0 z-10 shadow-sm">
          <h2 className="text-xl font-black capitalize tracking-tight text-gray-900">
            {activeTab.replace('-', ' ')}
          </h2>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-black text-gray-900">System Administrator</p>
              <p className="text-[10px] text-green-500 font-bold uppercase tracking-wider flex items-center justify-end gap-1">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                All Systems Operational
              </p>
            </div>
            <div className="w-11 h-11 bg-gray-50 border border-gray-200 text-gray-700 flex items-center justify-center rounded-2xl font-black shadow-sm">
               AD
            </div>
          </div>
        </header>

        {/* Mobile-only page title indicator */}
        <div className="md:hidden px-4 pt-5 pb-2 shrink-0 bg-[#F8F7FC]">
           <h2 className="text-xl font-black capitalize tracking-tight text-gray-900">{activeTab.replace('-', ' ')}</h2>
        </div>

        {/* Dynamic Canvas Rendering */}
        <div className="p-4 md:p-8 overflow-y-auto flex-1 w-full bg-[#F8F7FC]">
          {children}
        </div>
      </main>

    </div>
  );
}