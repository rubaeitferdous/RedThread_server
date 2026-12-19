import { Router } from "express";
import { getAllUsers, getOwnProfile, getOwnRole, registerUser, searchDonors, setUserRole, setUserStatus, updateProfile } from "./user.controller.js";
import { verifyJWT } from "../../middleware/verifyJWT.js";
import { verifyRole } from "../../middleware/verifyRole.js";

const router = Router();
router.post("/", verifyJWT, registerUser);
router.get("/role/:email", verifyJWT, getOwnRole);
router.get("/donors/search", searchDonors);
router.get("/", verifyJWT, verifyRole("admin"), getAllUsers);
router.patch("/:id/status", verifyJWT, verifyRole("admin"), setUserStatus);
router.patch("/:id/role", verifyJWT, verifyRole("admin"), setUserRole);
router.get("/:email", verifyJWT, getOwnProfile);
router.patch("/:email", verifyJWT, updateProfile);

export default router;
