import express from "express";
import {createParcel,getParcels} from "../controllers/parcelController.js";
import {protect,allowRoles} from "../middleware/authMiddleware.js";

const router=express.Router();

router.use(protect,allowRoles("admin"));

router.post("/",createParcel);
router.get("/",getParcels);

export default router;