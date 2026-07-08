/**
 * 
 * @param {import("../db/types.d.ts").BotCommandContext} context 
 */
function handleChatbotResponse(context) {
    console.log("responding to " + context.text+ " from " + context.sender)
}

module.exports = { handleChatbotResponse }