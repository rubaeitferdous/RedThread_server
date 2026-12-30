import { Router } from "express";
import {
  changeRequestStatus,
  createRequest,
  deleteRequest,
  donateRequest,
  getAllRequests,
  getMyRequests,
  getPublicRequests,
  getRecentRequests,
  getRequest,
  updateRequest,
} from "./donationRequest.controller.js";
import { verifyActive } from "../../middleware/verifyActive.js";
import { verifyJWT } from "../../middleware/verifyJWT.js";
import { verifyRole } from "../../middleware/verifyRole.js";

const router = Router();
router.get("/public", getPublicRequests);
router.get("/all", verifyJWT, verifyRole("admin", "volunteer"), getAllRequests);
router.post("/", verifyJWT, verifyActive, verifyRole("donor", "admin"), createRequest);
router.get("/recent", verifyJWT, verifyRole("donor", "admin"), getRecentRequests);
router.get("/my", verifyJWT, verifyRole("donor", "admin"), getMyRequests);
router.get("/:id", verifyJWT, getRequest);
router.patch("/:id/status", verifyJWT, verifyActive, verifyRole("donor", "volunteer", "admin"), changeRequestStatus);
router.patch("/:id/donate", verifyJWT, verifyActive, donateRequest);
router.patch("/:id", verifyJWT, verifyActive, verifyRole("donor", "admin"), updateRequest);
router.delete("/:id", verifyJWT, verifyActive, verifyRole("donor", "admin"), deleteRequest);

export default router;
