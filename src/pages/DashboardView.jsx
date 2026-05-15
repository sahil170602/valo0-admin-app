import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { DollarSign, ClipboardList, Store, Bike, TrendingUp, AlertCircle, Clock, CheckCircle2, ChefHat, Phone } from 'lucide-react';

export default function DashboardView() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    revenue: 0,
    totalOrders: 0,
    activeKitchens: 0,
    ridersOnline: 0
  });
  
  const [liveOrders, setLiveOrders] = useState([]);
  const [availableRiders, setAvailableRiders] = useState([]);

  // 1. The Ultimate Data Fetcher (Handles both initial load and silent background syncs)
  const fetchDashboardData = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setLoading(true);

      const [ordersRes, ridersRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('riders').select('*').eq('status', 'online')
      ]);

      if (ordersRes.error) throw ordersRes.error;
      if (ridersRes.error) throw ridersRes.error;

      const orders = ordersRes.data || [];
      const riders = ridersRes.data || [];

      setAvailableRiders(riders);

      // Aggregations
      const deliveredOrders = orders.filter(o => o.status?.toLowerCase() === 'delivered');
      const grossRevenue = deliveredOrders.reduce((sum, order) => sum + (Number(order.grand_total) || 0), 0);
      const uniqueKitchens = new Set(orders.map(o => o.hotel_name).filter(Boolean));

      setStats({
        revenue: grossRevenue,
        totalOrders: orders.length,
        activeKitchens: uniqueKitchens.size,
        ridersOnline: riders.length
      });

      // Filter Live Orders
      setLiveOrders(orders.filter(o => 
        !['delivered', 'rejected', 'cancelled'].includes(o.status?.toLowerCase())
      ));

    } catch (error) {
      console.error('HQ Dashboard Sync Error:', error.message);
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  // 2. TRUE REAL-TIME SILENT SYNC
  useEffect(() => {
    // Initial fetch WITH loading spinner
    fetchDashboardData(true);

    // Setup channel to watch for ANY changes, then SILENTLY fetch fresh data
    const channel = supabase.channel('hq-dashboard-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        fetchDashboardData(false); // <--- Silent fetch, no spinner
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'riders' }, () => {
        fetchDashboardData(false); // <--- Silent fetch, no spinner
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [fetchDashboardData]);

  // --- Dispatch Action ---
  const handleAssignRider = async (orderId) => {
    const selectEl = document.getElementById(`dash-rider-${orderId}`);
    const riderId = selectEl?.value;
    
    if (!riderId) return alert('Please select a rider to dispatch.');

    const selectedRider = availableRiders.find(r => r.id === riderId);

    try {
      const { error } = await supabase
        .from('orders')
        .update({
          rider_id: selectedRider.id,
          rider_name: selectedRider.name,
          rider_mobile: selectedRider.mobile,
          status: 'dispatched' 
        })
        .eq('id', orderId);

      if (error) throw error;
      // The real-time listener will instantly detect this and silently update the UI!
    } catch (err) {
      console.error('Dispatch failed:', err);
      alert('Failed to assign rider.');
    }
  };

  // Time formatter utility
  const getTimeAgo = (dateString) => {
    const diff = Math.floor((new Date() - new Date(dateString)) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff} min ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)} hrs ago`;
    return `${Math.floor(diff / 1440)} days ago`;
  };

  // Compile the dynamic UI metrics array
  const systemStats = [
    { title: 'Gross Revenue', value: `₹${stats.revenue.toLocaleString('en-IN')}`, trend: 'Live', icon: <DollarSign size={22} />, bg: 'bg-[#F4F0FF]', text: 'text-[#6C2BFF]' },
    { title: 'Global Orders', value: stats.totalOrders.toLocaleString(), trend: 'Live', icon: <ClipboardList size={22} />, bg: 'bg-blue-50', text: 'text-blue-600' },
    { title: 'Active Kitchens', value: stats.activeKitchens, trend: 'Operational', icon: <Store size={22} />, bg: 'bg-orange-50', text: 'text-orange-500' },
    { title: 'Riders Online', value: stats.ridersOnline, trend: 'On Duty', icon: <Bike size={22} />, bg: 'bg-green-50', text: 'text-green-500' },
  ];

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-gray-100 border-t-[#6C2BFF] rounded-full animate-spin mb-3"></div>
        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Syncing Global Datasets...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-10">
      
      {/* Platform Overview Metrics Grid */}
      <div>
        <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4">Platform Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {systemStats.map((stat, index) => (
            <div key={index} className="bg-white p-6 rounded-[24px] border border-gray-100 shadow-sm flex items-center gap-5 transition-transform hover:-translate-y-1">
              <div className={`w-14 h-14 ${stat.bg} ${stat.text} rounded-2xl flex items-center justify-center shrink-0`}>
                {stat.icon}
              </div>
              <div>
                <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wider mb-1">{stat.title}</p>
                <h4 className="text-2xl font-black text-gray-900 leading-none mb-1.5">{stat.value}</h4>
                <p className="text-[10px] font-black text-green-500 uppercase flex items-center gap-1">
                  <TrendingUp size={10} strokeWidth={3} /> {stat.trend}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LIVE Global Activity Feed */}
        <div className="lg:col-span-2 bg-white rounded-[32px] border border-gray-100 p-6 shadow-sm flex flex-col max-h-[600px]">
          <div className="flex items-center justify-between mb-6 shrink-0">
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
              Live Active Orders
            </h3>
            <span className="text-xs font-black text-[#6C2BFF] bg-[#F4F0FF] px-3 py-1 rounded-lg">
              {liveOrders.length} Pending
            </span>
          </div>
          
          <div className="space-y-4 overflow-y-auto no-scrollbar flex-1 pr-2">
            {liveOrders.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 size={32} className="mx-auto text-green-400 mb-3" />
                <p className="text-sm font-bold text-gray-400">Queue is clear! No active orders.</p>
              </div>
            ) : (
              liveOrders.map((order) => {
                const status = order.status?.toLowerCase() || 'pending';
                const isPending = status === 'pending';
                const isKitchenConfirmed = ['preparing', 'accepted', 'ready', 'confirmed', 'packed'].includes(status);

                return (
                  <div key={order.id} className="flex flex-col p-4 bg-gray-50 rounded-2xl border border-gray-100 transition-colors hover:bg-white hover:border-[#6C2BFF]/30 animate-in fade-in duration-300">
                    
                    {/* Order Top Info */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl shadow-sm bg-white text-[#6C2BFF] flex items-center justify-center shrink-0">
                          <ClipboardList size={16} />
                        </div>
                        <div className="min-w-0 pr-4">
                          <h4 className="text-sm font-black text-gray-900 truncate">
                            Order #{order.order_id || order.id.slice(0,6)} 
                            <span className={`uppercase text-[9px] ml-2 px-2 py-0.5 rounded border ${
                              isPending ? 'bg-amber-50 text-amber-600 border-amber-200' : 
                              order.status === 'dispatched' ? 'bg-blue-50 text-blue-600 border-blue-200' : 
                              'bg-[#F4F0FF] text-[#6C2BFF] border-[#6C2BFF]/20'
                            }`}>
                              {order.status}
                            </span>
                          </h4>
                          <p className="text-[10px] font-bold text-gray-400 uppercase mt-0.5 truncate">
                            {order.hotel_name} • Room {order.room_number}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-gray-400 shrink-0 mt-1">
                        <Clock size={12} />
                        {getTimeAgo(order.created_at)}
                      </div>
                    </div>

                    {/* SCENARIO 1: Order is Pending -> Kitchen hasn't accepted yet */}
                    {!order.rider_id && isPending && (
                      <div className="mt-4 pt-4 border-t border-gray-200/60 flex items-center justify-center p-3 bg-amber-50 rounded-xl border border-amber-100">
                        <p className="text-xs font-bold text-amber-700 flex items-center gap-2">
                          <ChefHat size={14} className="animate-pulse" /> Waiting for Kitchen to Confirm Order
                        </p>
                      </div>
                    )}

                    {/* SCENARIO 2: Kitchen Confirmed -> Admin can Dispatch */}
                    {!order.rider_id && isKitchenConfirmed && (
                      <div className="mt-4 pt-4 border-t border-gray-200/60 flex flex-col sm:flex-row gap-2">
                        <select 
                          id={`dash-rider-${order.id}`}
                          className="flex-1 bg-white border border-gray-200 text-gray-900 text-xs font-bold rounded-xl px-3 py-2.5 outline-none focus:border-[#6C2BFF]/50 shadow-sm"
                          defaultValue=""
                        >
                          <option value="" disabled>Select a Rider to Dispatch...</option>
                          {availableRiders.map(rider => (
                            <option key={rider.id} value={rider.id}>{rider.name} ({rider.mobile})</option>
                          ))}
                        </select>
                        <button 
                          onClick={() => handleAssignRider(order.id)}
                          className="bg-[#6C2BFF] hover:bg-[#5B21E6] text-white px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider active:scale-95 transition-all shadow-md shadow-[#6C2BFF]/20 shrink-0"
                        >
                          Dispatch Rider
                        </button>
                      </div>
                    )}

                    {/* SCENARIO 3: Show Assigned Rider (Replaces Select & Dispatch) */}
                    {order.rider_id && (
                      <div className="mt-4 pt-4 border-t border-gray-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between bg-blue-50/50 p-3.5 rounded-xl border border-blue-100 gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0">
                            <Bike size={16} />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider mb-0.5">Assigned Rider</p>
                            <p className="text-sm font-black text-blue-950 leading-none">{order.rider_name}</p>
                          </div>
                        </div>
                        <a 
                          href={`tel:${order.rider_mobile}`} 
                          className="flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-100/50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors shrink-0"
                        >
                          <Phone size={12} /> {order.rider_mobile}
                        </a>
                      </div>
                    )}

                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* System Health / Alerts Panel */}
        <div className="bg-white rounded-[32px] border border-gray-100 p-6 shadow-sm">
          <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6">System Health</h3>
          
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-100 p-4 rounded-2xl flex items-start gap-3">
              <div className="w-8 h-8 bg-green-500 rounded-full text-white flex items-center justify-center shrink-0">
                <TrendingUp size={14} />
              </div>
              <div>
                <h4 className="text-sm font-black text-green-700">API Latency Optimal</h4>
                <p className="text-[10px] font-bold text-green-600/70 mt-1 uppercase">Supabase Sync Live</p>
              </div>
            </div>

            {liveOrders.length > 10 ? (
              <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl flex items-start gap-3">
                <div className="w-8 h-8 bg-amber-500 rounded-full text-white flex items-center justify-center shrink-0">
                  <AlertCircle size={14} />
                </div>
                <div>
                  <h4 className="text-sm font-black text-amber-700">High Volume Traffic</h4>
                  <p className="text-[10px] font-bold text-amber-600/70 mt-1 uppercase">Network processing heavy loads</p>
                </div>
              </div>
            ) : (
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-500 rounded-full text-white flex items-center justify-center shrink-0">
                  <Store size={14} />
                </div>
                <div>
                  <h4 className="text-sm font-black text-blue-700">Operational Capacity Normal</h4>
                  <p className="text-[10px] font-bold text-blue-600/70 mt-1 uppercase">Queue moving smoothly</p>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}