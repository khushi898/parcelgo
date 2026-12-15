import bcrypt from "bcryptjs";
import User from "../models/User.js";

// POST /api/users/drivers  (admin)
export const createDriver = async (req, res) => {
  try {
    const { name, email, password, phone, vehicleReg } = req.body;

    if (!name || !email || !password || !phone || !vehicleReg) {
      return res.status(400).json({
        message: "Name, email, password, phone and vehicle reg are required",
      });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const driver = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      vehicleReg: vehicleReg.toUpperCase(),
      role: "driver",
    });

    res.status(201).json({
      id: driver._id,
      name: driver.name,
      email: driver.email,
      phone: driver.phone,
      vehicleReg: driver.vehicleReg,
      role: driver.role,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/users/drivers  (admin)
export const getDrivers = async (req, res) => {
  try {
    const drivers = await User.find({ role: "driver" }).sort({ name: 1 });
    res.json(drivers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/users/:id/toggle  (admin) — turn a driver on/off
export const toggleUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.role === "admin") {
      return res.status(400).json({ message: "Cannot disable an admin" });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({ message: `${user.name} is now ${user.isActive ? "active" : "disabled"}` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};