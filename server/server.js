import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import { Server } from "socket.io";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import parcelRoutes from "./routes/parcelRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import driverRoutes from "./routes/driverRoutes.js";
import trackRoutes from "./routes/trackRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import setupSocket from "./socket/index.js";

dotenv.config();
connectDB();

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "ParcelGo API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/parcels", parcelRoutes);
app.use("/api/users", userRoutes);
app.use("/api/driver", driverRoutes);
app.use("/api/track", trackRoutes);
app.use("/api/customer", customerRoutes);

// catches errors like wrong file type or file too big
app.use((err, req, res, next) => {
  const status = err.status || (err.name === "MulterError" ? 400 : 500);
  res.status(status).json({ message: err.message });
});

const server = http.createServer(app);

// real-time connection on the same server
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL },
});
setupSocket(io);
app.set("io", io); // so controllers can send live updates

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});