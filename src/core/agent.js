const Contact = require("../config/db/models/contacts.model")
const Message = require("../config/db/models/messages.model")
/**
 * 
 * @param {import("../db/types.d.ts").BotCommandContext} context 
 */
async function handleChatbotResponse(context) {
    const { text, chatId, sendText, m, settings, sender, simulatePresence, reply } = context;
    try {
        const clientExist = await Contact.findOne({ contact: sender.split("@")[0] })
        if (!clientExist) {
            await Contact.create({ contact: sender.split("@")[0], name: m.pushName || "Unknown" })
        }
        await Message.create({
            senderName: m.pushName || "Unknown",
            chatId,
            text:m.body || text,
            sender: m.fromMe ? "admin" : "prospect"
        });
        await simulatePresence("composing", 5000);
        return reply("Hello, je vais te repondre ici !")
    } catch (e) {
        console.log("Error in handleChatbotResponse:", e);
    }
}

module.exports = { handleChatbotResponse }