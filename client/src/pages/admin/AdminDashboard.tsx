/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import Navbar from "../../components/Navbar.tsx";
import Footer from "../../components/Footer.tsx";
import Loader from "../../components/Loader.tsx";
import { useAppContext } from "../../context/AppContext.tsx";
import { ShieldCheckIcon, CheckCircleIcon, BarChart3Icon } from "lucide-react";
import AdminApprovals from "../../components/admin/AdminApprovals.tsx";
import AdminStats from "../../components/admin/AdminStats.tsx";
import { api, getApiErrorMessage } from "../../lib/api";
import toast from "react-hot-toast";

export default function AdminDashboard() {
  const { logout } = useAppContext();
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"approvals" | "stats">("approvals");
  const [btnLoading, setBtnLoading] = useState<string | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [rRes, sRes] = await Promise.all([api.get("/admin/restaurants"), api.get("/admin/stats")]);
      setRestaurants(Array.isArray(rRes.data) ? rRes.data : []);
      setStats(sRes.data || null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to load admin data"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAdminData(); }, []);

  const handleApproveStatus = async (restaurantId: string, status: "approved" | "rejected") => {
    try {
      setBtnLoading(restaurantId);
      const { data } = await api.put(`/admin/restaurants/${restaurantId}/approve`, { status });
      setRestaurants((prev) => prev.map((r) => (r._id === restaurantId ? data : r)));
      const sRes = await api.get("/admin/stats");
      setStats(sRes.data || null);
      toast.success(`Restaurant ${status}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update restaurant status"));
    } finally {
      setBtnLoading(null);
    }
  };

  if (loading) return <Loader text="Loading Master Admin Console..." />;
  const pendingRestaurants = restaurants.filter((r) => r.status === "pending");
  const otherRestaurants = restaurants.filter((r) => r.status !== "pending");

  return (
    <div className="min-h-screen bg-surface flex flex-col pt-20">
      <Navbar />
      <main className="grow max-w-7xl w-full mx-auto px-6 md:px-10 py-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-outline-variant/10 pb-8 mb-8 text-left">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-medium text-primary flex items-center gap-2"><ShieldCheckIcon size={28} className="text-secondary" /> Admin Console</h1>
            <p className="text-xs text-black/55 mt-1.5">Approve restaurant partners and review platform metrics from live data.</p>
          </div>
          <button onClick={logout} className="bg-error-container hover:bg-error-container/85 text-error px-4 py-2 text-[10px] font-medium tracking-widest uppercase transition-colors rounded-sm cursor-pointer">Sign Out</button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <aside className="lg:col-span-3 space-y-6 bg-white border border-outline-variant/20 p-6 rounded-md shadow-sm h-fit">
            <nav className="flex flex-col gap-1.5">
              <button onClick={() => setActiveTab("approvals")} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-medium tracking-wider uppercase text-left rounded-sm cursor-pointer transition-colors ${activeTab === "approvals" ? "bg-primary text-white" : "text-black/55 hover:bg-surface"}`}><CheckCircleIcon size={14} /> Approvals ({pendingRestaurants.length} Pending)</button>
              <button onClick={() => setActiveTab("stats")} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-medium tracking-wider uppercase text-left rounded-sm cursor-pointer transition-colors ${activeTab === "stats" ? "bg-primary text-white" : "text-black/55 hover:bg-surface"}`}><BarChart3Icon size={14} /> Analytics & Stats</button>
            </nav>
          </aside>
          <div className="lg:col-span-9 space-y-8">
            {activeTab === "approvals" && <AdminApprovals pendingRestaurants={pendingRestaurants} otherRestaurants={otherRestaurants} btnLoading={btnLoading} onApproveStatus={handleApproveStatus} />}
            {activeTab === "stats" && <AdminStats stats={stats} />}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
