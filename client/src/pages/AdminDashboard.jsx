import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import StatusBadge from "../components/StatusBadge";
import { STATUS_LABELS } from "../utils/status";
import { createSocket } from "../socket";

const AdminDashboard = () => {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

 useEffect(() => {
    const load = () =>
      api
        .get("/parcels")
        .then((res) => setParcels(res.data))
        .catch((err) => setError(err.response?.data?.message || "Could not load parcels"))
        .finally(() => setLoading(false));

    load();

    // a driver changed something → reload instantly
    const socket = createSocket();
    socket.on("parcels:updated", load);
    return () => socket.disconnect();
  }, []);

  const count = (status) => parcels.filter((p) => p.status === status).length;

  const stats = [
    { label: "Total parcels", value: parcels.length, color: "text-gray-900" },
    { label: "Waiting", value: count("created"), color: "text-gray-600" },
    { label: "Out for delivery", value: count("out_for_delivery"), color: "text-yellow-600" },
    { label: "Delivered", value: count("delivered"), color: "text-green-600" },
    { label: "Failed", value: count("failed"), color: "text-red-600" },
  ];

  // filter + search on the parcels we already loaded
  const term = search.trim().toLowerCase();
  const shown = parcels.filter((p) => {
    if (statusFilter && p.status !== statusFilter) return false;
    if (!term) return true;
    return (
      p.trackingNumber.toLowerCase().includes(term) ||
      p.recipient.name.toLowerCase().includes(term) ||
      p.recipient.postcode.toLowerCase().includes(term)
    );
  });

  const formatDate = (date) => (date ? new Date(date).toLocaleDateString("en-GB") : "—");

  if (loading) return <p className="p-6">Loading...</p>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center gap-3 mb-6">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <Link
          to="/admin/parcels/new"
          className="bg-indigo-600 text-white px-4 py-2 rounded font-medium whitespace-nowrap"
        >
          + New parcel
        </Link>
      </div>

      {error && <p className="bg-red-100 text-red-700 p-2 rounded mb-4">{error}</p>}

      {/* stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-lg shadow p-4 last:col-span-2 md:last:col-span-1"
          >
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* filter + search */}
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tracking number, name or postcode"
          className="flex-1 border rounded px-3 py-2 bg-white"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border rounded px-3 py-2 bg-white"
        >
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* PHONE: one card per parcel */}
      <div className="space-y-3 md:hidden">
        {shown.map((p) => (
          <Link
            key={p._id}
            to={`/admin/parcels/${p._id}`}
            className="block bg-white rounded-lg shadow p-4"
          >
            <div className="flex justify-between items-start gap-2">
              <span className="font-mono font-medium text-indigo-600">{p.trackingNumber}</span>
              <StatusBadge status={p.status} />
            </div>
            <p className="mt-1 font-medium">
              {p.recipient.name}{" "}
              <span className="text-gray-500 text-sm">· {p.recipient.postcode}</span>
            </p>
            <p className="text-sm text-gray-500">
              {p.driver ? p.driver.name : "Unassigned"}
              {p.deliveryDate && ` · ${formatDate(p.deliveryDate)}`}
            </p>
          </Link>
        ))}

        {shown.length === 0 && (
          <p className="text-center text-gray-500 py-6">No parcels found</p>
        )}
      </div>

      {/* LAPTOP: table */}
      <div className="hidden md:block bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 text-left">
            <tr>
              <th className="p-3">Tracking</th>
              <th className="p-3">Recipient</th>
              <th className="p-3">Status</th>
              <th className="p-3">Driver</th>
              <th className="p-3">Delivery date</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p._id} className="border-t hover:bg-gray-50">
                <td className="p-3">
                  <Link
                    to={`/admin/parcels/${p._id}`}
                    className="text-indigo-600 font-mono font-medium"
                  >
                    {p.trackingNumber}
                  </Link>
                </td>
                <td className="p-3">
                  {p.recipient.name}
                  <span className="block text-gray-500 text-xs">{p.recipient.postcode}</span>
                </td>
                <td className="p-3">
                  <StatusBadge status={p.status} />
                </td>
                <td className="p-3">
                  {p.driver ? p.driver.name : <span className="text-gray-400">Unassigned</span>}
                </td>
                <td className="p-3">{formatDate(p.deliveryDate)}</td>
              </tr>
            ))}

            {shown.length === 0 && (
              <tr>
                <td colSpan="5" className="p-6 text-center text-gray-500">
                  No parcels found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDashboard;