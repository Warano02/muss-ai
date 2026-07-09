const mongoose = require("mongoose")

const messageSchema = new mongoose.Schema({
    senderName: { type: String, required: true },
    chatId: { type: String, required: true },//phone number of the sender
    text: { type: String, required: true },
    sender: {
        type: String,
        required: true,
        enum: ["prospect", "agent", "admin"],
        default: "prospect"
    },
}, {
    timestamps: true
});

module.exports = mongoose.model('Message', messageSchema);