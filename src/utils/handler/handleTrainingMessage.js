const Message = require("../../config/db/models/messages.model")
/**
 * 
 * @param {import("../../db/types.d.ts").BotCommandContext} context 
 */
async function handleTrainingMessage(context) {
    const { m, chatId, text } = context;
    try {
        await Message.create({
            senderName: m.pushName || "Unknown",
            chatId,
            text:m.body || text,
            sender: m.fromMe ? "admin" : "prospect"
        });
        console.log(`Training message stored: ${m.body || text}`);
    } catch (e) {
        console.error("\n\nError in handleTrainingMessage:", e);
    }
}

module.exports = handleTrainingMessage;