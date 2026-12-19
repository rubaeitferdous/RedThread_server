import { Router } from "express";
import { fundingModuleNotReady } from "./funding.controller.js";

const router = Router();
router.use(fundingModuleNotReady);

export default router;
