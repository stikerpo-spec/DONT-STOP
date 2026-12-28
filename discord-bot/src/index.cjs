'use strict';

require('dotenv').config();
const {
  Client, GatewayIntentBits, ActivityType, EmbedBuilder, ActionRowBuilder, ButtonBuilder,
  ButtonStyle, PermissionFlagsBits, MessageFlags
} = require('discord.js');
const { buildChangelogPayload, safeHttpsUrl } = require('./changelog.cjs');
const { ensureServerSetup } = require('./server-setup.cjs');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const EPHEMERAL = { flags: MessageFlags.Ephemeral };
function isServerOwner(interaction) {
  return Boolean(interaction.guild && interaction.guild.ownerId === interaction.user.id);
}
function getTargetChannel(interaction) {
  const selected = interaction.options.getChannel('channel');
  const channel = selected || interaction.channel;
  if (!channel || !channel.isTextBased() || typeof channel.send !== 'function') throw new Error('Choose a text or announcement channel where the bot can post.');
  const permissions = channel.permissionsFor(client.user);
  if (!permissions?.has(PermissionFlagsBits.ViewChannel) || !permissions?.has(PermissionFlagsBits.SendMessages)) throw new Error(`I cannot view or send messages in ${channel}. Check the channel permissions.`);
  if (!permissions.has(PermissionFlagsBits.EmbedLinks)) throw new Error(`I need the Embed Links permission in ${channel}.`);
  return channel;
}
function validateOptionalUrl(value, label) {
  if (!value) return null;
  const safe = safeHttpsUrl(value);
  if (!safe) throw new Error(`${label} must be a valid HTTPS link.`);
  return safe;
}
async function sendServerSetup(interaction) {
  await interaction.deferReply(EPHEMERAL);
  const result = await ensureServerSetup(interaction.guild, client.user);
  const everythingExists = result.categoriesCreated === 0 && result.channelsCreated === 0 && result.errors.length === 0;
  const description = everythingExists
    ? 'The official layout is already in place. Existing channels and their permissions were left untouched.'
    : 'The setup only adds missing categories and channels. It never deletes existing content or changes permissions on existing channels.';
  const embed = new EmbedBuilder()
    .setColor(result.errors.length ? 0xffae42 : 0x31cfe0)
    .setAuthor({ name: "DON'T STOP  |  COMMUNITY SETUP" })
    .setTitle(result.errors.length ? '🧰  SETUP FINISHED WITH WARNINGS' : '🧰  SERVER SETUP COMPLETE')
    .setDescription(description)
    .addFields(
      { name: 'CATEGORIES CREATED', value: String(result.categoriesCreated), inline: true },
      { name: 'CHANNELS CREATED', value: String(result.channelsCreated), inline: true },
      { name: 'ALREADY EXISTED', value: String(result.channelsAlreadyPresent), inline: true }
    )
    .setFooter({ text: "DON'T STOP • SAFE, NON-DESTRUCTIVE SETUP" })
    .setTimestamp();
  if (result.errors.length) {
    const warningText = result.errors.slice(0, 5).map(error => `• ${error}`).join('\\n');
    embed.addFields({ name: 'WARNINGS', value: warningText.slice(0, 1000) });
  }
  await interaction.editReply({ embeds: [embed] });
}

async function sendChangelog(interaction) {
  const channel = getTargetChannel(interaction);
  const payload = buildChangelogPayload({
    version: interaction.options.getString('version'), title: interaction.options.getString('title'),
    summary: interaction.options.getString('summary'), bugFixes: interaction.options.getString('bug-fixes'),
    newFeatures: interaction.options.getString('new-features'), improvements: interaction.options.getString('improvements'),
    windowsUrl: validateOptionalUrl(interaction.options.getString('windows-url'), 'Windows URL'),
    androidUrl: validateOptionalUrl(interaction.options.getString('android-url'), 'Android URL'),
    releaseUrl: validateOptionalUrl(interaction.options.getString('release-url'), 'Release URL'), platform: 'FULL GAME UPDATE'
  });
  const embed = EmbedBuilder.from(payload.embeds[0]);
  const components = (payload.components || []).map(row => new ActionRowBuilder().addComponents(row.components.map(button =>
    new ButtonBuilder().setLabel(button.label).setStyle(ButtonStyle.Link).setURL(button.url)
  )));
  const posted = await channel.send({ embeds: [embed], components, allowedMentions: payload.allowed_mentions });
  await interaction.reply({ content: `✅ Official changelog posted in ${channel}.`, ...EPHEMERAL });
  console.log(`Changelog published in guild ${interaction.guildId} by the server owner. Message: ${posted.id}`);
}
async function sendAnnouncement(interaction) {
  const channel = getTargetChannel(interaction);
  const embed = new EmbedBuilder().setColor(0x31cfe0).setAuthor({ name: "DON'T STOP  |  OFFICIAL COMMUNITY" })
    .setTitle(`📢  ${interaction.options.getString('title')}`).setDescription(interaction.options.getString('message'))
    .setFooter({ text: "DON'T STOP • OFFICIAL ANNOUNCEMENT" }).setTimestamp();
  await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  await interaction.reply({ content: `✅ Announcement posted in ${channel}.`, ...EPHEMERAL });
}
async function sendSneakPeek(interaction) {
  const channel = getTargetChannel(interaction);
  const imageUrl = validateOptionalUrl(interaction.options.getString('image-url'), 'Image URL');
  const embed = new EmbedBuilder().setColor(0x9b6bff).setAuthor({ name: "DON'T STOP  |  SNEAK PEEK" })
    .setTitle(`👀  ${interaction.options.getString('title')}`).setDescription(interaction.options.getString('details'))
    .setFooter({ text: "DON'T STOP • OFFICIAL TEASER" }).setTimestamp();
  if (imageUrl) embed.setImage(imageUrl);
  await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  await interaction.reply({ content: `✅ Sneak peek posted in ${channel}.`, ...EPHEMERAL });
}
async function sendMaintenance(interaction) {
  const channel = getTargetChannel(interaction);
  const starting = interaction.options.getString('status') === 'start';
  const details = interaction.options.getString('details');
  const eta = interaction.options.getString('eta');
  const embed = new EmbedBuilder().setColor(starting ? 0xffae42 : 0x48d597)
    .setAuthor({ name: "DON'T STOP  |  SERVICE STATUS" })
    .setTitle(starting ? '🛠️  SCHEDULED MAINTENANCE' : '✅  MAINTENANCE COMPLETED')
    .setDescription(details).setFooter({ text: "DON'T STOP • SERVICE UPDATES" }).setTimestamp();
  if (eta && starting) embed.addFields({ name: 'ESTIMATED RETURN', value: eta });
  await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  await interaction.reply({ content: `✅ Maintenance update posted in ${channel}.`, ...EPHEMERAL });
}
async function createPoll(interaction) {
  const channel = getTargetChannel(interaction);
  const question = interaction.options.getString('question');
  const first = interaction.options.getString('option-one');
  const second = interaction.options.getString('option-two');
  const embed = new EmbedBuilder().setColor(0x31cfe0).setAuthor({ name: "DON'T STOP  |  COMMUNITY POLL" })
    .setTitle(`🗳️  ${question}`).setDescription(`🇦 **${first}**\n\n🇧 **${second}**\n\nReact below to cast your vote.`)
    .setFooter({ text: "DON'T STOP • COMMUNITY VOTING" }).setTimestamp();
  const message = await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  await message.react('🇦');
  await message.react('🇧');
  await interaction.reply({ content: `✅ Poll created in ${channel}.`, ...EPHEMERAL });
}
async function showServerStats(interaction) {
  const guild = interaction.guild;
  const embed = new EmbedBuilder().setColor(0x31cfe0).setAuthor({ name: "DON'T STOP  |  COMMUNITY SYSTEM" })
    .setTitle('📊  SERVER STATUS').addFields(
      { name: 'MEMBERS', value: String(guild.memberCount ?? 'Unknown'), inline: true },
      { name: 'CHANNELS', value: String(guild.channels.cache.size), inline: true },
      { name: 'ROLES', value: String(guild.roles.cache.size), inline: true },
      { name: 'BOT LATENCY', value: `${client.ws.ping} ms`, inline: true },
      { name: 'BOT VERSION', value: 'Community Bot 1.1.0', inline: true }
    ).setFooter({ text: "DON'T STOP • OWNER DASHBOARD" }).setTimestamp();
  await interaction.reply({ embeds: [embed], ...EPHEMERAL });
}
async function updateBotStatus(interaction) {
  const text = interaction.options.getString('text');
  const type = interaction.options.getString('type');
  const activityTypes = { playing: ActivityType.Playing, watching: ActivityType.Watching, listening: ActivityType.Listening, competing: ActivityType.Competing };
  client.user.setPresence({ status: 'online', activities: [{ name: text, type: activityTypes[type] }] });
  await interaction.reply({ content: `✅ Bot status updated to **${type} ${text}**.`, ...EPHEMERAL });
}

client.once('ready', () => {
  console.log(`DON'T STOP Community Bot is online as ${client.user.tag}.`);
  client.user.setPresence({ status: 'online', activities: [{ name: "DON'T STOP", type: ActivityType.Playing }] });
});
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  // This runtime check is the actual owner lock. Admin permissions are not authorization.
  if (!isServerOwner(interaction)) {
    await interaction.reply({ content: '🔒 **Owner only.** Only this Discord server’s actual owner can use DON’T STOP management commands.', ...EPHEMERAL });
    return;
  }
  try {
    switch (interaction.commandName) {
      case 'setup': return await sendServerSetup(interaction);\n      case 'changelog': return await sendChangelog(interaction);
      case 'announce': return await sendAnnouncement(interaction);
      case 'leak': return await sendSneakPeek(interaction);
      case 'maintenance': return await sendMaintenance(interaction);
      case 'poll': return await createPoll(interaction);
      case 'serverstats': return await showServerStats(interaction);
      case 'setstatus': return await updateBotStatus(interaction);
      default: return await interaction.reply({ content: 'Unknown command.', ...EPHEMERAL });
    }
  } catch (error) {
    console.error(`Command /${interaction.commandName} failed:`, error);
    const message = error instanceof Error ? error.message : 'Something went wrong while running this command.';
    const response = { content: `⚠️ ${message}`, ...EPHEMERAL };
    if (interaction.replied || interaction.deferred) await interaction.followUp(response);
    else await interaction.reply(response);
  }
});
client.on('error', error => console.error('Discord client error:', error));
if (!process.env.DISCORD_TOKEN) {
  console.error('Missing DISCORD_TOKEN. Copy .env.example to .env and add your bot token locally.');
  process.exit(1);
}
client.login(process.env.DISCORD_TOKEN).catch(error => {
  console.error('Could not log in. Check that DISCORD_TOKEN is the current Bot Token. Do not paste it into chat or GitHub.');
  console.error(error.message);
  process.exit(1);
});
