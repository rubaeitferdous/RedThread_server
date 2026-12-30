import { Router } from "express";
import { getAllUsers, getOwnProfile, getOwnRole, registerUser, searchDonors, setUserRole, setUserStatus, updateProfile } from "./user.controller.js";
import { verifyJWT } from "../../middleware/verifyJWT.js";
import { verifyRole } from "../../middleware/verifyRole.js";
import { verifyActive } from "../../middleware/verifyActive.js";

const router = Router();
router.post("/", verifyJWT, verifyActive, registerUser);
router.get("/role/:email", verifyJWT, getOwnRole);
router.get("/donors/search", searchDonors);
router.get("/", verifyJWT, verifyRole("admin"), getAllUsers);
router.patch("/:id/status", verifyJWT, verifyActive, verifyRole("admin"), setUserStatus);
router.patch("/:id/role", verifyJWT, verifyActive, verifyRole("admin"), setUserRole);
router.get("/:email", verifyJWT, getOwnProfile);
router.patch("/:email", verifyJWT, verifyActive, updateProfile);

export default router;
