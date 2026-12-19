import { Router } from "express";
import { createCheckout, getFunds, recordCheckout } from "./funding.controller.js";
import { verifyJWT } from "../../middleware/verifyJWT.js";

const router = Router();
router.get("/", verifyJWT, getFunds);
router.post("/create-checkout-session", verifyJWT, createCheckout);
router.post("/record", verifyJWT, recordCheckout);

export default router;
