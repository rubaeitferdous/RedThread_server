import { Router } from "express";
import { getOwnRole, registerUser, userModuleNotReady } from "./user.controller.js";
import { verifyJWT } from "../../middleware/verifyJWT.js";

const router = Router();
router.post("/", verifyJWT, registerUser);
router.get("/role/:email", verifyJWT, getOwnRole);
router.use(userModuleNotReady);

export default router;
