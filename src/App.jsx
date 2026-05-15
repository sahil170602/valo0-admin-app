import { useState } from 'react';
import AdminLayout from './layouts/AdminLayout';
import DashboardView from './pages/DashboardView';
import KitchensView from './pages/KitchensView';

// Placeholder views for the other tabs until you build them out
const PlaceholderView = ({ title, description }) => (
  <div className="h-[60vh] flex flex-col items-center justify-center bg-white rounded-[32px] border border-gray-100 shadow-sm text-center p-8">
    <div className="w-16 h-16 bg-[#F4F0FF] text-[#6C2BFF] rounded-full flex items-center justify-center mb-4 font-black text-2xl shadow-sm">
      {title.charAt(0)}
    </div>
    <h3 className="text-2xl font-black text-gray-900 mb-2">{title} Management</h3>
    <p className="text-sm font-semibold text-gray-400 max-w-sm">
      {description}
    </p>
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <AdminLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      
      {/* 1. Main HQ Dashboard */}
      {activeTab === 'dashboard' && <DashboardView />}
      
      {/* 2. Partner Hotels Management */}
      {activeTab === 'hotels' && (
        <PlaceholderView 
          title="Partner Hotels" 
          description="Manage registered hotel properties, generate access keys, and review hotel-level commission structures." 
        />
      )}
      
      {/* 3. Kitchen Hubs Management */}
     {activeTab === 'kitchens' && <KitchensView />}
      
      
      {/* 4. Customer CRM */}
      {activeTab === 'customers' && (
        <PlaceholderView 
          title="Customers" 
          description="Access the global customer database, review order histories, and manage support tickets." 
        />
      )}

      {/* 5. Rider Fleet Management */}
      {activeTab === 'riders' && (
        <PlaceholderView 
          title="Rider Fleet" 
          description="Track live rider locations, manage onboarding approvals, and review delivery times." 
        />
      )}

      {/* 6. Global Orders Ledger */}
      {activeTab === 'orders' && (
        <PlaceholderView 
          title="Global Orders" 
          description="Real-time oversight of every transaction flowing through the Valo ecosystem pipeline." 
        />
      )}

    </AdminLayout>
  );
}