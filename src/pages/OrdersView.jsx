import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ClipboardList, Clock, MapPin, Bike, CheckCircle2, AlertCircle } from 'lucide-react';

export default function OrdersView() {
  const [orders, setOrders] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();

    // Real-time listener for new orders dropping in
    const orderChannel = supabase.channel('hq-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, fetchData)
      .subscribe();

    return () => supabase.removeChannel(orderChannel);
  }, []);

  const fetchData = async () => {
    setLoading(true);
    
    // 1. Fetch active orders
    const { data: ordersData } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    // 2. Fetch available riders (You can filter by status='online' if you have that column)
    const { data: ridersData } = await supabase
      .from('riders')
      .select('*');

    setOrders(ordersData || []);
    setRiders(ridersData || []);
    setLoading(false);
  };

  // --- Core Dispatch Logic ---
  const handleAssignRider = async (orderId, riderId) => {
    if (!riderId) return;

    // Find the full rider details from our loaded state
    const selectedRider = riders.find(r => r.id === riderId);
    
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          rider_id: selectedRider.id,
          rider_name: selectedRider.name,
          rider_mobile: selectedRider.mobile,
          status: 'dispatched' // Change status so the kitchen knows it's out, and rider knows it's theirs
        })
        .eq('id', orderId);

      if (error) throw error;
      
      // Optimistic UI update
      setOrders(orders.map(o => o.id === orderId ? { 
        ...o, 
        rider_id: selectedRider.id, 
        rider_name: selectedRider.name, 
        status: 'dispatched' 
      } : o));

    } catch (err) {
      console.error('Dispatch failed:', err);
      alert('Failed to assign rider. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-[#6C2BFF] rounded-full animate-spin mb-3"></div>
        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Syncing Dispatch Matrix...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto pb-10">
      
      <div className="mb-8">
        <h2 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <ClipboardList className="text-[#6C2BFF]" /> Live Order Dispatch
        </h2>
        <p className="text-gray-500 text-sm mt-1">Monitor active orders and assign them to your rider fleet.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {orders.length === 0 ? (
          <div className="col-span-full py-16 text-center bg-white rounded-[32px] border border-gray-100 shadow-sm">
            <CheckCircle2 size={40} className="mx-auto text-green-400 mb-3" />
            <p className="text-sm font-bold text-gray-400">All caught up! No active orders in the queue.</p>
          </div>
        ) : (
          orders.map((order) => (
            <div key={order.id} className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden flex flex-col">
              
              {/* Order Header */}
              <div className="p-5 border-b border-gray-50 flex items-start justify-between bg-gray-50/50">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-white border border-gray-200 text-gray-800 text-[10px] font-black uppercase px-2.5 py-1 rounded-md shadow-sm">
                      {order.order_id}
                    </span>
                    <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-md ${
                      order.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                      order.status === 'dispatched' ? 'bg-blue-100 text-blue-700' :
                      order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                  <h3 className="font-black text-gray-900 text-lg">{order.customer_name}</h3>
                  <p className="text-xs font-bold text-gray-500 flex items-center gap-1 mt-0.5">
                    <Clock size={12} /> {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">Grand Total</span>
                  <span className="text-xl font-black text-[#6C2BFF]">₹{order.grand_total}</span>
                </div>
              </div>

              {/* Order Details */}
              <div className="p-5 space-y-4 flex-1">
                <div className="flex items-start gap-3">
                  <MapPin size={18} className="text-gray-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Delivery Target</p>
                    <p className="text-sm font-bold text-gray-800">{order.hotel_name}</p>
                    <p className="text-xs font-semibold text-gray-500">Room: {order.room_number}</p>
                  </div>
                </div>

                <div className="p-4 bg-[#F8F7FC] rounded-2xl border border-gray-100">
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Order Items ({order.items?.length})</p>
                  <div className="space-y-1.5 max-h-24 overflow-y-auto no-scrollbar">
                    {order.items?.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-xs font-bold">
                        <span className="text-gray-700">{item.quantity}x {item.name}</span>
                        <span className="text-gray-400">₹{item.itemTotal}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dispatch Action Footer */}
              <div className="p-5 border-t border-gray-100 bg-white">
                {order.status === 'delivered' ? (
                  <div className="flex items-center gap-2 text-green-600 font-bold text-sm justify-center bg-green-50 py-3 rounded-xl">
                    <CheckCircle2 size={18} /> Order Successfully Delivered
                  </div>
                ) : order.rider_id ? (
                  <div className="flex items-center justify-between bg-blue-50/50 border border-blue-100 p-4 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0">
                        <Bike size={20} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Assigned Rider</p>
                        <p className="text-sm font-black text-blue-900">{order.rider_name}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-blue-600 bg-blue-100 px-3 py-1.5 rounded-lg">On Duty</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2 text-amber-600 text-xs font-bold mb-1">
                      <AlertCircle size={14} /> Requires Rider Assignment
                    </div>
                    <div className="flex gap-2">
                      <select 
                        id={`rider-select-${order.id}`}
                        className="flex-1 bg-gray-50 border border-gray-200 text-gray-900 text-sm font-bold rounded-xl px-4 outline-none focus:border-[#6C2BFF]/50"
                        defaultValue=""
                      >
                        <option value="" disabled>Select a Rider...</option>
                        {riders.map(rider => (
                          <option key={rider.id} value={rider.id}>{rider.name} ({rider.mobile})</option>
                        ))}
                      </select>
                      <button 
                        onClick={() => {
                          const selectEl = document.getElementById(`rider-select-${order.id}`);
                          handleAssignRider(order.id, selectEl.value);
                        }}
                        className="bg-gray-900 text-white px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider active:scale-95 transition-transform shrink-0"
                      >
                        Dispatch
                      </button>
                    </div>
                  </div>
                )}
              </div>

            </div>
          ))
        )}
      </div>
    </div>
  );
}