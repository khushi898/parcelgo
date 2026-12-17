import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { createSocket } from "../socket";
import LocationSharer from "../components/LocationSharer";
import StatusBadge from "../components/StatusBadge";

const FINISHED = ["delivered", "collected", "failed", "at_depot"];

const isLoaded = (p) => Boolean(p.loadedAt) || ["out_for_delivery", "delivered", "failed"].includes(p.status);

// many parcels at one address = one stop
const groupStops = (parcels) => {
  const map = {};
  parcels.forEach((p) => {
    const key = p.stopNumber || 0;
    if (!map[key]) {
      map[key] = { stopNumber: key, name: p.recipient?.name, address: p.recipient?.address, postcode: p.recipient?.postcode, parcels: [] };
    }
    map[key].parcels.push(p);
  });
  return Object.values(map).sort((a, b) => a.stopNumber - b.stopNumber);
};

const DriverRoute = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/driver/parcels");
      setData(res.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your route");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // live: admin assigns a parcel or a scan happens → reload
  useEffect(() => {
    const socket = createSocket();
    socket.on("route:updated", load);
    socket.on("parcel:updated", load);
    return () => socket.disconnect();
  }, [load]);

  const startRoute = async () => {
    setStarting(true);
    setMessage("");
    try {
      const res = await api.post("/driver/start-route");
      setMessage(res.data.message || "Route started 🚚");
      load();
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not start route");
    } finally {
      setStarting(false);
    }
  };

  const changeStatus = async (p, status) => {
    let note = "";
    if (status === "failed") {
      note = window.prompt("Why couldn't you finish this? (e.g. No answer)");
      if (!note) return;
    }
    try {
      await api.patch(`/driver/parcels/${p._id}/status`, { status, note });
      load();
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not update parcel");
    }
  };

  if (error) return <p className="p-4 text-red-600">{error}</p>;
  if (!data) return <p className="p-4">Loading your route...</p>;

  const parcels = data.parcels || [];
  const started = data.routeStarted;
  const stops = groupStops(parcels);
  const deliveries = parcels.filter((p) => p.type !== "collection");
  const loadedCount = deliveries.filter(isLoaded).length;
  const allLoaded = loadedCount === deliveries.length;
  const finishedCount = parcels.filter((p) => FINISHED.includes(p.status)).length;
  const toUnload = parcels.filter((p) => ["collected", "failed"].includes(p.status));

  if (parcels.length === 0) {
    return (
      <div className="max-w-md mx-auto p-4 text-center">
        <p className="text-4xl">☕</p>
        <p className="font-semibold mt-2">No parcels on your route today</p>
      </div>
    );
  }

  const actions = (p) => {
    const tn = p.trackingNumber;

    if (p.status === "out_for_delivery" && p.type !== "collection") {
      return (
        <div className="flex gap-2 mt-2">
          <Link to={`/driver/scan?mode=handover&expect=${tn}`} className="flex-1 text-center bg-green-600 text-white rounded-lg py-2 text-sm">
            📷 Scan & deliver
          </Link>
          <button onClick={() => changeStatus(p, "failed")} className="px-3 border border-red-300 text-red-600 rounded-lg text-sm">
            Failed
          </button>
        </div>
      );
    }

    if (p.status === "out_for_delivery" && p.type === "collection") {
      return (
        <div className="flex gap-2 mt-2">
          <Link to={`/driver/scan?mode=collect&expect=${tn}`} className="flex-1 text-center bg-gray-900 text-white rounded-lg py-2 text-sm">
            📷 Scan to collect
          </Link>
          <button onClick={() => changeStatus(p, "failed")} className="px-3 border border-red-300 text-red-600 rounded-lg text-sm">
            Failed
          </button>
        </div>
      );
    }

    if (p.status === "failed") {
      return (
        <button onClick={() => changeStatus(p, "out_for_delivery")} className="mt-2 text-sm text-blue-600">
          ↩ Try again
        </button>
      );
    }

    if (!started && p.type !== "collection") {
      return <p className="mt-1 text-xs">{isLoaded(p) ? "✅ In van" : "⏳ Not loaded yet"}</p>;
    }

    if (!started && p.type === "collection") {
      return <p className="mt-1 text-xs text-gray-500">📥 Collect when you're on the road</p>;
    }

    return null;
  };

  return (
    <div className="max-w-md mx-auto p-4 space-y-4">
      {/* summary */}
      <div className="bg-white rounded-xl shadow p-4">
        <h1 className="text-xl font-bold">Today's route</h1>
        <p className="text-gray-600 text-sm">
          {parcels.length} parcels · {stops.length} stops
          {data.collections > 0 && ` · ${data.collections} collection(s)`}
        </p>

        {!started ? (
          <div className="mt-4 space-y-3">
            <div>
              <div className="flex justify-between text-sm">
                <span className="font-semibold">1. Load the van</span>
                <span>{loadedCount}/{deliveries.length}</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full mt-1">
                <div
                  className="h-2 bg-blue-600 rounded-full"
                  style={{ width: `${deliveries.length ? (loadedCount / deliveries.length) * 100 : 100}%` }}
                />
              </div>
            </div>

            <Link to="/driver/scan?mode=load" className="block text-center bg-blue-600 text-white rounded-lg py-3 font-semibold">
              📦 Scan to load van
            </Link>

            <button
              onClick={startRoute}
              disabled={!allLoaded || starting}
              className="w-full rounded-lg py-3 font-semibold bg-green-600 text-white disabled:bg-gray-300 disabled:text-gray-600"
            >
              {starting ? "Starting..." : allLoaded ? "🚚 2. Start route" : `🔒 Load ${deliveries.length - loadedCount} more to start`}
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div>
              <div className="flex justify-between text-sm">
                <span className="font-semibold">🚚 On the road</span>
                <span>{finishedCount}/{parcels.length} done</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full mt-1">
                <div className="h-2 bg-green-600 rounded-full" style={{ width: `${(finishedCount / parcels.length) * 100}%` }} />
              </div>
            </div>
            <LocationSharer />
          </div>
        )}

        {message && <p className="mt-3 text-sm bg-gray-100 rounded-lg px-3 py-2">{message}</p>}
      </div>

      {/* back at depot */}
      {started && toUnload.length > 0 && (
        <Link to="/driver/scan?mode=unload" className="block bg-amber-100 text-amber-900 rounded-xl p-4">
          <p className="font-semibold">🏁 Back at the depot?</p>
          <p className="text-sm">Unload {toUnload.length} parcel(s) — collections and failed deliveries</p>
        </Link>
      )}

      {/* stops */}
      {stops.map((stop) => {
        const stopDone = stop.parcels.every((p) => FINISHED.includes(p.status));
        return (
          <div key={stop.stopNumber} className={`bg-white rounded-xl shadow p-4 ${stopDone ? "opacity-50" : ""}`}>
            <div className="flex gap-3">
              <span className="w-8 h-8 shrink-0 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                {stop.stopNumber}
              </span>
              <div>
                <p className="font-semibold">{stop.address}</p>
                <p className="text-sm text-gray-500">
                  {stop.postcode} · {stop.name}
                  {stop.parcels.length > 1 && ` · ${stop.parcels.length} parcels`}
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-3">
              {stop.parcels.map((p) => (
                <div key={p._id} className="border-t pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm">
                      {p.type === "collection" ? "📥" : "📦"} {p.trackingNumber}
                    </span>
                    <StatusBadge status={p.status} type={p.type} />
                  </div>
                  {actions(p)}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default DriverRoute;