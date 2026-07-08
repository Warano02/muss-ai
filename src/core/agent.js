const Contact = require("../config/db/models/contacts.model")
/**
 * 
 * @param {import("../db/types.d.ts").BotCommandContext} context 
 */
async function handleChatbotResponse(context) {
    const { sendText, m, settings, sender } = context;
    try {

        // save contact to the db if not exist 
        await Contact.findOneAndUpdate(
            { contact: sender },
            { name: m.pushName || "Unknown", contact: sender },
            { upsert: true, new: true }
        );
        console.log(`Contact saved/updated: ${sender.split("@")[0]}`);

    } catch (e) {
        console.log("Error in handleChatbotResponse:", e);
    }
}

module.exports = { handleChatbotResponse }