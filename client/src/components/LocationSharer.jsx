import { useEffect, useRef, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { createSocket } from "../socket";

// native plugin: keeps tracking with the screen off (Android app only)
const BackgroundGeolocation = registerPlugin("BackgroundGeolocation");
const isApp = Capacitor.isNativePlatform(); // true in the Android app, false on the website

const LocationSharer = () => {
  const [sharing, setSharing] = useState(false);
  const [status, setStatus] = useState("");
  const socketRef = useRef(null);
  const watchRef = useRef(null);

  const stop = () => {
    if (watchRef.current !== null) {
      if (isApp) BackgroundGeolocation.removeWatcher({ id: watchRef.current });
      else navigator.geolocation.clearWatch(watchRef.current);
    }
    watchRef.current = null;
    socketRef.current?.disconnect();
    socketRef.current = null;
    setSharing(false);
  };

  // same for app and website: send the position to the server
  const send = (lat, lng) => {
    socketRef.current?.emit("driver:location", { lat, lng });
    setStatus(`Last sent at ${new Date().toLocaleTimeString("en-GB")}`);
  };

  // Android app → background GPS with a "ParcelGo — on the road" notification
  const startApp = async () => {
    // ask for notifications first, so the "on the road" notification can show
    try {
      await LocalNotifications.requestPermissions();
    } catch {
      // if the driver says no, location sharing still works
    }

    try {
      watchRef.current = await BackgroundGeolocation.addWatcher(
        {
          backgroundTitle: "ParcelGo — on the road",
          backgroundMessage: "Sharing your location with customers",
          requestPermissions: true,
          stale: false,
          distanceFilter: 10, // only send when the van moves 10+ metres
        },
        (location, error) => {
          if (error) {
            setStatus(
              error.code === "NOT_AUTHORIZED"
                ? "Location permission is off — allow it in Settings"
                : `Location error: ${error.message}`
            );
            stop();
            return;
          }
          send(location.latitude, location.longitude);
        }
      );
    } catch (err) {
      setStatus(`Location error: ${err.message}`);
      stop();
    }
  };

  // website → normal browser location (stops when the tab is hidden)
  const startWeb = () => {
    if (!navigator.geolocation) {
      setStatus("This device can't share location");
      stop();
      return;
    }
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => send(pos.coords.latitude, pos.coords.longitude),
      (err) => {
        setStatus(`Location error: ${err.message}`);
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
  };

  const start = () => {
    socketRef.current = createSocket();
    setSharing(true);
    setStatus("Finding your location...");
    if (isApp) startApp();
    else startWeb();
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
          {isApp
            ? "Keeps sharing while your screen is off — you'll see a ParcelGo notification."
            : "Customers can see you on a map while their parcel is out for delivery."}
        </p>
      )}
    </div>
  );
};

export default LocationSharer;