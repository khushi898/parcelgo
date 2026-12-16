import { useEffect, useRef, useState } from "react";
import { createSocket } from "../socket";

const LocationSharer = () => {
  const [sharing, setSharing] = useState(false);
  const [status, setStatus] = useState("");
  const socketRef = useRef(null);
  const watchRef = useRef(null);

  const stop = () => {
    if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null;
    socketRef.current?.disconnect();
    socketRef.current = null;
    setSharing(false);
  };

  const start = () => {
    if (!navigator.geolocation) {
      setStatus("This device can't share location");
      return;
    }

    const socket = createSocket();
    socketRef.current = socket;

    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        socket.emit("driver:location", { lat: latitude, lng: longitude });
        setStatus(`Last sent at ${new Date().toLocaleTimeString("en-GB")}`);
      },
      (err) => {
        setStatus(`Location error: ${err.message}`);
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );

    setSharing(true);
    setStatus("Finding your location...");
  };

  // stop sharing when the driver leaves the page
  useEffect(() => {
    return () => stop();
  }, []);

  return (
    <div className="bg-white rounded-lg shadow p-4 mb-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-medium">
            {sharing ? "🟢 Sharing live location" : "⚪ Location off"}
          </p>
          {status && <p className="text-xs text-gray-500">{status}</p>}
        </div>
        <button
          onClick={sharing ? stop : start}
          className={`px-4 py-2 rounded font-medium text-white text-sm ${
            sharing ? "bg-red-600" : "bg-green-600"
          }`}
        >
          {sharing ? "Stop" : "📡 Start"}
        </button>
      </div>
      {!sharing && (
        <p className="text-xs text-gray-400 mt-2">
          Customers can see you on a map while their parcel is out for delivery.
        </p>
      )}
    </div>
  );
};

export default LocationSharer;