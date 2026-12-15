import { Router } from "express";
import { initiateKhaltiPayment, verifyKhaltiPayment } from "../controllers/paymentController.js";
import { protect } from "../middlewares/auth.js";

const paymentRouter = Router();

paymentRouter.post("/khalti/initiate", protect, initiateKhaltiPayment);
paymentRouter.post("/khalti/verify", protect, verifyKhaltiPayment);

export default paymentRouter;
