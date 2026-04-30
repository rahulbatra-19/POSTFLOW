import { Router } from "express";
import {
  getMetadata,
  postRewrite,
} from "../controllers/rewrite.controller.js";
import { imageUpload } from "../middleware/upload.js";

const router: Router = Router();

router.get("/metadata", getMetadata);

router.post("/rewrite", imageUpload.array("images"), postRewrite);

export default router;
