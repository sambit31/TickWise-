import { inngest } from "../client.js"; // Your Inngest client
import User from "../../models/user.js";
import Ticket from "../../models/ticket.js";
import analyzeTicket from "../../utils/ai.js";
import { NonRetriableError } from "inngest";
import { sendMail } from "../../utils/mailer.js"; // Must be a valid function

export const onTicketCreate = inngest.createFunction(
  { id: "on-ticket-created", retries: 2 },
  { event: "ticket/created" },
  async ({ event, step }) => {
    try {
      const { ticketId } = event.data;

      // Step 1: Fetch the ticket from DB
      const ticket = await step.run("fetch-ticket", async () => {
        const ticketObject = await Ticket.findById(ticketId);
        if (!ticketObject) {
          throw new NonRetriableError("Ticket not found");
        }
        return ticketObject;
      });

      // Step 2: Set status to TODO
      await step.run("update-ticket-status", async () => {
        await Ticket.findByIdAndUpdate(ticket._id, {
          status: "TODO",
        });
      });

      // Step 3: Analyze ticket with AI
      const aiResponse = await analyzeTicket(ticket);

      // Step 4: Save AI analysis into ticket
      const relatedSkills = await step.run("ai-processing", async () => {
        let skills = [];
        if (aiResponse) {
          const { priority, helpfulNotes, relatedSkills } = aiResponse;

          await Ticket.findByIdAndUpdate(ticket._id, {
            priority: !["low", "medium", "high"].includes(priority) ? "medium" : priority,
            helpfulNotes,
            relatedSkills,
            status: "IN_PROGRESS",
          });

          skills = relatedSkills;
        }
        return skills;
      });

      // Step 5: Assign to moderator/admin based on skill match
      const moderatorUser = await step.run("assign-moderator", async () => {
        let mod = await User.findOne({
          role: "moderator",
          skills: { $elemMatch: { $regex: relatedSkills.join("|"), $options: "i" } },
        });

        if (!mod) {
          mod = await User.findOne({ role: "admin" });
        }

        await Ticket.findByIdAndUpdate(ticket._id, {
          assignedTo: mod?._id || null,
        });

        return mod;
      });

      // Step 6: Send email to assigned moderator
      await step.run("send-email-notification", async () => {
        if (moderatorUser) {
          const finalTicket = await Ticket.findById(ticket._id);
          await sendMail(
            moderatorUser.email,
            "New Ticket Assigned",
            `You have been assigned a new ticket: ${finalTicket.title}. Check your dashboard for details.`
          );
        }
      });

      return { success: true };

    } catch (error) {
      console.error("Error in onTicketCreate:", error);
      throw error;
    }
  }
);
