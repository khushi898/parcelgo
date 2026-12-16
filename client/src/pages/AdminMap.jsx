import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import api from "../api/axios";
import { createSocket } from "../socket";
import StatusBadge from "../components/StatusBadge";

// stops names with < > from breaking the map label
const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// 🚚 with the driver's name underneath
const vanIcon = (name, live) =>
  L.divIcon({
    html: `<div style="display:flex;flex-direction:column;align-items:center">
      <div style="font-size:28px;line-height:28px;${live ? "" : "opacity:0.4"}">🚚</div>
      <div style="background:${live ? "#4f46e5" : "#9ca3af"};color:white;font-size:11px;padding:1px 6px;border-radius:9999px;white-space:nowrap">
        ${escapeHtml(name)}
      </div>
    </div>`,
    className: "",
    iconSize: [70, 48],
    iconAnchor: [35, 24],
  });

const parcelIcon = L.divIcon({
  html: `<div style="font-size:22px;line-height:22px">📦</div>`,
  className: "",
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const isToday = (date) => date && new Date(date).toDateString() === new Date().toDateString();

// live = sent a location in the last 2 minutes
const isLive = (van) => van && Date.now() - new Date(van.at).getTime() < 2 * 60 * 1000;

// zoom to fit everything, but only the first time (so the map doesn't jump around)
const FitOnce = ({ points }) => {
  const map = useMap();
  const done = useRef(false);

  useEffect(() => {
    if (done.current || points.length === 0) return;
    map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
    done.current = true;
  }, [points, map]);

  return null;
};

const AdminMap = () => {
  const [drivers, setDrivers] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [vans, setVans] = useState({}); // { driverId: { name, lat, lng, at } }
  const [loaded, setLoaded] = useState(false);
  const [, setTick] = useState(0); // re-check "live" every 30s

  const loadParcels = () =>
    api
      .get("/parcels")
      .then((res) => setParcels(res.data))
      .catch(() => {});

  useEffect(() => {
    // load drivers AND parcels first, then zoom to fit everything
    Promise.all([api.get("/users/drivers"), api.get("/parcels")])
      .then(([driversRes, parcelsRes]) => {
        setDrivers(driversRes.data);
        setParcels(parcelsRes.data);
        const start = {};
        driversRes.data.forEach((d) => {
          if (d.lastLocation?.lat) start[d._id] = { name: d.name, ...d.lastLocation };
        });
        setVans(start);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));

    // live updates
    const socket = createSocket();
    socket.on("drivers:location", (van) => {
      console.log("van update:", van);
      setVans((prev) => ({ ...prev, [van.driverId]: van }));
    });
    socket.on("parcels:updated", loadParcels);

    const timer = setInterval(() => setTick((t) => t + 1), 30000);

    return () => {
      socket.disconnect();
      clearInterval(timer);
    };
  }, []);

  const todays = parcels.filter((p) => isToday(p.deliveryDate));
  const outNow = todays.filter((p) => p.status === "out_for_delivery" && p.location?.lat);

  const points = [
    ...Object.values(vans).map((v) => [v.lat, v.lng]),
    ...outNow.map((p) => [p.location.lat, p.location.lng]),
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-1">Live map</h1>
      <p className="text-gray-500 text-sm mb-4">
        🚚 drivers · 📦 parcels out for delivery today · updates live
      </p>

      <div className="grid md:grid-cols-3 gap-4">
        {/* map */}
        <div className="md:col-span-2 bg-white rounded-lg shadow p-2">
          <MapContainer
            center={[53.48, -2.24]}
            zoom={12}
            scrollWheelZoom={true}
            className="h-[28rem] w-full rounded z-0"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {outNow.map((p) => (
              <Marker key={p._id} position={[p.location.lat, p.location.lng]} icon={parcelIcon}>
                <Popup>
                  <b>{p.trackingNumber}</b>
                  <br />
                  {p.recipient.name}, {p.recipient.postcode}
                  <br />
                  Driver: {p.driver?.name}
                </Popup>
              </Marker>
            ))}

            {Object.entries(vans).map(([id, v]) => (
              <Marker key={id} position={[v.lat, v.lng]} icon={vanIcon(v.name, isLive(v))}>
                <Popup>
                  <b>{v.name}</b>
                  <br />
                  Updated {new Date(v.at).toLocaleTimeString("en-GB")}
                </Popup>
              </Marker>
            ))}

            {loaded && <FitOnce points={points} />}
          </MapContainer>
        </div>

        {/* drivers list */}
        <div className="space-y-3">
          <h2 className="font-semibold">Drivers today</h2>

          {drivers.length === 0 && <p className="text-gray-500 text-sm">No drivers yet</p>}

          {drivers.map((d) => {
            const van = vans[d._id];
            const live = isLive(van);
            const mine = todays.filter((p) => p.driver?._id === d._id);
            const delivered = mine.filter((p) => p.status === "delivered").length;
            const current = mine.find((p) => p.status === "out_for_delivery");

            return (
              <div key={d._id} className="bg-white rounded-lg shadow p-3 text-sm">
                <div className="flex justify-between items-center">
                  <p className="font-medium">{d.name}</p>
                  <span className={`text-xs ${live ? "text-green-700" : "text-gray-400"}`}>
                    {live
                      ? "🟢 Live"
                      : van
                      ? `⚪ Last seen ${new Date(van.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
                      : "⚪ Offline"}
                  </span>
                </div>
                <p className="text-gray-500 text-xs font-mono">{d.vehicleReg}</p>

                <p className="mt-2">
                  {mine.length === 0 ? (
                    <span className="text-gray-400">No parcels today</span>
                  ) : (
                    <>
                      <b>{delivered}</b> of {mine.length} delivered
                    </>
                  )}
                </p>

                {mine.length > 0 && (
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                    <div
                      className="bg-green-500 h-2 rounded-full transition-all"
                      style={{ width: `${Math.round((delivered / mine.length) * 100)}%` }}
                    />
                  </div>
                )}

                {current && (
                  <p className="mt-2 text-xs flex items-center gap-2">
                    Now: <span className="font-mono">{current.trackingNumber}</span>
                    <StatusBadge status={current.status} />
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AdminMap;