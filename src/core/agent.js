const Contact = require("../config/db/models/contacts.model")
const Message = require("../config/db/models/messages.model");
const { sleep } = require("../lib/myfunc.js");
const Humanizer = require("./humaniser.js");
const Warano = require("./warano.js");
const responseType = require("./r_type").ResponseType
/**
 * 
 * @param {import("../db/types.d.ts").BotCommandContext} context 
 */
async function handleChatbotResponse(context) {
    const { text, chatId, sendText, m, settings, sender, simulatePresence, reply, Tayc } = context;
    try {
        const clientExist = await Contact.findOne({ contact: sender.split("@")[0] })
        if (!clientExist) {
            await Contact.create({ contact: sender.split("@")[0], name: m.pushName || "Unknown" })
        }

        await Message.create({
            senderName: m.pushName || "Unknown",
            chatId,
            text: m.body || text,
            sender: m.fromMe ? "admin" : "prospect"
        });

        simulatePresence("composing", 1000);
        const messages = await Message.find({ chatId }).sort({ createdAt: 1 }).limit(50).lean()
        const chatHistory = messages.map(msg => `${msg.sender}: ${msg.text}`).join("\n")
        const lastCustomerMessage = messages.filter(msg => msg.sender === "prospect").pop()?.text || ""

        const RT = await responseType(m.body || text, chatHistory, lastCustomerMessage)
        const response = await Warano(m.body, messages.map(e => ({ role: e.sender == "prospect" ? "user" : "assistant", content: e.text })))

        console.log("\n\nResponse of grok ", response, "\n\n Saving response to bd ----")
        const rs = await Humanizer(response)
        console.log("\n\nHumanize response ", rs)

        await Message.create({
            senderName: Tayc.user.name || "Unknown",
            chatId,
            text: rs,
            sender: "agent"
        });

        let waiter = rs.split(" ").length * 300;
        
        while (waiter > 0) {
            const duration = Math.min(waiter, 3000);
            await simulatePresence("composing", duration);
            waiter -= 6000;
        }

        return RT == 'reply' ? reply(rs) : sendText(rs)
    } catch (e) {
        console.log("Error in handleChatbotResponse:", e);
    }
}

module.exports = { handleChatbotResponse }