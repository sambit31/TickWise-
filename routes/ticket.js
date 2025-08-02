import express from 'express';
import { authenticate } from '../middlewares/auth.js';
import { getTickets, createTicket, oneTicket } from '../controllers/ticket.js';

const router = express.Router();

router.get("/",authenticate, getTickets);
router.post("/", authenticate, createTicket);
router.get("/:id", authenticate, oneTicket);

export default router;