import { Router } from "express";
import {
  getIntegrationsStatus,
  postLinkedInController,
} from "../controllers/post.controller.js";
import { imageUpload } from "../middleware/upload.js";

const router: Router = Router();

router.get("/integrations/status", getIntegrationsStatus);

router.post(
  "/post/linkedin",
  imageUpload.array("images"),
  postLinkedInController,
);

export default router;
