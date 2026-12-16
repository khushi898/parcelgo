import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Parcel from "../models/Parcel.js";

const setupSocket = (io) => {
  // drivers and admins send their token; customers on the tracking page don't need one
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.data.user = await User.findById(decoded.id).select("name role isActive");
      } catch {
        // bad or expired token → treat as a guest
      }
    }
    next();
  });

  io.on("connection", (socket) => {
    const user = socket.data.user;

    // admins all join one room so they see every driver
    if (user?.role === "admin") socket.join("admins");

    // 1. driver sends their GPS position
    socket.on("driver:location", async ({ lat, lng } = {}) => {
      if (user?.role !== "driver" || !user.isActive) return;
      if (typeof lat !== "number" || typeof lng !== "number") return;

      const location = { lat, lng, at: new Date() };
      await User.findByIdAndUpdate(user._id, { lastLocation: location });

      console.log(`📍 ${user.name}: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);

      // customers waiting for this driver
      io.to(`driver:${user._id}`).emit("driver:location", location);
      // admins
      io.to("admins").emit("drivers:location", { driverId: user._id, name: user.name, ...location });
    });

    // 2. customer opens a tracking page
    socket.on("track:join", async (trackingNumber) => {
      const parcel = await Parcel.findOne({ trackingNumber: String(trackingNumber).toUpperCase() });
      if (!parcel) return;

      socket.join(`parcel:${parcel.trackingNumber}`);

      // leave any old driver room first
      for (const room of socket.rooms) {
        if (room.startsWith("driver:")) socket.leave(room);
      }

      // privacy: only see the driver while YOUR parcel is out for delivery
      if (parcel.status === "out_for_delivery" && parcel.driver) {
        socket.join(`driver:${parcel.driver}`);

        const driver = await User.findById(parcel.driver).select("lastLocation");
        if (driver?.lastLocation?.lat) {
          socket.emit("driver:location", driver.lastLocation);
        }
      }
    });
  });
};

export default setupSocket;