import express from "express";
import { getMyParcels,scanParcel,updateStatus,markDelivered } from "../controllers/driverController.js";
import { protect,allowRoles } from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";

const router=express.Router();

router.use(protect,allowRoles("driver"));

router.get("/parcels",getMyParcels);
router.get("/parcels/scan/:trackingNumber",scanParcel);
router.patch("/parcels/:id/status",updateStatus);
router.patch("/parcels/:id/deliver",upload.single("photo"),markDelivered);

export default router;