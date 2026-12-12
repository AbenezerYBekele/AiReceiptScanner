import express from "express";
import { scanReceipt } from "../controllers/receiptsController.js";

const router = express.Router();

router.post("/scan", scanReceipt);

export default router;
