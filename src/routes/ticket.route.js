import express from "express";
import {
  getAllTickets,
  getTicketById,
  createTicket,
  patchTicket,
  approveTicket,
  disapproveTicket,
  checkLowStock,
} from "../controllers/ticket.controller.js";
import authorize from '../middlewares/authorization.middleware.js';
const router = express.Router();

router.get("/",authorize("admin"), getAllTickets);

router.post("/check-stock", authorize("admin"), checkLowStock); 
router.post("/:id/approve", authorize("admin"), approveTicket);
router.get("/:id",  authorize("admin"), getTicketById);
router.post("/", authorize("admin" , "staff"), createTicket);
router.patch("/:id", authorize("admin"), patchTicket);

router.post("/:id/disapprove", authorize("admin"), disapproveTicket);

export default router;
