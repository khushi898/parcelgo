import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";

const OPTIONS = [
  { value: "none", label: "No preference" },
  { value: "safe_place", label: "📌 Safe place" },
  { value: "neighbour", label: "🏠 Neighbour" },
];

// instructions can only change before the van leaves (same rule as the server)
const CHANGEABLE = ["created", "loaded", "at_depot"];

// finished = delivered, or a collection that's been picked up
const isDone = (p) =>
  ["delivered", "returned"].includes(p.status) ||
  (p.type === "collection" && ["collected", "at_depot"].includes(p.status));

// the form for one parcel — keeps its own state
const PreferenceForm = ({ parcel, onSaved }) => {
  const [option, setOption] = useState(parcel.preference?.option || "none");
  const [note, setNote] = useState(parcel.preference?.note || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.patch(`/customer/parcels/${parcel._id}/preference`, { option, note });
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="mt-3 border-t pt-3 space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => setOption(o.value)}
            className={`border rounded py-2 text-xs sm:text-sm ${
              option === o.value ? "bg-indigo-600 text-white" : "bg-white"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {option !== "none" && (
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={option === "safe_place" ? "e.g. Behind the green bin" : "e.g. No. 12, Mrs Smith"}
          className="w-full border rounded px-3 py-2"
          required
        />
      )}

      {error && <p className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</p>}

      <button
        disabled={saving}
        className="w-full bg-indigo-600 text-white py-2 rounded font-medium disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save instructions"}
      </button>
    </form>
  );
};

const MyParcels = () => {
  const { user } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null); // which parcel's form is open
  const [message, setMessage] = useState("");

  const loadParcels = async () => {
    try {
      const res = await api.get("/customer/parcels");
      setParcels(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your parcels");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadParcels();
  }, []);

  const handleSaved = () => {
    setOpenId(null);
    setMessage("Delivery instructions saved ✓");
    loadParcels();
    setTimeout(() => setMessage(""), 3000);
  };

  const active = parcels.filter((p) => !isDone(p));
  const done = parcels.filter(isDone);

  const formatDay = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
      : "Not scheduled yet";

  const ParcelCard = ({ p }) => {
    const isCollection = p.type === "collection";
    const canChange = !isCollection && CHANGEABLE.includes(p.status);
    const pref = p.preference;

    // the line under the header
    let info;
    if (isCollection && isDone(p)) info = <>📥 Collected — on its way back to {p.sender.name}</>;
    else if (p.status === "delivered") info = <>✅ Delivered{p.deliveredTo && ` · ${p.deliveredTo}`}</>;
    else
      info = (
        <>
          📅 {isCollection ? "Collection" : "Delivery"}: {formatDay(p.deliveryDate)}
          {p.driver && ` · Driver: ${p.driver.name.split(" ")[0]}`}
        </>
      );

    return (
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex justify-between items-start gap-2">
          <div>
            <p className="font-mono font-medium">
              {isCollection ? "📥" : "📦"} {p.trackingNumber}
            </p>
            <p className="text-sm text-gray-500">
              {isCollection ? `Collection · returning to ${p.sender.name}` : `From ${p.sender.name}`}
            </p>
          </div>
          <StatusBadge status={p.status} type={p.type} />
        </div>

        <p className="text-sm text-gray-700 mt-2">{info}</p>

        {!isCollection && pref?.option && pref.option !== "none" && (
          <p className="text-sm mt-2 bg-yellow-50 border border-yellow-300 text-yellow-800 rounded p-2">
            📌 {pref.option === "safe_place" ? "Safe place" : "Neighbour"}: {pref.note}
          </p>
        )}

        {isCollection && !isDone(p) && (
          <p className="text-sm mt-2 bg-blue-50 text-blue-800 rounded p-2">
            📦 Please have the parcel packed and ready for the driver.
          </p>
        )}

        <div className="flex gap-2 mt-3">
          <Link
            to={`/track/${p.trackingNumber}`}
            className="flex-1 text-center border rounded py-2 text-sm font-medium"
          >
            Track
          </Link>
          {canChange && (
            <button
              onClick={() => setOpenId(openId === p._id ? null : p._id)}
              className="flex-1 bg-indigo-50 text-indigo-700 rounded py-2 text-sm font-medium"
            >
              {openId === p._id ? "Close" : "Change delivery instructions"}
            </button>
          )}
        </div>

        {!isCollection && !canChange && !isDone(p) && (
          <p className="text-xs text-gray-400 mt-2">
            Instructions can't be changed now — your parcel is already on its way.
          </p>
        )}

        {openId === p._id && <PreferenceForm parcel={p} onSaved={handleSaved} />}
      </div>
    );
  };

  if (loading) return <p className="p-6">Loading...</p>;

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold">My Parcels</h1>
      <p className="text-gray-600 text-sm mb-6">Deliveries and collections for {user.email}</p>

      {error && <p className="bg-red-100 text-red-700 p-2 rounded mb-4">{error}</p>}
      {message && <p className="bg-green-100 text-green-700 p-2 rounded mb-4">{message}</p>}

      {parcels.length === 0 && (
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <p className="text-4xl mb-2">📭</p>
          <p className="font-medium">No parcels yet</p>
          <p className="text-gray-500 text-sm">
            When someone sends you a parcel or books a collection, it will appear here.
          </p>
        </div>
      )}

      {active.length > 0 && (
        <>
          <h2 className="font-semibold mb-3">In progress ({active.length})</h2>
          <div className="space-y-3 mb-8">
            {active.map((p) => (
              <ParcelCard key={p._id} p={p} />
            ))}
          </div>
        </>
      )}

      {done.length > 0 && (
        <>
          <h2 className="font-semibold mb-3 text-gray-500">Completed ({done.length})</h2>
          <div className="space-y-3 opacity-80">
            {done.map((p) => (
              <ParcelCard key={p._id} p={p} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default MyParcels;