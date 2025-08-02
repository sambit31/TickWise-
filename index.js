import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import {serve} from "inngest/express";

import userRoutes from "./routes/user.js";  
import ticketRoutes from "./routes/ticket.js";
import { inngest } from "./inngest/client.js"; // Ensure this path is correct
import { onUserSignup } from "./inngest/functions/on-signup.js"; // Ensure this path is correct
import { onTicketCreate } from "./inngest/functions/on-ticket-create.js"; // Ensure this path is correct

const app = express();
dotenv.config();
const PORT = process.env.PORT || 3000;


app.use(cors());
app.use(express.json());

app.use("/api/auth", userRoutes);
app.use("/api/tickets", ticketRoutes);

app.use("/api/inngest",serve({
    client: inngest,
    functions: [onUserSignup, onTicketCreate]
}));

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB connected..."))
    .catch((err) => console.error("MongoDB connection error:", err));

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
app.get("/", (req, res) => {
    res.send("Welcome to the AI Ticket Assistant!");
});