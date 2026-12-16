import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import api from "../api/axios";
import StatusBadge from "../components/StatusBadge";

// which buttons each status gets (same rules as the backend)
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

const ScanParcel = () => {
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState("");
  const [parcel, setParcel] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const stopScanner = async () => {
    try {
      if (scannerRef.current?.isScanning) await scannerRef.current.stop();
    } catch {
      // already stopped
    }
    setScanning(false);
  };

  // turn the camera off when leaving this page
  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const findParcel = async (trackingNumber) => {
    setError("");
    setParcel(null);
    try {
      const res = await api.get(`/driver/parcels/scan/${trackingNumber.trim()}`);
      setParcel(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Parcel not found");
    }
  };

  const startScanner = async () => {
    setError("");
    setParcel(null);
    try {
      const scanner = new Html5Qrcode("reader");
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" }, // back camera on phones
        { fps: 10, qrbox: 220 },
        async (text) => {
          await stopScanner(); // stop after the first good scan
          findParcel(text);
        },
        () => {} // ignore "no QR in this frame"
      );
      setScanning(true);
    } catch {
      setError("Could not open the camera. Allow camera access, or type the number below.");
    }
  };

  const handleManual = (e) => {
    e.preventDefault();
    if (code.trim()) findParcel(code);
  };

  const handleStatus = async (status) => {
    let note = "";
    if (status === "failed") {
      note = window.prompt("Why did the delivery fail? e.g. No one home");
      if (!note) return;
    }

    setBusy(true);
    setError("");
    try {
      const res = await api.patch(`/driver/parcels/${parcel._id}/status`, { status, note });
      setParcel(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update parcel");
    } finally {
      setBusy(false);
    }
  };

  const finished = parcel && ["delivered", "returned"].includes(parcel.status);

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <Link to="/driver" className="text-indigo-600 text-sm">← Back to my route</Link>
      <h1 className="text-2xl font-bold mt-2 mb-4">Scan parcel</h1>

      {/* camera appears here */}
      <div id="reader" className="w-full rounded-lg overflow-hidden bg-black" />

      {!scanning ? (
        <button
          onClick={startScanner}
          className="w-full bg-indigo-600 text-white py-3 rounded-lg font-medium mt-3"
        >
          📷 {parcel ? "Scan next" : "Start camera"}
        </button>
      ) : (
        <button
          onClick={stopScanner}
          className="w-full bg-gray-600 text-white py-3 rounded-lg font-medium mt-3"
        >
          Stop camera
        </button>
      )}

      {/* type it instead */}
      <form onSubmit={handleManual} className="flex gap-2 mt-3">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Or type tracking number"
          className="flex-1 border rounded px-3 py-2 uppercase bg-white"
        />
        <button className="bg-gray-800 text-white px-4 rounded font-medium">Find</button>
      </form>

      {error && <p className="bg-red-100 text-red-700 p-2 rounded mt-4 text-sm">{error}</p>}

      {/* scanned parcel */}
      {parcel && (
        <div className="bg-white rounded-lg shadow p-4 mt-4">
          <div className="flex justify-between items-start gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold">
                {parcel.stopNumber}
              </div>
              <div>
                <p className="font-semibold">{parcel.recipient.name}</p>
                <p className="text-xs text-gray-400 font-mono">{parcel.trackingNumber}</p>
              </div>
            </div>
            <StatusBadge status={parcel.status} />
          </div>

          <p className="text-sm text-gray-600 mt-3">{parcel.recipient.address}</p>
          <p className="text-sm text-gray-600">
            {parcel.recipient.city} · <span className="font-bold">{parcel.recipient.postcode}</span>
          </p>

          {parcel.preference?.option && parcel.preference.option !== "none" && (
            <p className="mt-3 bg-yellow-50 border border-yellow-300 text-yellow-800 text-sm rounded p-2">
              📌 {parcel.preference.option === "safe_place" ? "Safe place" : "Neighbour"}: {parcel.preference.note}
            </p>
          )}

          {finished ? (
            <p className="mt-3 text-green-700 font-medium">This parcel is finished ✅</p>
          ) : (
            <div className="flex flex-wrap gap-2 mt-3">
              {parcel.status === "out_for_delivery" && (
                <button
                  disabled
                  className="flex-1 bg-green-600 text-white rounded py-2 text-sm font-medium opacity-50"
                >
                  📷 Deliver (Step 15)
                </button>
              )}
              {(ACTIONS[parcel.status] || []).map((a) => (
                <button
                  key={a.status}
                  onClick={() => handleStatus(a.status)}
                  disabled={busy}
                  className={`flex-1 ${a.style} text-white rounded py-2 text-sm font-medium disabled:opacity-50`}
                >
                  {busy ? "..." : a.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ScanParcel;