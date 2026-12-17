import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { createSocket } from "../socket";
import StatusBadge from "../components/StatusBadge";

const todayLocal = () => new Date().toLocaleDateString("en-CA"); // "2026-12-17"

// put jobs with the same stop number together
const groupStops = (jobs) => {
  const stops = new Map();
  jobs.forEach((job) => {
    if (!stops.has(job.stopNumber)) stops.set(job.stopNumber, []);
    stops.get(job.stopNumber).push(job);
  });
  return [...stops.entries()].sort((a, b) => a[0] - b[0]);
};

// one-line summary of where the driver is in their day
const routeState = (r) => {
  if (r.parcels === 0) return { text: "No route", style: "bg-gray-100 text-gray-500" };

  const started = r.jobs.some((j) => ["out_for_delivery", "delivered", "failed", "collected"].includes(j.status));
  const onRoad = r.jobs.some((j) => j.status === "out_for_delivery");

  if (!started) {
    return r.loaded < r.deliveries
      ? { text: `Loading van ${r.loaded}/${r.deliveries}`, style: "bg-blue-100 text-blue-700" }
      : { text: "Loaded — ready to go", style: "bg-indigo-100 text-indigo-700" };
  }
  if (onRoad) return { text: "🚚 On the road", style: "bg-yellow-100 text-yellow-800" };
  return { text: "✅ Finished", style: "bg-green-100 text-green-700" };
};

const RoutesPage = () => {
  const [date, setDate] = useState(todayLocal());
  const [data, setData] = useState({ routes: [], unassigned: [] });
  const [selected, setSelected] = useState([]);
  const [driverId, setDriverId] = useState("");
  const [openId, setOpenId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.get(`/parcels/routes?date=${date}`);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load routes");
    }
  };

  useEffect(() => {
    setSelected([]);
    load();

    // drivers scanning → refresh live
    const socket = createSocket();
    socket.on("parcels:updated", load);
    return () => socket.disconnect();
  }, [date]);

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allSelected = data.unassigned.length > 0 && selected.length === data.unassigned.length;
  const toggleAll = () => setSelected(allSelected ? [] : data.unassigned.map((p) => p._id));

  const handleAssign = async () => {
    setMessage("");
    setError("");
    if (!driverId) return setError("Choose a driver first");
    if (selected.length === 0) return setError("Tick at least one parcel");

    setSaving(true);
    try {
      const res = await api.post("/parcels/bulk-assign", { parcelIds: selected, driverId, deliveryDate: date });
      const skipped = res.data.skipped?.length ? ` (skipped: ${res.data.skipped.join(", ")})` : "";
      setMessage(res.data.message + skipped);
      setSelected([]);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not assign");
    } finally {
      setSaving(false);
    }
  };

  const activeDrivers = data.routes.filter((r) => r.driver.isActive).map((r) => r.driver);
  const totalParcels = data.routes.reduce((sum, r) => sum + r.parcels, 0);
  const totalStops = data.routes.reduce((sum, r) => sum + r.stops, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* header */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
        <h1 className="text-2xl font-bold">Routes</h1>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border rounded px-3 py-2 bg-white"
        />
      </div>
      <p className="text-gray-500 text-sm mb-4">
        {data.routes.filter((r) => r.parcels > 0).length} drivers out · {totalParcels} parcels · {totalStops} stops ·{" "}
        {data.unassigned.length} waiting for a driver
      </p>

      {error && <p className="bg-red-100 text-red-700 p-2 rounded mb-4">{error}</p>}
      {message && <p className="bg-green-100 text-green-700 p-2 rounded mb-4">{message}</p>}

      <div className="grid lg:grid-cols-5 gap-6">
        {/* LEFT: unassigned */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-semibold">Waiting for a driver ({data.unassigned.length})</h2>
              {data.unassigned.length > 0 && (
                <button onClick={toggleAll} className="text-indigo-600 text-sm font-medium">
                  {allSelected ? "Clear" : "Select all"}
                </button>
              )}
            </div>

            {data.unassigned.length === 0 && (
              <p className="text-gray-500 text-sm py-4 text-center">Everything is on a route 🎉</p>
            )}

            <ul className="space-y-2 max-h-96 overflow-y-auto">
              {data.unassigned.map((p) => (
                <li key={p._id}>
                  <label
                    className={`flex gap-3 items-start border rounded p-2 cursor-pointer ${
                      selected.includes(p._id) ? "border-indigo-600 bg-indigo-50" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(p._id)}
                      onChange={() => toggle(p._id)}
                      className="mt-1"
                    />
                    <div className="flex-1 text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="font-mono font-medium">
                          {p.type === "collection" ? "📥" : "📦"} {p.trackingNumber}
                        </span>
                        <StatusBadge status={p.status} type={p.type} />
                      </div>
                      <p>{p.recipient.name}</p>
                      <p className="text-gray-500">
                        {p.recipient.address}, <b>{p.recipient.postcode}</b>
                      </p>
                    </div>
                  </label>
                </li>
              ))}
            </ul>

            {/* assign bar */}
            {data.unassigned.length > 0 && (
              <div className="border-t mt-3 pt-3 space-y-2">
                <select
                  value={driverId}
                  onChange={(e) => setDriverId(e.target.value)}
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="">Choose a driver</option>
                  {activeDrivers.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.vehicleReg})
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleAssign}
                  disabled={saving}
                  className="w-full bg-indigo-600 text-white py-2 rounded font-medium disabled:opacity-50"
                >
                  {saving ? "Assigning..." : `Assign ${selected.length || ""} to route`}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: driver routes */}
        <div className="lg:col-span-3 space-y-3">
          {data.routes.map((r) => {
            const state = routeState(r);
            const done = r.delivered + r.collected;
            const isOpen = openId === r.driver._id;

            return (
              <div key={r.driver._id} className="bg-white rounded-lg shadow">
                <button
                  onClick={() => setOpenId(isOpen ? null : r.driver._id)}
                  className="w-full text-left p-4"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="font-semibold">
                        {r.driver.name} {!r.driver.isActive && <span className="text-xs text-gray-400">(disabled)</span>}
                      </p>
                      <p className="text-xs text-gray-500 font-mono">{r.driver.vehicleReg}</p>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded ${state.style}`}>{state.text}</span>
                  </div>

                  {r.parcels > 0 && (
                    <>
                      <div className="grid grid-cols-4 gap-2 mt-3 text-center">
                        <div>
                          <p className="text-lg font-bold">{r.parcels}</p>
                          <p className="text-xs text-gray-500">parcels</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold">{r.stops}</p>
                          <p className="text-xs text-gray-500">stops</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold">
                            {r.loaded}/{r.deliveries}
                          </p>
                          <p className="text-xs text-gray-500">loaded</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-green-600">
                            {r.delivered}/{r.deliveries}
                          </p>
                          <p className="text-xs text-gray-500">delivered</p>
                        </div>
                      </div>

                      <p className="text-xs text-gray-600 mt-2">
                        📥 {r.collections} collection{r.collections === 1 ? "" : "s"} · {r.collected} collected
                        {r.failed > 0 && <span className="text-red-600"> · {r.failed} failed</span>}
                      </p>

                      <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                        <div
                          className="bg-green-500 h-2 rounded-full transition-all"
                          style={{ width: `${Math.round((done / r.parcels) * 100)}%` }}
                        />
                      </div>
                      <p className="text-xs text-indigo-600 mt-2">{isOpen ? "Hide stops ▲" : "Show stops ▼"}</p>
                    </>
                  )}
                </button>

                {/* stop list */}
                {isOpen && r.parcels > 0 && (
                  <ol className="border-t px-4 py-3 space-y-3">
                    {groupStops(r.jobs).map(([stop, jobs]) => (
                      <li key={stop} className="flex gap-3">
                        <div className="w-8 h-8 shrink-0 rounded-full bg-indigo-600 text-white text-sm flex items-center justify-center font-bold">
                          {stop}
                        </div>
                        <div className="flex-1 text-sm">
                          <p className="font-medium">
                            {jobs[0].recipient.address}, {jobs[0].recipient.postcode}
                            {jobs.length > 1 && (
                              <span className="ml-2 text-xs bg-gray-100 px-2 py-0.5 rounded">{jobs.length} parcels</span>
                            )}
                          </p>
                          <ul className="mt-1 space-y-1">
                            {jobs.map((j) => (
                              <li key={j._id} className="flex justify-between items-center gap-2">
                                <Link to={`/admin/parcels/${j._id}`} className="font-mono text-indigo-600">
                                  {j.type === "collection" ? "📥" : "📦"} {j.trackingNumber}
                                </Link>
                                <StatusBadge status={j.status} type={j.type} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default RoutesPage;