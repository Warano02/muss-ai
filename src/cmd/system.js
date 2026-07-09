const fsp = require('fs/promises')
const { spawn } = require('child_process');
const axios = require('axios');
const { sleep, SETCONTACTSLIST } = require('../lib/myfunc');
const path = require("path")

module.exports = [
    {
        command: ["autorecordtype", "art"],
        desc: "Set the simulation of typing or recording",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["all", "group", "private", 'pm', "off"].includes(args[0])) return reply(`❌ Invalid argument. Please use "all", "group", "private", or "pm".`)
                settings.autorecordtype = args[0]
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Autorecord type  ${args[0] === "off" ? "disabled" : "set to " + args[0]} successfully !*`);
            } catch { }
        }
    },
    {
        command: ["chatbot", "agent"],
        desc: "Enable or disable the chatbot",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["on", "off"].includes(args[0])) return reply(`❌ Invalid argument. Please use "on" or "off".`)
                settings.chatbot = args[0]
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Chatbot ${args[0] === "on" ? "enabled" : "disabled"} successfully !*`);
            } catch { }
        }
    },
    {
        command: ["training", "training_chatbot", "tnc"],
        desc: "Enable or disable the chatbot training mode",
        operate: async ({ reply, text, react, Settings, saveNewSetting, settings, botNumber, }) => {
            try {
                if (!text || !["on", "off"].includes(text)) return reply(`❌ Invalid argument. Please use "on" or "off".`)
                if (text === "on") {
                    if (settings.training === "on") return reply("❌ *Training mode is already enabled.*");
                    react("⌛")
                    const { data } = await axios.get(global.api + "/api/check_training", { headers: { "user": botNumber.split("@")[0].split(":")[0] } });
                    if (data?.error) throw new Error(data);
                    settings.training = "on";
                    saveNewSetting({ ...Settings, settings });
                } else {
                    settings.training = "off";
                    saveNewSetting({ ...Settings, settings });
                }
                reply(`*✅ Chatbot training mode ${text === "on" ? "enabled" : "disabled"} successfully !*`);
            } catch (e) {
                reply(`❌*Error occurred while trying to control chatbot training mode.* Details:\n- *Status*: ${e?.response?.status || 500}\n- *Message*: ${e?.response?.data?.msg || e?.message}.\n\n*If you think this is a mistake, please contact the bot owner via @237692883017.*`, ["237692883017@s.whatsapp.net"]);
            }
        }
    },
    {
        command: ["autoread"],
        desc: "Set the autoread mode",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["all", "group", "private", "pm", "off"].includes(args[0])) return reply(`❌ Invalid argument. Please use "all", "group", "private", or "pm".`)
                settings.autoread = args[0]
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Autoread mode set to ${args[0]} successfully !*`);
            } catch { }
        }
    },
    {
        command: ["prefix", "setprefix"],
        desc: "Set the prefix of the bot",
        operate: async ({ reply, text, Settings, settings, cmd, saveNewSetting }) => {
            try {
                if (!text || text.length !== 1) return reply(`❌ Invalid usage. \n> ${cmd} <new_prefix>`)
                settings.prefix = text
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Prefix set to "${text}" successfully !*`);
            } catch (e) { console.log(e) }
        }
    },
    {
        command: ["mode"],
        desc: "Set the mode of the bot",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["private", "public"].includes(args[0])) return reply(`❌ Invalid argument. Please use "private" or "public".`)
                settings.mode = args[0]
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Mode set to ${args[0]} successfully !*`);
            } catch { }
        }
    },
    {
        command: ['ping', 'p'],
        desc: "Test if bot is still connected",
        operate: async ({ m, Tayc, botname = "Tayc" }) => {
            const startTime = performance.now();

            try {
                const sentMessage = await Tayc.sendMessage(m.chat, {
                    text: "🚬 Pong!",
                    contextInfo: { quotedMessage: m.message }
                });

                const endTime = performance.now();
                const latency = `${(endTime - startTime).toFixed(2)} ms`;

                await Tayc.sendMessage(m.chat, {
                    text: `*🤞 ${botname} Speed:* ${latency}`,
                    edit: sentMessage.key,
                    contextInfo: { quotedMessage: m.message }
                });

            } catch (error) {
                console.error('Error sending ping message:', error);
                await Tayc.sendMessage(m.chat, {
                    text: 'An error occurred while trying to ping.',
                    contextInfo: { quotedMessage: m.message }
                });
            }
        }
    },
    {
        command: ["statusemojis", "setstatusemojis", "sse"],
        desc: "Set the emojis to react to statuses (comma-separated)",
        operate: async ({ reply, text, Settings, settings, saveNewSetting }) => {
            try {
                if (!text) {
                    return reply(`❌ Please provide emojis separated by commas.\n\nExample:\n*statusemojis 😂,🔥,💯*`);
                }
                const rawItems = text.split(",").map(e => e.trim());
                const validEmojis = rawItems.filter(e => e.match(/^\p{Emoji}+$/u));

                if (validEmojis.length === 0) {
                    return reply(`❌ No valid emojis found.\nMake sure you only include emojis, like:\n*statusemojis 😁,🔥,🤖*`);
                }
                if (validEmojis.length < rawItems.length) {
                    return reply(`⚠️ Some entries were not valid emojis and were ignored.\n\nValid emojis used:\n${validEmojis.join(" ")}`);
                }
                settings.statusemojis = validEmojis.join(",");
                await saveNewSetting({ ...Settings, settings });

                reply(`✅ *Status emojis set successfully!*\n\n${validEmojis.map(e => `• ${e}`).join("\n")}`);
            } catch (err) {
                console.error("❌ Error in statusemojis command:", err);
                reply("❌ An error occurred while saving the emojis.");
            }
        }
    },
    {
        command: ["autoreactstatus", "areacs"],
        desc: "Enable or disable automatic reactions to statuses",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["on", "off"].includes(args[0])) return reply(`❌ Invalid argument. Please use "on" or "off".`)
                settings.autoreactstatus = args[0] === "on"
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Autoreact status ${args[0] === "on" ? "enabled" : "disabled"} successfully !*`);
            } catch { }
        }
    },
    {
        command: ["autoreplystatus", "ars"],
        desc: "Enable or disable automatic replies to statuses",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["on", "off"].includes(args[0])) return reply(`❌ Invalid argument. Please use "on" or "off".`)
                settings.autoreplystatus = args[0] === "on"
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Autoreply status ${args[0] === "on" ? "enabled" : "disabled"} successfully !*`);
            } catch { }
        }
    },
    {
        command: ['runtime', 'uptime'],
        desc: "Give a bot uptime",
        operate: async ({ reply }) => {
            const botUptime = runtime(process.uptime());
            reply(`*🖖 ${botUptime}*`);
        }
    },
     {
        command: ["addsudo", "setsudo"],
        desc: "allows a user to have full control over your bot",
        operate: async ({ reply, m, Tayc, Settings, prefix, chatId, botContact, saveNewSetting }) => {
            const sudo = Settings?.sudo
            if (m.fromGroup) return reply(`🚨 this command is only avaible in private chat `)
            if (botContact + "@s.whatsapp.net" === chatId) return reply(`😅 ${Tayc.user.name} you are already a owner of the bot, please type the command directly to the chat of the user that you wanna add as sudo.`)
            if (sudo.includes(chatId)) return reply(`❌ User @${chatId.split('@')[0]} is already sudo`, [chatId])
            sudo.push(chatId)
            Settings.sudo = sudo
            saveNewSetting({ ...Settings })
            reply(`@${chatId.split("@")[0]} has been add as sudo ✅. You can type ${prefix}sudolist to view all the sudo of your bot ${Tayc.user.name}`, [chatId])
        }
    },
    {
        command: ["sudolist", "listsudo"],
        desc: "List all the user that have total controle your bot",
        operate: async ({ reply, Tayc, Settings }) => {
            const sudo = Settings.sudo
            if (!sudo.length) return reply("*Only you have a control of your bot for now.*")
            if (sudo.length === 1) return reply(`Your sudo is @${sudo[0].split('@')[0]}.`, sudo)
            reply(`Here is list of all your sudo ${Tayc.user.name}:\n\n${sudo.map(e => "- @" + e.split("@")[0]).join("\n")}.\n\n> *©️ ${new Date().getFullYear()} Tayc Bot, Powered by Warano.*`, sudo)
        }
    },
    {
        command: ["delsudo", "removesudo"],
        desc: "Remove total control of the bot to add user",
        operate: async ({ reply, m, Tayc, Settings, prefix, chatId, botContact, saveNewSetting }) => {
            let /**@type Array */ sudo = Settings?.sudo
            if (m.fromGroup) return reply(`🚨 this command is only avaible in private chat `)
            if (botContact + "@s.whatsapp.net" === chatId) return reply(`😅 ${Tayc.user.name} you are already a owner of the bot an you can't remove yourself, please type the command directly to the chat of the user that you wanna remove as sudo.`)
            if (!sudo.includes(chatId)) return reply(`❌ User @${chatId.split('@')[0]} is not a sudo sudo`, [chatId])
            sudo = sudo.filter(e => e !== chatId)
            Settings.sudo = sudo
            saveNewSetting({ ...Settings })
            reply(`@${chatId.split("@")[0]} has been remove from your bot sudo successfully ✅`, [chatId])
        }
    },
       {
        command: ["setstickercmd", "setstikerscmd", "sscmd"],
        desc: "Allow you to set stickers as a command.",
        operate: ({ quoted, reply, text, cmd }) => {
            if (!quoted || quoted.mtype !== "stickerMessage") return reply(`❌Reply to a sticker using *${cmd}*`)
            if (!text) return reply(`† Please provide the command you want to set. \nExp: *${cmd} vv*`)
            const cmds = getCommands()
            let tab = []
            cmds.forEach(e => { tab = [...tab, ...e.command] })
            if (!tab.includes(text.trim())) return reply(`❌Command *${text}* doesn't exist yet!`)
            StickerDB.set(quoted.sticker, text.trim())
            const test = StickerDB.get(quoted?.sticker)

            return reply(test ? `🙂‍↔️This sticker will now execute *${text}* command` : `✅Your sticker has been successfully set to execute *${text}* command !`)

        }
    },
    {
        command: ["delstickercmd", "delstikerscmd", "dscmd"],
        desc: "Allow you to delete stickers that you have set  as a command.",
        operate: ({ quoted, reply, cmd }) => {
            if (!quoted || quoted.mtype !== "stickerMessage") return reply(`❌Reply to a sticker using *${cmd}*`)
            const l = StickerDB.all().map(e => e.hash)
            if (!l.includes(quoted?.sticker)) return reply(`ĭ *You haven't set this sticker as an command*`)
            StickerDB.delete(quoted.sticker)
            reply("🖖 *Your stickers command has been successffully revock*")
        }
    },
    {
        command: ["autoviewstatus", "avs"],
        desc: "Enable or disable automatic viewing of statuses",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["on", "off"].includes(args[0])) return reply(`❌ Invalid argument. Please use "on" or "off".`)
                settings.autoviewstatus = args[0] === "on"
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Autoview status ${args[0] === "on" ? "enabled" : "disabled"} successfully !*`);
            } catch { }
        }
    },
    {
        command: ["autowritecontact", "awc"],
        desc: "Enable or disable automatic writing when receive contact",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["on", "off"].includes(args[0])) return reply(`❌ Invalid argument. Please use "on" or "off".`)
                settings.awc = args[0]
                if (args[0] === "off") settings.asc = false
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Autowrite contact status ${args[0] === "on" ? "enabled" : "disabled"} successfully !*`);
            } catch { }
        }
    },
    {
        command: ["autosavecontact", "asc"],
        desc: "Control the bot auto save contact",
        operate: async ({ reply, Tayc, react, chatId, text, cmd, Settings, saveNewSetting }) => {
            if (!text) return reply(`❌*Provide the argument*\n> ${cmd} on or off`)
            if (!["on", "off"].includes(text)) return reply("❌*Invalid argument.* You need to provide 'on' or 'off'")
            const task = text === "off"
            if (!task) {
                try {
                    react("⌛")
                    const { data } = await axios.get(global.api + "/google/cansave?token=" + global.contact_key)
                    const response = await axios.get(data?.user?.profil, { responseType: 'arraybuffer' });
                    const buffer = Buffer.from(response.data, 'binary');
                    await Tayc.sendMessage(chatId, { image: buffer, caption: `✅ Auto save contact enable successfully to this account by the name *${data?.user?.name}*, for you ${Tayc?.user.name}.\n  ` })
                } catch (e) {
                    console.log(e);
                    return reply(`❌ *You can't enable auto save contact*. \n*Error Message*: ${e?.response?.data?.msg || ""}. \n\n> Contact your deployeur to know more about this error.`)
                }
            }
            Settings.settings.asc = text === "on" ? true : false
            saveNewSetting({ ...Settings })
            return task ? reply("✅ *Auto save contact disable successfully*") : ""
        }
    },
    {
        command: ["diffusion", "diffusionmode", "dmmode"],
        desc: "enable or disable auto save new contact... This is useful when you know that a lot of contacts will write to you asking you to register their contacts.",
        operate: async ({ reply, saveNewSetting, Settings, text, react, cmd }) => {
            if (!text) return reply(`❌*Provide the argument*\n> ${cmd} on or off`)
            if (!["on", "off"].includes(text)) return reply("❌*Invalid argument.* You need to provide 'on' or 'off'")
            const task = text === "off"

            if (!task) {
                const test = await SETCONTACTSLIST()
                if (!test) return reply(`❌*Fail to enable diffusion mode*. Please try again !`)
            }

            Settings.settings.diffusion = text === "on" ? true : false
            Settings.settings.awc = "off"
            saveNewSetting({ ...Settings })
            return reply(`✅ *Auto save contact for diffusion ${task ? "disable" : "enable"} successfully ${task ? 'contacts list has been clear' : ""}.*\n> For added security against spam, *auto write contact has been disabled*`)
        }
    },
    {
        command: ["antidelete"],
        desc: "Set antidelete mode",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["off", "pm", "private", "chat"].includes(args[0])) return reply(`❌ Invalid argument. Please use *"private","chat","pm" or "off"*.`)
                settings.antidelete = args[0] === "pm" ? "private" : args[0]
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Antidelete ${args[0] === "off" ? "disabled" : "set to " + settings.antidelete} successfully !*`);
            } catch { }
        }
    },
    {
        command: ['getsettings', "gst"],
        desc: "Show the current bot config",
        operate: async ({ reply, settings }) => {
            let message = "⚙️ *Current Bot Configs:*\n\n";
            settings = Object.entries(settings).sort((a, b) => a[0].localeCompare(b[0]));
            for (const [key, value] of settings) {
                message += `🚬 *${key}*: ${typeof value === "boolean" ? (value ? "ON" : "OFF") : value}\n`;
            }
            reply(message);
        }
    },
    {
        command: ["antiedite"],
        desc: "Set antiedite mode",
        operate: async ({ reply, args, Settings, settings, saveNewSetting }) => {
            try {
                if (!["off", "pm", "private", "chat"].includes(args[0])) return reply(`❌ Invalid argument. Please use *"private","chat","pm" or "off"*.`)
                settings.antiedite = args[0] === "pm" ? "private" : args[0]
                saveNewSetting({ ...Settings, settings })
                reply(`*✅ Antiedite ${args[0] === "off" ? "disabled" : "set to " + settings.antiedite} successfully !*`);
            } catch { }
        }
    },
    {
        command: ["setschedule", "program", "sendAt"],
        desc: "Set schedule message",
        operate: async ({ reply, react, quotedMessage, chatId, cmd, text, Settings, saveNewSetting, lang, prefix }) => {
            try {
                if (!quotedMessage) return reply("❌ Please *reply to a text message* you want to schedule.")
                if (!text) return reply(`❌ Provide a date/time (and optionally a receiver).\n\nUsage:\n*${cmd} <date time>,<receiver>*\nExample:\n*${cmd} 09/07/2025 12:02,237621092130*`)
                let [rawDate, receiver] = text.split(",").map(e => e.trim());
                const [datePart, timePart] = rawDate.split(" ");
                if (!datePart || !timePart) return reply("❌ Invalid date format. Use *dd/mm/yyyy hh:mm*");
                const [day, month, year] = datePart.split("/").map(Number);
                const [hour, minute] = timePart.split(":").map(Number);
                const sendAt = new Date(year, month - 1, day, hour, minute);
                if (isNaN(sendAt.getTime())) return reply("❌ Invalid date/time.");
                if (sendAt <= new Date()) return reply("⏱️ The time must be in the future.");
                if (!receiver || receiver === "") receiver = chatId;
                else if (/^\d{10,15}$/.test(receiver)) receiver = receiver + "@s.whatsapp.net";
                const id = Date.now() + "_" + Math.floor(Math.random() * 1000);
                const message = { id, to: receiver, text: quotedMessage, sendAt: sendAt.toISOString() };
                const newScheduled = [...(Settings.scheduled || []), message];
                saveNewSetting({ ...Settings, scheduled: newScheduled });
                await reply(id)
                reply(`✅ *Message scheduled!*\n\n*ID:* ${id}\n*To:* @${receiver.split("@")[0]}\n*Send At:* ${sendAt.toLocaleString(lang || "en-GB")}.\n\nℹ️ *You can undo this by typing:*\n> ${prefix}delshedul ${id}`, [receiver]);
            } catch { react("❌") }
        }
    },
    {
        command: ["removeschedule", "delschedule", "dpgm"],
        desc: "Delete a scheduled message by its ID",
        operate: async ({ reply, text, Settings, saveNewSetting }) => {
            try {
                if (!text) return reply(`❌ Please provide the ID of the scheduled message.\n\nUsage: *${cmd} <id>*`);
                const oldScheduled = Settings.scheduled || [];
                const exists = oldScheduled.find(m => m.id === text);
                if (!exists) return reply("⚠️ No scheduled message found with this ID.");
                const updated = oldScheduled.filter(m => m.id !== text);
                saveNewSetting({ ...Settings, scheduled: updated });
                reply(`✅ Scheduled message with ID *${text}* has been deleted successfully.`);
            } catch (e) {
                reply("❌ An error occurred while trying to delete the scheduled message.");
            }
        }
    },
    {
        command: ["listschedule", "scheduled", "showSchedule", "lpgmm"],
        desc: "List all scheduled messages",
        operate: async ({ Tayc, reply, chatId, Settings, lang }) => {
            try {
                const scheduled = Settings.scheduled || [];
                if (scheduled.length === 0) return reply("📭 *No scheduled messages found.*");

                let msg = `🗓️ *Scheduled Messages List:*\n\n`;

                for (const s of scheduled) {
                    msg += `•─────────────────────────\n`;
                    msg += `| 🔹 *ID:* ${s.id}\n`;
                    msg += `| 📤 *To:* @${s.to.split("@")[0]}\n`;
                    msg += `| 🕒 *Send At:* ${new Date(s.sendAt).toLocaleString(lang || 'en-US')}\n`;
                    msg += `| 📝 *Text:* ${s.text.length > 100 ? s.text.slice(0, 100) + '...' : s.text}\n`;
                    msg += `•─────────────────────────\n`;
                }

                Tayc.sendMessage(chatId, { text: msg, mentions: scheduled.map(e => e.to) })
            } catch (e) {
                reply("❌ Failed to list scheduled messages.");
            }
        }
    }
]