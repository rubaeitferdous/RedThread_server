import { Router } from "express";
import { userModuleNotReady } from "./user.controller.js";

const router = Router();
router.use(userModuleNotReady);

export default router;
