'use strict';

require('dotenv').config();
const { REST, Routes } = require('discord.js');
const { commands } = require('./src/commands.cjs');
const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;
if (!token) {
  console.error('Missing DISCORD_TOKEN. Add it to your local .env file.');
  process.exit(1);
}
if (!clientId || clientId.includes('PASTE_')) {
  console.error('Missing CLIENT_ID. Copy the Application ID from Developer Portal → General Information into your local .env file.');
  process.exit(1);
}
const rest = new REST({ version: '10' }).setToken(token);
const route = guildId ? Routes.applicationGuildCommands(clientId, guildId) : Routes.applicationCommands(clientId);
(async () => {
  try {
    const body = commands.map(command => command.toJSON());
    await rest.put(route, { body });
    console.log(`Registered ${body.length} owner commands ${guildId ? `for guild ${guildId}` : 'globally'}.`);
    if (!guildId) console.log('Global commands can take a little while to appear. Set GUILD_ID in .env to register instantly for one test server.');
  } catch (error) {
    console.error('Could not register slash commands:', error.message);
    process.exitCode = 1;
  }
})();
