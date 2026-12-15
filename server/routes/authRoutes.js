import express from "express";
import { register,login,getMe } from "../controllers/authController.js";
import {protect,allowRoles} from "../middleware/authMiddleware.js";

const router=express.Router();

router.post("/register",register);
router.post("/login",login);
router.get("/me",protect,getMe);

//test only  
router.post("/admin-check",protect,allowRoles("admin"),(req,res)=>{
    res.json({
        message:`Hello admin ${req.user.name}`
    });
});

export default router;