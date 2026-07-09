require("dotenv").config()
const Groq = require("groq-sdk")
const { sleep } = require("../lib/myfunc")
const { humanizer } = require("./prompt")
const agent = new Groq({ apiKey: process.env.GROQ_TOKEN })

async function Humanizer(m) {
    let attempts = 0
    while (attempts < 5) {
        try {
            const response = await agent.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: humanizer(m),
                    },
                ],
                model: "openai/gpt-oss-safeguard-20b",
            });

            return response.choices[0]?.message?.content || "reply"
        } catch (e) {
            await sleep(2000)
            attempts++
            console.log("Error in ResponseType:", e);
        }
    }
    return ""
}
module.exports = Humanizer