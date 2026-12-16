import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import StatusBadge from "../components/StatusBadge";
import ShippingLabel from "../components/ShippingLabel";
import { STATUS_LABELS } from "../utils/status";

const today = () => new Date().toISOString().slice(0, 10); // "2026-12-16"

const ParcelDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [parcel, setParcel] = useState(null);
  const [error, setError] = useState("");

  // assign driver
  const [drivers, setDrivers] = useState([]);
  const [driverId, setDriverId] = useState("");
  const [date, setDate] = useState(today());
  const [assigning, setAssigning] = useState(false);
  const [assignMsg, setAssignMsg] = useState("");
  const [assignError, setAssignError] = useState("");

  const loadParcel = async () => {
    try {
      const res = await api.get(`/parcels/${id}`);
      setParcel(res.data);
      setDriverId(res.data.driver?._id || "");
      setDate(res.data.deliveryDate ? res.data.deliveryDate.slice(0, 10) : today());
    } catch (err) {
      setError(err.response?.data?.message || "Could not load parcel");
    }
  };

  useEffect(() => {
    loadParcel();
    // only active drivers can be chosen
    api
      .get("/users/drivers")
      .then((res) => setDrivers(res.data.filter((d) => d.isActive)))
      .catch(() => {});
  }, [id]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setAssignMsg("");
    setAssignError("");
    setAssigning(true);
    try {
      const res = await api.patch(`/parcels/${id}/assign`, { driverId, deliveryDate: date });
      setAssignMsg(`Assigned — stop ${res.data.stopNumber}`);
      await loadParcel(); // reload so the driver name shows
    } catch (err) {
      setAssignError(err.response?.data?.message || "Could not assign driver");
    } finally {
      setAssigning(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this parcel?")) return;
    try {
      await api.delete(`/parcels/${id}`);
      navigate("/admin");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete parcel");
    }
  };

  if (error) return <p className="p-6 text-red-600">{error}</p>;
  if (!parcel) return <p className="p-6">Loading...</p>;

  const canAssign = !["delivered", "returned"].includes(parcel.status);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* top bar — hidden when printing */}
      <div className="print:hidden">
        <Link to="/admin" className="text-indigo-600 text-sm">← Back to dashboard</Link>
        <div className="flex flex-wrap justify-between items-center gap-3 mt-2 mb-6">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono">{parcel.trackingNumber}</h1>
            <StatusBadge status={parcel.status} />
          </div>
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="bg-indigo-600 text-white px-4 py-2 rounded font-medium">
              🖨️ Print label
            </button>
            {parcel.status === "created" && (
              <button onClick={handleDelete} className="bg-red-600 text-white px-4 py-2 rounded font-medium">
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* label — the only thing that prints */}
        <div>
          <ShippingLabel parcel={parcel} />
        </div>

        {/* right side — hidden when printing */}
        <div className="space-y-4 print:hidden">
          {/* assign driver */}
          {canAssign && (
            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="font-semibold mb-3">
                {parcel.driver ? "Re-assign driver" : "Assign driver"}
              </h2>

              {assignError && <p className="bg-red-100 text-red-700 p-2 rounded mb-2 text-sm">{assignError}</p>}
              {assignMsg && <p className="bg-green-100 text-green-700 p-2 rounded mb-2 text-sm">{assignMsg}</p>}

              <form onSubmit={handleAssign} className="flex flex-col sm:flex-row gap-2">
                <select
                  value={driverId}
                  onChange={(e) => setDriverId(e.target.value)}
                  className="flex-1 border rounded px-3 py-2"
                  required
                >
                  <option value="">Choose a driver</option>
                  {drivers.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.vehicleReg})
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="border rounded px-3 py-2"
                  required
                />
                <button
                  disabled={assigning}
                  className="bg-indigo-600 text-white px-4 py-2 rounded font-medium disabled:opacity-50"
                >
                  {assigning ? "Saving..." : "Assign"}
                </button>
              </form>
            </div>
          )}

          {/* delivery info */}
          <div className="bg-white rounded-lg shadow p-4 text-sm space-y-1">
            <h2 className="font-semibold mb-2">Delivery</h2>
            <p>
              <span className="text-gray-500">Driver:</span>{" "}
              {parcel.driver ? `${parcel.driver.name} (${parcel.driver.vehicleReg})` : "Unassigned"}
            </p>
            <p>
              <span className="text-gray-500">Date:</span>{" "}
              {parcel.deliveryDate ? new Date(parcel.deliveryDate).toLocaleDateString("en-GB") : "Not set"}
            </p>
            {parcel.stopNumber && (
              <p><span className="text-gray-500">Stop:</span> {parcel.stopNumber}</p>
            )}
            <p><span className="text-gray-500">Recipient email:</span> {parcel.recipient.email || "—"}</p>
            <p><span className="text-gray-500">Recipient phone:</span> {parcel.recipient.phone || "—"}</p>
            {parcel.preference?.option !== "none" && (
              <p>
                <span className="text-gray-500">Preference:</span>{" "}
                {parcel.preference.option.replace("_", " ")} – {parcel.preference.note}
              </p>
            )}
            {parcel.failedReason && (
              <p className="text-red-600"><span className="text-gray-500">Failed:</span> {parcel.failedReason}</p>
            )}
            {parcel.proofPhoto && (
              <div className="pt-2">
                <p className="text-gray-500 mb-1">Proof of delivery ({parcel.deliveredTo}):</p>
                <img src={parcel.proofPhoto} alt="Proof of delivery" className="rounded w-48" />
              </div>
            )}
          </div>

          {/* timeline */}
          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="font-semibold mb-3">Timeline</h2>
            <ul className="space-y-3">
              {[...parcel.statusHistory].reverse().map((item, i) => (
                <li key={i} className="border-l-4 border-indigo-600 pl-3 text-sm">
                  <p className="font-medium">{STATUS_LABELS[item.status]}</p>
                  {item.note && <p className="text-gray-600">{item.note}</p>}
                  <p className="text-gray-400 text-xs">
                    {new Date(item.at || item.createdAt).toLocaleString("en-GB")}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParcelDetail;