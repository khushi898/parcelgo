import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import api from "../api/axios";

const MODES = {
  load: { title: "📦 Load van", hint: "Scan each parcel as it goes into the van", action: "load", done: "Loaded" },
  collect: { title: "📥 Collect parcel", hint: "Check the parcel, then scan it before it goes in the van", action: "collect", done: "Collected" },
  unload: { title: "🏁 Unload at depot", hint: "Scan collections and failed parcels as you take them off", action: "unload", done: "Back at depot" },
  handover: { title: "🤝 Handover scan", hint: "Scan the parcel in front of the customer" },
};

// only one camera at a time: a new start waits for the last stop
let cameraStopped = Promise.resolve();

// works if the QR holds just "PG12345678" or a full tracking link
const cleanCode = (text) => {
  const up = String(text).toUpperCase();
  const match = up.match(/PG\d{8}/);
  return match ? match[0] : up.trim();
};

const ScanParcel = () => {
  const [params] = useSearchParams();
  const mode = params.get("mode");
  const expect = params.get("expect"); // the parcel we are looking for (optional)
  const config = MODES[mode];
  const navigate = useNavigate();

  const [results, setResults] = useState([]);
  const [typed, setTyped] = useState("");
  const [cameraError, setCameraError] = useState("");
  const lastScan = useRef({ code: "", time: 0 });
  const handleRef = useRef(null);

  const addResult = (ok, text) => {
    setResults((prev) => [{ ok, text, id: Date.now() }, ...prev].slice(0, 8));
    navigator.vibrate?.(ok ? 100 : [100, 80, 100]);
  };

  const handleCode = async (raw) => {
    const code = cleanCode(raw);
    if (!code) return;

    // camera sees the same QR many times a second, so ignore repeats for 3s
    const now = Date.now();
    if (code === lastScan.current.code && now - lastScan.current.time < 3000) return;
    lastScan.current = { code, time: now };

    if (expect && code !== expect.toUpperCase()) {
      addResult(false, `❌ ${code} is the wrong parcel — looking for ${expect}`);
      return;
    }

    if (mode === "handover") {
      navigate(`/driver/deliver/${code}?scanned=${code}`);
      return;
    }

    try {
      const res = await api.post("/driver/scan", { trackingNumber: code, action: config.action });
      addResult(true, `✅ ${code} — ${res.data.message || config.done}`);
      if (mode === "collect" && expect) setTimeout(() => navigate("/driver"), 1200);
    } catch (err) {
      const msg = err.response?.data?.message || "Could not scan";
      addResult(false, msg.startsWith("❌") ? msg : `❌ ${code} — ${msg}`);
    }
  };
  handleRef.current = handleCode;

  useEffect(() => {
    if (!config) return;
    setCameraError("");

    let cancelled = false;
    let scanner = null;

    const started = cameraStopped.then(() => {
      if (cancelled) return; // StrictMode's first run gets cancelled here
      scanner = new Html5Qrcode("reader");
      return scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 230 },
        (text) => handleRef.current(text),
        () => {}
      );
    }).catch(() => setCameraError("Camera not available — type the tracking number below"));

    return () => {
      cancelled = true;
      cameraStopped = started
        .then(() => scanner?.isScanning && scanner.stop())
        .then(() => scanner?.clear())
        .catch(() => {});
    };
  }, [mode]);

  const submitTyped = (e) => {
    e.preventDefault();
    lastScan.current = { code: "", time: 0 };
    handleCode(typed);
    setTyped("");
  };

  // no mode → let the driver pick
  if (!config) {
    return (
      <div className="max-w-md mx-auto p-4 space-y-3">
        <h1 className="text-xl font-bold">What are you scanning?</h1>
        {Object.entries(MODES).map(([key, m]) => (
          <Link key={key} to={`/driver/scan?mode=${key}`} className="block bg-white rounded-xl shadow p-4">
            <p className="font-semibold">{m.title}</p>
            <p className="text-sm text-gray-500">{m.hint}</p>
          </Link>
        ))}
        <Link to="/driver" className="block text-center text-blue-600 pt-2">← Back to route</Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{config.title}</h1>
        <Link to="/driver" className="text-blue-600 text-sm">← Route</Link>
      </div>
      <p className="text-sm text-gray-600">{config.hint}</p>
      {expect && (
        <p className="bg-blue-50 text-blue-800 rounded-lg px-3 py-2 text-sm">
          Looking for <span className="font-mono font-semibold">{expect}</span>
        </p>
      )}

      <div id="reader" className="w-full rounded-xl overflow-hidden bg-black min-h-60" />
      {cameraError && <p className="text-amber-700 text-sm">{cameraError}</p>}

      <form onSubmit={submitTyped} className="flex gap-2">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Or type PG12345678"
          className="flex-1 border rounded-lg px-3 py-2 uppercase"
        />
        <button className="bg-blue-600 text-white px-4 rounded-lg">Go</button>
      </form>

      <div className="space-y-2">
        {results.map((r) => (
          <p key={r.id} className={`rounded-lg px-3 py-2 text-sm ${r.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
            {r.text}
          </p>
        ))}
      </div>
    </div>
  );
};

export default ScanParcel;