import express from "express";
import {createParcel,getParcels,getParcelById,assignDriver,deleteParcel} from "../controllers/parcelController.js";
import {protect,allowRoles} from "../middleware/authMiddleware.js";

const router=express.Router();

router.use(protect,allowRoles("admin"));

router.post("/",createParcel);
router.get("/",getParcels);
router.get("/:id",getParcelById);
router.patch("/:id/assign",assignDriver);
router.delete("/:id",deleteParcel);

export default router;