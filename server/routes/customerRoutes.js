import express from "express";
import { getMyParcels,setPreference } from "../controllers/customerController.js";
import { protect,allowRoles } from "../middleware/authMiddleware.js";

const router=express.Router();

router.use(protect,allowRoles("customer"));
router.get("/parcels",getMyParcels);
router.patch("/parcels/:id/preference",setPreference);

export default router;