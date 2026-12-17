import Parcel from "../models/Parcel.js";
import User from "../models/User.js";
import getLocation from "../utils/getLocation.js";
import dayRange from "../utils/dayRange.js";
import getStopNumber from "../utils/stopNumber.js";
import notifyParcelChange from "../utils/notify.js";

// which parcels can be put on a route
const canAssign = (p) =>
  p.type === "collection" ? p.status === "created" : ["created", "at_depot"].includes(p.status);

// put ONE parcel on a driver's route for a day
const assignOne = async (parcel, driver, deliveryDate, adminId) => {
  const { start, end } = dayRange(new Date(deliveryDate));
  parcel.driver = driver._id;
  parcel.deliveryDate = start;
  parcel.loadedAt = null; // must be scanned onto the van again
  parcel.stopNumber = await getStopNumber(parcel, driver._id, start, end);
  parcel.statusHistory.push({
    status: parcel.status,
    note: `Assigned to driver ${driver.name}`,
    by: adminId,
  });
  await parcel.save();
};

// POST /api/parcels  (admin)
export const createParcel = async (req, res) => {
  try {
    const { type = "delivery", sender, recipient, weightKg, size, deliveryDate } = req.body || {};

    if (!["delivery", "collection"].includes(type)) {
      return res.status(400).json({ message: "Type must be delivery or collection" });
    }
    if (!sender?.name || !recipient?.name || !recipient?.address || !recipient?.city || !recipient?.postcode) {
      return res.status(400).json({
        message: "Sender name and recipient name, address, city and postcode are required",
      });
    }

    const location = await getLocation(recipient.postcode);
    if (!location) {
      return res.status(400).json({ message: "Invalid UK postcode" });
    }

    // link to a customer account with the same email
    let customer = null;
    if (recipient.email) {
      const user = await User.findOne({ email: recipient.email.toLowerCase(), role: "customer" });
      if (user) customer = user._id;
    }

    const parcel = await Parcel.create({
      type,
      sender,
      recipient,
      location,
      customer,
      weightKg,
      size,
      deliveryDate,
      statusHistory: [
        {
          status: "created",
          note: type === "collection" ? "Collection booked" : "Parcel created",
          by: req.user._id,
        },
      ],
    });

    res.status(201).json(parcel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/parcels  (admin)  ?status=created  ?search=PG12345678
export const getParcels = async (req, res) => {
  try {
    const { status, search } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (search) filter.trackingNumber = search.toUpperCase();

    const parcels = await Parcel.find(filter)
      .populate("driver", "name phone")
      .sort({ createdAt: -1 });

    res.json(parcels);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/parcels/routes?date=2026-12-17  (admin) — every driver's route for a day
export const getRoutes = async (req, res) => {
  try {
    const { start, end } = dayRange(req.query.date ? new Date(req.query.date) : new Date());

    const drivers = await User.find({ role: "driver" }).select("name vehicleReg isActive").sort({ name: 1 });

    const parcels = await Parcel.find({
      driver: { $ne: null },
      deliveryDate: { $gte: start, $lte: end },
    })
      .select("-statusHistory")
      .sort({ stopNumber: 1 });

    const routes = drivers.map((d) => {
      const mine = parcels.filter((p) => p.driver.equals(d._id));
      const deliveries = mine.filter((p) => p.type === "delivery");
      const collections = mine.filter((p) => p.type === "collection");

      return {
        driver: d,
        parcels: mine.length,
        stops: new Set(mine.map((p) => p.stopNumber)).size,
        deliveries: deliveries.length,
        collections: collections.length,
        loaded: deliveries.filter((p) => p.loadedAt).length,
        delivered: deliveries.filter((p) => p.status === "delivered").length,
        collected: collections.filter((p) => ["collected", "at_depot"].includes(p.status)).length,
        failed: mine.filter((p) => p.status === "failed").length,
        jobs: mine,
      };
    });

    // waiting for a driver: never assigned, or back at the depot from an earlier day
    const unassigned = await Parcel.find({
      $or: [
        { driver: null, status: "created" },
        { type: "delivery", status: "at_depot", deliveryDate: { $lt: start } },
      ],
    })
      .select("-statusHistory")
      .sort({ "recipient.postcode": 1 });

    res.json({ date: start, routes, unassigned });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/parcels/:id  (admin)
export const getParcelById = async (req, res) => {
  try {
    const parcel = await Parcel.findById(req.params.id)
      .populate("driver", "name phone vehicleReg")
      .populate("customer", "name email");

    if (!parcel) {
      return res.status(404).json({ message: "Parcel not found" });
    }
    res.json(parcel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/parcels/:id/assign  (admin)  body: { driverId, deliveryDate }
export const assignDriver = async (req, res) => {
  try {
    const { driverId, deliveryDate } = req.body || {};

    if (!driverId || !deliveryDate) {
      return res.status(400).json({ message: "driverId and deliveryDate are required" });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ message: "Parcel not found" });
    }
    if (!canAssign(parcel)) {
      return res.status(400).json({ message: `Can't assign a parcel that is ${parcel.status}` });
    }

    const driver = await User.findById(driverId);
    if (!driver || driver.role !== "driver" || !driver.isActive) {
      return res.status(400).json({ message: "Driver not found or not active" });
    }

    await assignOne(parcel, driver, deliveryDate, req.user._id);
    notifyParcelChange(req, parcel);
    res.json(parcel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/parcels/bulk-assign  (admin)  body: { parcelIds: [...], driverId, deliveryDate }
export const bulkAssign = async (req, res) => {
  try {
    const { parcelIds, driverId, deliveryDate } = req.body || {};

    if (!Array.isArray(parcelIds) || parcelIds.length === 0 || !driverId || !deliveryDate) {
      return res.status(400).json({ message: "parcelIds, driverId and deliveryDate are required" });
    }

    const driver = await User.findById(driverId);
    if (!driver || driver.role !== "driver" || !driver.isActive) {
      return res.status(400).json({ message: "Driver not found or not active" });
    }

    // sort by postcode so nearby addresses get stops next to each other
    const parcels = await Parcel.find({ _id: { $in: parcelIds } }).sort({
      "recipient.postcode": 1,
      "recipient.address": 1,
    });

    let assigned = 0;
    const skipped = [];

    for (const parcel of parcels) {
      if (!canAssign(parcel)) {
        skipped.push(parcel.trackingNumber);
        continue;
      }
      await assignOne(parcel, driver, deliveryDate, req.user._id);
      notifyParcelChange(req, parcel);
      assigned++;
    }

    res.json({ message: `${assigned} parcel(s) assigned to ${driver.name}`, assigned, skipped });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/parcels/:id  (admin) — only before it's on its way
export const deleteParcel = async (req, res) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ message: "Parcel not found" });
    }
    if (parcel.status !== "created") {
      return res.status(400).json({ message: "Only parcels that haven't started can be deleted" });
    }

    await parcel.deleteOne();
    res.json({ message: "Parcel deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};