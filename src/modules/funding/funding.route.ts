import { Router } from "express";
import { createCheckout, getFunds, recordCheckout } from "./funding.controller.js";
import { verifyJWT } from "../../middleware/verifyJWT.js";
import { verifyActive } from "../../middleware/verifyActive.js";

const router = Router();
router.get("/", verifyJWT, verifyActive, getFunds);
router.post("/create-checkout-session", verifyJWT, verifyActive, createCheckout);
router.post("/record", verifyJWT, verifyActive, recordCheckout);

export default router;
