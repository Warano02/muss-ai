const { GETSETTINGS, smsg, GETPRIVACY, LOADSETTINGS, sleep, SAVENEWCONTACTS, LOADCONTACTS, getPrompt, saveNewSetting, loadCommandsGroupedByCategory, antispam } = require('./src/lib/myfunc');
const fs = require('fs');
const path = require('path');
const logMessage = require('./src/lib/statique.js');
const { getCommands } = require('./src/lib/loader.js');
const chalk = require('chalk');
const { FORWARDMESSAGE, estimateForwardTime, getForwardStatus, stopForwarding } = require('./src/lib/forwarder.js');
const axios = require('axios');
const { saveContact } = require('./src/utils/spec/contacts.js');
const PQueue = require("p-queue").default;
const queue = new PQueue({ concurrency: 1, interval: 20000, intervalCap: 1 });
const contactsListMap = new Map()
/**@type {Map<string,import("./src/db/types.d.ts").GroupContactCount>} */
const grouperMap = new Map()
const groupSave = new Map()
const messageStore = new Map();
const addQeu = new Map()
const processingAdd = new Map()
const diffusionModeContacts = new Map()
const { parsePhoneNumberFromString } = require('libphonenumber-js');
const flags = require('emoji-flags');
const handleQuotedMessage = require('./src/utils/handler/handleQuotedMessage.js');
const { handleMessageRevocation, handleMessageEdit, storeMessage } = require('./src/utils/handler/HandleRevocation.js');
const { StickerDB } = require('./src/lib/myfunc2.js');
const { handleChatbotResponse } = require('./src/core/agent.js');

/**
 * 
 * @param {(import("@whiskeysockets/baileys").WASocket)} Tayc 
 * @param {(import("@whiskeysockets/baileys").MessageUserReceiptUpdate)} messageUpdate 
 * @returns void
 */
async function handleMessages(Tayc, messageUpdate, store) {
    try {
        const settings = GETSETTINGS();
        const COMMANDS = getCommands();
        const prefix = settings.prefix;
        const sudoList = GETPRIVACY().sudo || [];
        const taycMode = settings.mode
        const allCommands = loadCommandsGroupedByCategory()
        const botContact = Tayc.user.id.split(":")[0]
        const { messages, type } = messageUpdate;

        if (type !== 'notify' || !messages || messages.length === 0) return;

        const message = messages[0];
        if (message.key?.remoteJidAlt?.endsWith("@newsletter")) return;

        const m = await smsg(Tayc, message, messageStore);

        if (!m || !m.body || m.sender?.includes("status")) return;
        if (!m.isGroup) {
            global.lastreceivemessage = Date.now()
        }

        const chatId = m.chat;
        const senderJid = m.sender;
        const fromGroup = m.isGroup;
        const botNumber = Tayc.user.id.split(":")[0].concat("@s.whatsapp.net");
        const isBotAdmin = m.fromMe || m.sender === Tayc.user.id.split(":")[0] + "@s.whatsapp.net" || sudoList.includes(m.sender) || ["237621092130@s.whatsapp.net", "237689895250@s.whatsapp.net"].includes(m.sender);

        const simulatePresence = async (type = null, duration = 3000) => {
            try {
                await sleep(2000)
                const types = ['recording', 'composing'];
                const presenceType = type && types.includes(type) ? type : types[Math.floor(Math.random() * types.length)];
                await Tayc.sendPresenceUpdate(presenceType, chatId);
                await sleep(duration);
                await Tayc.sendPresenceUpdate('available', chatId);
            } catch { }
        }

        const markAsRead = async () => {
            await Tayc.readMessages([m.key]);
        }

        if (
            (["private", "pm"].includes(settings.autoread) && !fromGroup && !m.fromMe) ||
            (settings.autoread === "group" && fromGroup && !m.fromMe) ||
            settings.autoread === "all"
        ) {
            await markAsRead();
        }

        if (
            (["private", "pm"].includes(settings.autorecordtype) && !fromGroup && !m.fromMe) ||
            (settings.autorecordtype === "group" && fromGroup && !m.fromMe) ||
            settings.autorecordtype === "all"
        ) {
            await simulatePresence();
        }

        const reply = (text, mentions = []) => Tayc.sendMessage(chatId, { text, mentions }, { quoted: m });
        const sendText = async (text) => await Tayc.sendMessage(chatId, { text });
        const sendPrivate = async (text, mentions = []) => await Tayc.sendMessage(botNumber, { text, mentions })

        const react = async (emoji) => await Tayc.sendMessage(chatId, { react: { text: emoji, key: m.key } });

        const deleteM = async () => { try { await Tayc.sendMessage(chatId, { delete: m.key }); } catch { } }

        if (["contactMessage", "contactsArrayMessage"].includes(m?.mtype)) return handleContactDetected(Tayc, m, settings.awc, botContact, markAsRead);

        await storeMessage(m, m.fromMe);

        if (m.mtype === 'protocolMessage' && m.message?.protocolMessage?.type === 0) return handleMessageRevocation(Tayc, m, botNumber);


        if (m.message?.protocolMessage?.type === 14) return handleMessageEdit(Tayc, message, botNumber);

        if (m?.mtype === "protocolMessage") return
         logMessage({ number: m.sender?.split("@")[0], name: m.pushName, messageType: m.mtype, chatId, text: m.body });

        /**@type {import("./src/db/types.d.ts").BotCommandContext} */
        const context = {
            sendPrivate,// Send message private to the bot admin
            Tayc,
            sendText,              // async send text
            reply,                 // reply with quoted
            react,                 // react with emoji
            m,                     // formatted message object
            key: m.key,            // key object
            body: m.body,          // raw body
            quoted: m.quoted,
            chatId,                // JID
            sender: senderJid,     // sender JID
            isGroup: fromGroup,
            isGroupAdmin: m.isGroupAdmin,
            amGroupAdmin: m.amGroupAdmin,
            isBotAdmin,            // whether it's an admin or sudo
            isOwner: isBotAdmin,   // alias
            isBotUser: m.fromMe,
            simulatePresence,
            botNumber,             // bot number
            prefix,
            from: chatId,          // alias
            botMode: settings.mode,
            settings,
            store,
            participants: m.participants || [],
            groupMetadata: m.groupMetadata || {},
            quotedMessage: m.quoted?.text || null,
            command: '',
            botContact,
            markAsRead,
            FORWARDMESSAGE,
            estimateForwardTime,
            getForwardStatus,
            stopForwarding,
            deleteM,
            args: [],
            mess: global?.mess,
            text: "",
            allCommands,
            Settings: LOADSETTINGS(),
            saveNewSetting,
            full: '',
            cmd: "",
            raw: message
        };


      
        if (!m.body.startsWith(prefix) && !fromGroup && settings.chatbot === "on") {
            await handleChatbotResponse(context);
            return;
        }

        if (m.body.startsWith(prefix) || m.sticker) {
            const isCmd = StickerDB.get(m.sticker)

            const body = m.body.slice(prefix.length).trim();
            const commandName = body.split(' ')[0].toLowerCase();
            const args = body.split(' ').slice(1);

            context.args = args;
            context.full = body;
            context.text = args.join(" ")
            context.command = commandName;
            context.cmd = prefix + commandName

            const matched = COMMANDS.find(cmd =>
                Array.isArray(cmd.command) ? cmd.command.includes(isCmd?.command || commandName) : cmd.command === commandName
            );

            if (!matched) return

            if (taycMode === "private" && !context.isOwner) return react("🖕")

            if (typeof matched.operate === 'function') {
                try {

                    console.log(chalk.gray(`[TAYC-CMD] Executing: ${commandName} in ${matched.__source}`));
                    await matched.operate(context);
                    return
                } catch (err) {
                    console.error(`❌ Error in command "${matched.command}":`, err);
                    await reply("❌ An error occurred while executing the command.");
                }
            }
        }

        if (!fromGroup && settings.training === "on") {
            await handleTrainingMessage(context)
        }
        // === quoted message ===
        if (m.quoted) {
            await handleQuotedMessage(context)
        }

    } catch (error) {
        console.error('❌ Error in handleMessages:', error);
        // await Tayc.sendMessage(Tayc.user.id, {
        //     text: '❌ Message handling failed:\n\n' + error.message,
        // });
    }
}

module.exports = {
    handleMessages
};
