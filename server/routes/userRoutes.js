import express from "express";
import { createDriver,getDrivers,toggleUser } from "../controllers/userController.js";
import { protect,allowRoles } from "../middleware/authMiddleware.js";

const router=express.Router();
router.use(protect,allowRoles("admin"));
router.post("/drivers",createDriver);
router.get("/drivers",getDrivers);
router.patch("/:id/toggle",toggleUser);

export default router;