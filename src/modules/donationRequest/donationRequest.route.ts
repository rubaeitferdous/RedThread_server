import { Router } from "express";
import { donationRequestModuleNotReady } from "./donationRequest.controller.js";

const router = Router();
router.use(donationRequestModuleNotReady);

export default router;
