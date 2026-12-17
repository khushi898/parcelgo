import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { createSocket } from "../socket";
import LiveMap from "../components/LiveMap";
import { STATUS_LABELS, COLLECTION_LABELS } from "../utils/status";

// progress steps + which step each status lights up
const DELIVERY_STEPS = ["Order received", "Loaded in van", "Out for delivery", "Delivered"];
const DELIVERY_INDEX = {
  created: 0,
  at_depot: 0,
  returned: 0,
  loaded: 1,
  out_for_delivery: 2,
  failed: 2,
  delivered: 3,
};

const COLLECTION_STEPS = ["Booked", "Driver on the way", "Collected", "At depot"];
const COLLECTION_INDEX = {
  created: 0,
  out_for_delivery: 1,
  failed: 1,
  collected: 2,
  at_depot: 3,
};

const ICONS = {
  created: "📦",
  loaded: "🚐",
  collected: "📥",
  at_depot: "🏢",
  out_for_delivery: "🚚",
  delivered: "✅",
  failed: "⚠️",
  returned: "↩️",
};

const Track = () => {
  const { trackingNumber } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [van, setVan] = useState(null); // live driver location

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/track/${trackingNumber}`);
        setData(res.data);
        setError("");
      } catch (err) {
        setData(null);
        setError(err.response?.data?.message || "Could not find this parcel");
      } finally {
        setLoading(false);
      }
    };

    setLoading(true);
    setVan(null);
    load();

    // live connection
    const socket = createSocket();
    const join = () => socket.emit("track:join", trackingNumber);

    socket.on("connect", join); // join (and re-join after a reconnect)
    socket.on("driver:location", (location) => setVan(location));

    // driver changed something → reload details and re-join
    const refresh = async () => {
      await load();
      join();
    };
    socket.on("parcel:updated", refresh);
    socket.on("route:updated", refresh);

    return () => socket.disconnect();
  }, [trackingNumber]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/track/${search.trim().toUpperCase()}`);
      setSearch("");
    }
  };

  const formatDay = (date) =>
    new Date(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  const searchBox = (
    <form onSubmit={handleSearch} className="flex gap-2 mb-6">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Track another parcel"
        className="flex-1 border rounded px-3 py-2 uppercase bg-white"
      />
      <button className="bg-indigo-600 text-white px-4 rounded font-medium">Track</button>
    </form>
  );

  if (loading) return <p className="p-6 text-center">Loading...</p>;

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        {searchBox}
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <p className="text-4xl mb-2">🔍</p>
          <h1 className="text-xl font-bold mb-1">Parcel not found</h1>
          <p className="text-gray-600">
            We couldn't find <span className="font-mono">{trackingNumber}</span>. Check the number and try again.
          </p>
        </div>
      </div>
    );
  }

  const isCollection = data.type === "collection";
  const steps = isCollection ? COLLECTION_STEPS : DELIVERY_STEPS;
  const current = (isCollection ? COLLECTION_INDEX : DELIVERY_INDEX)[data.status] ?? 0;
  const isFailed = data.status === "failed";
  const isOut = data.status === "out_for_delivery";
  const isFinished = isCollection ? ["collected", "at_depot"].includes(data.status) : data.status === "delivered";
  const canChangePreference = !isCollection && ["created", "loaded", "at_depot"].includes(data.status);

  const label = (status) => (isCollection && COLLECTION_LABELS[status]) || STATUS_LABELS[status];

  const etaText = () => {
    if (!isOut || data.stopsAway === null || data.stopsAway === undefined) return null;
    const job = isCollection ? "to collect your parcel" : "to you";
    if (data.stopsAway === 0) return `${data.driverName} is on the way ${job} now — you're next!`;
    const minutes = data.stopsAway * 10;
    return `${data.driverName} is ${data.stopsAway} ${data.stopsAway === 1 ? "stop" : "stops"} away · about ${minutes} minutes`;
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      {searchBox}

      {/* main status card */}
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-sm text-gray-500">
          {isCollection ? (
            <>📥 Collection <span className="font-mono">{data.trackingNumber}</span> · returning to {data.sender}</>
          ) : (
            <>Parcel <span className="font-mono">{data.trackingNumber}</span> from {data.sender}</>
          )}
        </p>

        <div className="flex items-center gap-3 mt-2">
          <span className="text-4xl">{ICONS[data.status]}</span>
          <h1 className="text-2xl font-bold">{data.statusText}</h1>
        </div>

        {data.deliveryDate && !isFinished && (
          <p className="mt-2 text-gray-700">
            {isCollection ? "Collection day" : "Delivery day"}: <b>{formatDay(data.deliveryDate)}</b>
          </p>
        )}

        {etaText() && (
          <p className="mt-3 bg-indigo-50 text-indigo-800 rounded p-3 font-medium">🚚 {etaText()}</p>
        )}

        {isFailed && (
          <p className="mt-3 bg-red-50 text-red-700 rounded p-3">
            Reason: {data.failedReason}.{" "}
            {isCollection ? "We'll arrange another collection." : "We'll try again soon."}
          </p>
        )}

        {/* progress tracker */}
        <div className="flex items-center mt-6">
          {steps.map((step, i) => {
            const done = i <= current;
            const red = isFailed && i === current;
            return (
              <div key={step} className="flex-1 flex flex-col items-center relative">
                {i > 0 && (
                  <div
                    className={`absolute top-3 right-1/2 w-full h-1 ${
                      i <= current ? "bg-indigo-600" : "bg-gray-200"
                    }`}
                  />
                )}
                <div
                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                    red ? "bg-red-600" : done ? "bg-indigo-600" : "bg-gray-300"
                  }`}
                >
                  {red ? "!" : done ? "✓" : i + 1}
                </div>
                <p className={`text-xs mt-2 text-center ${done ? "font-medium" : "text-gray-400"}`}>{step}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* LIVE MAP — only while the driver is on the way */}
      {isOut && (
        <div className="bg-white rounded-lg shadow p-4 mt-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold">Live tracking</h2>
            {van ? (
              <span className="text-xs text-green-700 font-medium">
                📍 Live · updated {new Date(van.at).toLocaleTimeString("en-GB")}
              </span>
            ) : (
              <span className="text-xs text-gray-400">Waiting for driver's location...</span>
            )}
          </div>
          <LiveMap van={van} home={data.destination} />
        </div>
      )}

      {/* delivered: photo + where */}
      {!isCollection && data.status === "delivered" && (
        <div className="bg-white rounded-lg shadow p-6 mt-4">
          <h2 className="font-semibold mb-2">Proof of delivery</h2>
          <p className="text-gray-700 mb-3">
            Left: <b>{data.deliveredTo}</b>
          </p>
          {data.proofPhoto && (
            <img src={data.proofPhoto} alt="Your delivered parcel" className="rounded-lg w-full max-h-80 object-cover" />
          )}
        </div>
      )}

      {/* collection: what to do */}
      {isCollection && !isFinished && (
        <div className="bg-white rounded-lg shadow p-6 mt-4">
          <h2 className="font-semibold mb-1">Getting ready for collection</h2>
          <p className="text-gray-700 text-sm">
            📦 Please have the parcel packed and ready. Our driver will check it and scan it before it goes in the van.
          </p>
        </div>
      )}

      {/* delivery instructions */}
      {!isCollection && data.status !== "delivered" && (
        <div className="bg-white rounded-lg shadow p-6 mt-4">
          <h2 className="font-semibold mb-1">Delivery instructions</h2>
          {data.preference?.option && data.preference.option !== "none" ? (
            <p className="text-gray-700">
              📌 {data.preference.option === "safe_place" ? "Safe place" : "Neighbour"}: {data.preference.note}
            </p>
          ) : (
            <p className="text-gray-500">No instructions yet.</p>
          )}
          {canChangePreference && (
            <Link to="/my-parcels" className="inline-block mt-2 text-indigo-600 font-medium text-sm">
              Log in to choose a safe place or neighbour →
            </Link>
          )}
        </div>
      )}

      {/* timeline */}
      <div className="bg-white rounded-lg shadow p-6 mt-4">
        <h2 className="font-semibold mb-3">Tracking history</h2>
        <ul className="space-y-3">
          {data.timeline.map((item, i) => (
            <li key={i} className={`border-l-4 pl-3 text-sm ${i === 0 ? "border-indigo-600" : "border-gray-200"}`}>
              <p className="font-medium">{label(item.status)}</p>
              {item.note && <p className="text-gray-600">{item.note}</p>}
              <p className="text-gray-400 text-xs">
                {item.at ? new Date(item.at).toLocaleString("en-GB") : ""}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-center text-xs text-gray-400 mt-4">🟢 This page updates live</p>
    </div>
  );
};

export default Track;