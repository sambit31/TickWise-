import { inngest } from "../client.js"; 
import User from "../../models/user.js";
import { NonRetriableError } from "inngest";
import { sendMail } from "../../utils/mailer.js";

export const onUserSignup = inngest.createFunction(
    { id: "on-user-signup", retries: 2 },
    { event: "user/signup" },
    async ({ event, step }) => {
        try {
            const {email} = event.data
            const user = await step.run("get-user-email", async()=>{
                const userObject = await User.findOne({email})
                if(!userObject){
                    throw new NonRetriableError("user no longer exists in our database")
                }
                return userObject;
            });


            await step.run("send-welcome-email", async () => {
                const subject = `welcome to the app`
                const message = `HI \n\n Thanks for signing`
                await sendMail(user.email, subject, message)
            })
            return{success:true}
            } catch (error) {
            console.error("Error in onUserSignup", error);
            throw new NonRetriableError("Failed to process user signup event");
            }
        }
    );