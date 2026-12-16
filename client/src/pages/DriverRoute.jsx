import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import StatusBadge from "../components/StatusBadge";
import LocationSharer from "../components/LocationSharer";

const today = () => new Date().toISOString().slice(0, 10);

// which buttons each status gets (matches the backend rules)
const ACTIONS = {
  created: [{ status: "collected", label: "✅ Collected", style: "bg-blue-600" }],
  collected: [
    { status: "out_for_delivery", label: "🚚 Out for delivery", style: "bg-yellow-500" },
    { status: "at_depot", label: "🏢 At depot", style: "bg-purple-600" },
  ],
  at_depot: [{ status: "out_for_delivery", label: "🚚 Out for delivery", style: "bg-yellow-500" }],
  out_for_delivery: [{ status: "failed", label: "❌ Failed", style: "bg-red-600" }],
  failed: [
    { status: "out_for_delivery", label: "🔁 Try again", style: "bg-yellow-500" },
    { status: "returned", label: "↩️ Return to sender", style: "bg-orange-600" },
  ],
};

const DriverRoute = () => {
  const [date, setDate] = useState(today());
  const [route, setRoute] = useState({ total: 0, delivered: 0, parcels: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadRoute = async () => {
    try {
      const res = await api.get(`/driver/parcels?date=${date}`);
      setRoute(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your route");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadRoute();
  }, [date]);

  const handleStatus = async (parcel, status) => {
    let note = "";
    if (status === "failed") {
      note = window.prompt("Why did the delivery fail? e.g. No one home");
      if (!note) return;
    }

    setBusyId(parcel._id);
    setError("");
    try {
      await api.patch(`/driver/parcels/${parcel._id}/status`, { status, note });
      await loadRoute();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update parcel");
    } finally {
      setBusyId(null);
    }
  };

  const percent = route.total ? Math.round((route.delivered / route.total) * 100) : 0;
  const failed = route.parcels.filter((p) => p.status === "failed").length;
  const nextStop = route.parcels.find((p) => p.status === "out_for_delivery");

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      {/* header */}
      <div className="flex justify-between items-center mb-3">
        <h1 className="text-2xl font-bold">My Route</h1>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border rounded px-2 py-1 bg-white text-sm"
        />
      </div>

      {/* scan button */}
      <Link
        to="/driver/scan"
        className="block w-full text-center bg-indigo-600 text-white py-3 rounded-lg font-medium mb-4"
      >
        📷 Scan parcel
      </Link>
      <LocationSharer />

      {/* progress */}
      <div className="bg-white rounded-lg shadow p-4 mb-4">
        <div className="flex justify-between text-sm mb-2">
          <span className="font-medium">
            {route.delivered} of {route.total} delivered
          </span>
          {failed > 0 && <span className="text-red-600">{failed} failed</span>}
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div className="bg-green-500 h-3 rounded-full transition-all" style={{ width: `${percent}%` }} />
        </div>
      </div>

      {error && <p className="bg-red-100 text-red-700 p-2 rounded mb-4 text-sm">{error}</p>}

      {loading && <p>Loading...</p>}

      {!loading && route.parcels.length === 0 && (
        <p className="text-center text-gray-500 py-10">No parcels for this day 🎉</p>
      )}

      {/* stops */}
      <div className="space-y-3">
        {route.parcels.map((p) => {
          const isNext = nextStop && nextStop._id === p._id;
          const finished = ["delivered", "returned"].includes(p.status);

          return (
            <div
              key={p._id}
              className={`bg-white rounded-lg shadow p-4 ${isNext ? "ring-2 ring-indigo-600" : ""} ${
                finished ? "opacity-60" : ""
              }`}
            >
              {isNext && <p className="text-xs font-bold text-indigo-600 mb-1">NEXT STOP</p>}

              <div className="flex gap-3">
                <div className="w-10 h-10 shrink-0 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold">
                  {p.stopNumber}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <p className="font-semibold truncate">{p.recipient.name}</p>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="text-sm text-gray-600">{p.recipient.address}</p>
                  <p className="text-sm text-gray-600">
                    {p.recipient.city} · <span className="font-bold">{p.recipient.postcode}</span>
                  </p>
                  <p className="text-xs text-gray-400 font-mono mt-1">{p.trackingNumber}</p>
                </div>
              </div>

              {p.preference?.option && p.preference.option !== "none" && (
                <p className="mt-3 bg-yellow-50 border border-yellow-300 text-yellow-800 text-sm rounded p-2">
                  📌 {p.preference.option === "safe_place" ? "Safe place" : "Neighbour"}: {p.preference.note}
                </p>
              )}

              {p.status === "failed" && p.failedReason && (
                <p className="mt-2 text-sm text-red-600">Failed: {p.failedReason}</p>
              )}

              {p.status === "delivered" && p.deliveredTo && (
                <p className="mt-2 text-sm text-green-700">✅ Left: {p.deliveredTo}</p>
              )}

              {!finished && (
                <div className="flex gap-2 mt-3">
                  {p.recipient.phone && (
                    <a href={`tel:${p.recipient.phone}`} className="flex-1 text-center border rounded py-2 text-sm font-medium">
                      📞 Call
                    </a>
                  )}
                  {p.location?.lat && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${p.location.lat},${p.location.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 text-center border rounded py-2 text-sm font-medium"
                    >
                      🧭 Navigate
                    </a>
                  )}
                </div>
              )}

              {!finished && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {p.status === "out_for_delivery" && (
                    <Link
                      to={`/driver/deliver/${p.trackingNumber}`}
                      className="flex-1 text-center bg-green-600 text-white rounded py-2 text-sm font-medium"
                    >
                      📷 Deliver
                    </Link>
                  )}
                  {(ACTIONS[p.status] || []).map((a) => (
                    <button
                      key={a.status}
                      onClick={() => handleStatus(p, a.status)}
                      disabled={busyId === p._id}
                      className={`flex-1 ${a.style} text-white rounded py-2 text-sm font-medium disabled:opacity-50`}
                    >
                      {busyId === p._id ? "..." : a.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DriverRoute;