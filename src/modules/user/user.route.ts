import { Router } from "express";
import { getOwnProfile, getOwnRole, registerUser, updateProfile, userModuleNotReady } from "./user.controller.js";
import { verifyJWT } from "../../middleware/verifyJWT.js";

const router = Router();
router.post("/", verifyJWT, registerUser);
router.get("/role/:email", verifyJWT, getOwnRole);
router.get("/:email", verifyJWT, getOwnProfile);
router.patch("/:email", verifyJWT, updateProfile);
router.use(userModuleNotReady);

export default router;
