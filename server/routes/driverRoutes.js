import express from "express";
import { getMyParcels,scanParcel,updateStatus } from "../controllers/driverController.js";
import { protect,allowRoles } from "../middleware/authMiddleware.js";

const router=express.Router();

router.use(protect,allowRoles("driver"));

router.get("/parcels",getMyParcels);
router.get("/parcels/scan/:trackingNumber",scanParcel);
router.patch("/parcels/:id/status",updateStatus);

export default router;