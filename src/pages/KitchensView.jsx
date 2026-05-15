import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Store, MapPin, Phone, Mail, TrendingUp, Package, Activity } from 'lucide-react';

export default function KitchensView() {
  const [kitchens, setKitchens] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchKitchens();

    // Listen for live updates (e.g., when a kitchen's revenue updates or they go online/offline)
    const channel = supabase.channel('hq-kitchens-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kitchens' }, fetchKitchens)
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  const fetchKitchens = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('kitchens')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setKitchens(data || []);
    } catch (err) {
      console.error('Error fetching kitchen hubs:', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Quick HQ Aggregations
  const totalRevenue = kitchens.reduce((sum, k) => sum + (Number(k.total_revenue) || 0), 0);
  const totalOrders = kitchens.reduce((sum, k) => sum + (Number(k.total_orders) || 0), 0);
  const onlineCount = kitchens.filter(k => k.status?.toLowerCase() === 'online').length;

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-gray-100 border-t-[#6C2BFF] rounded-full animate-spin mb-3"></div>
        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Syncing Hubs...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-10">
      
      {/* Header & Global Aggregates */}
      <div>
        <h2 className="text-2xl font-black text-gray-900 flex items-center gap-2 mb-6">
          <Store className="text-[#6C2BFF]" /> Kitchen Hubs Management
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-[24px] border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-[#F4F0FF] text-[#6C2BFF] rounded-xl flex items-center justify-center shrink-0">
              <Store size={20} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Total Hubs</p>
              <h4 className="text-xl font-black text-gray-900">{kitchens.length}</h4>
            </div>
          </div>
          <div className="bg-white p-5 rounded-[24px] border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-green-50 text-green-500 rounded-xl flex items-center justify-center shrink-0">
              <Activity size={20} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Online Now</p>
              <h4 className="text-xl font-black text-gray-900">{onlineCount}</h4>
            </div>
          </div>
          <div className="bg-white p-5 rounded-[24px] border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-xl flex items-center justify-center shrink-0">
              <Package size={20} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Global Volume</p>
              <h4 className="text-xl font-black text-gray-900">{totalOrders}</h4>
            </div>
          </div>
          <div className="bg-white p-5 rounded-[24px] border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center shrink-0">
              <TrendingUp size={20} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Total Revenue</p>
              <h4 className="text-xl font-black text-gray-900">₹{totalRevenue.toLocaleString('en-IN')}</h4>
            </div>
          </div>
        </div>
      </div>

      {/* Kitchen Hubs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {kitchens.length === 0 ? (
          <div className="col-span-full py-16 text-center bg-white rounded-[32px] border border-gray-100">
            <Store size={32} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm font-bold text-gray-400">No kitchens registered on the network yet.</p>
          </div>
        ) : (
          kitchens.map((kitchen) => {
            const isOnline = kitchen.status?.toLowerCase() === 'online';
            
            return (
              <div key={kitchen.id} className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden flex flex-col transition-all hover:shadow-md hover:border-[#6C2BFF]/20">
                
                {/* Card Header */}
                <div className="p-6 border-b border-gray-50 flex items-start justify-between bg-gradient-to-b from-gray-50/50 to-transparent">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-900 text-white rounded-2xl flex items-center justify-center font-black shadow-sm shrink-0">
                      {kitchen.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-gray-900 leading-tight">{kitchen.name}</h3>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-300'}`}></span>
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{isOnline ? 'Online' : 'Offline'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Body - Details */}
                <div className="p-6 space-y-4 flex-1">
                  <div className="flex items-start gap-3">
                    <MapPin size={16} className="text-gray-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Location Target</p>
                      <p className="text-sm font-bold text-gray-800 leading-snug">{kitchen.location_address || 'Unmapped Coordinate'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Phone size={16} className="text-gray-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Dispatch Mobile</p>
                      <p className="text-sm font-bold text-gray-800">+91 {kitchen.mobile}</p>
                    </div>
                  </div>

                  {kitchen.email && (
                    <div className="flex items-center gap-3">
                      <Mail size={16} className="text-gray-400 shrink-0" />
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Admin Email</p>
                        <p className="text-sm font-bold text-gray-800">{kitchen.email}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Footer - Performance Metrics */}
                <div className="p-5 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                      <Package size={10} /> Fulfilled
                    </p>
                    <p className="text-base font-black text-gray-900">{kitchen.total_orders || 0}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5 flex items-center justify-end gap-1">
                      <TrendingUp size={10} /> Net Revenue
                    </p>
                    <p className="text-base font-black text-[#6C2BFF]">₹{(kitchen.total_revenue || 0).toLocaleString('en-IN')}</p>
                  </div>
                </div>

              </div>
            );
          })
        )}
      </div>
    </div>
  );
}