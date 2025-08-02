import express from "express";
import { signup, login, logout, updateUser, getUser } from "../controllers/User.js";
import { authenticate } from "../middlewares/auth.js";


const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.put("/update",authenticate, updateUser);
router.get("/users",authenticate, getUser);

export default router;