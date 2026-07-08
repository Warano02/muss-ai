const axios = require("axios")
module.exports = [
    {
        command: ["gpt"],
        desc: "Ask question to ChatGpt.",
        operate: async ({ text: query, reply, react }) => {

            if (!query) {
                react('❌')
                return reply(`❌ Please provide a question for ChatGPT.`)
            }
            react("🛜")
            try {
                const response = await axios.get(`https://api.dreaded.site/api/chatgpt?text=${encodeURIComponent(query)}`);

                if (response.data && response.data.success && response.data.result) {
                    const answer = response.data.result.prompt;
                    reply(answer)
                    react("")
                } else {
                    throw new Error('Invalid response from API');
                }
            } catch (e) {
                console.error("Error in GPT command:", e);
                return reply("❌ An error occurred while processing your request.");
            }
        }
    },
]