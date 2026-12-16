import express from "express";
import { trackParcel } from "../controllers/trackController.js";

const router=express.Router();

router.get("/:trackingNumber",trackParcel);
export default router;