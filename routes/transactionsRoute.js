import express from "express";
import {
    createTransaction,
    deleteTransaction,
    getSummary,
    getTransactions,
    searchTransactions,
} from "../controllers/transactionsController.js";
import { requireSameUser } from "../middleware/auth.js";

const router = express.Router();

router.get("/", searchTransactions);
router.post("/", createTransaction);
router.get("/summary/:userId", requireSameUser, getSummary);
router.get("/:userId", requireSameUser, getTransactions);
router.delete("/:id", deleteTransaction);

export default router;
