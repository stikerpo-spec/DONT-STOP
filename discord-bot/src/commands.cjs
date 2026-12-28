'use strict';

const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, InteractionContextType } = require('discord.js');

function ownerCommand(builder) {
  return builder.setDefaultMemberPermissions(PermissionFlagsBits.Administrator).setContexts(InteractionContextType.Guild);
}
function addTextChannel(option) {
  return option.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement).setRequired(false);
}

const commands = [
  ownerCommand(new SlashCommandBuilder().setName('setup').setDescription("Create the official DON'T STOP server channel layout.")),
  ownerCommand(new SlashCommandBuilder().setName('changelog').setDescription("Publish an official DON'T STOP update announcement.")
    .addStringOption(o => o.setName('version').setDescription('Release version, e.g. 1.3.28').setRequired(true).setMaxLength(60))
    .addStringOption(o => o.setName('title').setDescription('Short update title').setRequired(true).setMaxLength(240))
    .addStringOption(o => o.setName('summary').setDescription('Short overview shown at the top').setRequired(true).setMaxLength(1000))
    .addStringOption(o => o.setName('bug-fixes').setDescription('Bug fixes, one per line').setRequired(false).setMaxLength(3000))
    .addStringOption(o => o.setName('new-features').setDescription('New features, one per line').setRequired(false).setMaxLength(3000))
    .addStringOption(o => o.setName('improvements').setDescription('Improvements, one per line').setRequired(false).setMaxLength(3000))
    .addStringOption(o => o.setName('windows-url').setDescription('HTTPS link to the Windows download').setRequired(false).setMaxLength(500))
    .addStringOption(o => o.setName('android-url').setDescription('HTTPS link to the Android download').setRequired(false).setMaxLength(500))
    .addStringOption(o => o.setName('release-url').setDescription('HTTPS link to the full GitHub release').setRequired(false).setMaxLength(500))
    .addChannelOption(o => addTextChannel(o.setName('channel').setDescription('Where the changelog should be posted')))),
  ownerCommand(new SlashCommandBuilder().setName('announce').setDescription('Post an official community announcement.')
    .addStringOption(o => o.setName('title').setDescription('Announcement title').setRequired(true).setMaxLength(240))
    .addStringOption(o => o.setName('message').setDescription('Announcement text').setRequired(true).setMaxLength(3500))
    .addChannelOption(o => addTextChannel(o.setName('channel').setDescription('Target channel')))),
  ownerCommand(new SlashCommandBuilder().setName('leak').setDescription('Publish an official sneak peek or teaser.')
    .addStringOption(o => o.setName('title').setDescription('Teaser title').setRequired(true).setMaxLength(240))
    .addStringOption(o => o.setName('details').setDescription('What the community should know').setRequired(true).setMaxLength(3000))
    .addStringOption(o => o.setName('image-url').setDescription('Optional HTTPS image URL').setRequired(false).setMaxLength(500))
    .addChannelOption(o => addTextChannel(o.setName('channel').setDescription('Target channel')))),
  ownerCommand(new SlashCommandBuilder().setName('maintenance').setDescription('Announce maintenance starting or ending.')
    .addStringOption(o => o.setName('status').setDescription('Maintenance state').setRequired(true)
      .addChoices({ name: 'Start maintenance', value: 'start' }, { name: 'Maintenance completed', value: 'complete' }))
    .addStringOption(o => o.setName('details').setDescription('Reason or status update').setRequired(true).setMaxLength(2500))
    .addStringOption(o => o.setName('eta').setDescription('Optional estimated return time').setRequired(false).setMaxLength(120))
    .addChannelOption(o => addTextChannel(o.setName('channel').setDescription('Target channel')))),
  ownerCommand(new SlashCommandBuilder().setName('poll').setDescription('Create a two-option community poll.')
    .addStringOption(o => o.setName('question').setDescription('Poll question').setRequired(true).setMaxLength(240))
    .addStringOption(o => o.setName('option-one').setDescription('First option').setRequired(true).setMaxLength(80))
    .addStringOption(o => o.setName('option-two').setDescription('Second option').setRequired(true).setMaxLength(80))
    .addChannelOption(o => addTextChannel(o.setName('channel').setDescription('Target channel')))),
  ownerCommand(new SlashCommandBuilder().setName('serverstats').setDescription('Show private server and bot statistics.')),
  ownerCommand(new SlashCommandBuilder().setName('setstatus').setDescription('Change the bot activity shown in Discord.')
    .addStringOption(o => o.setName('text').setDescription('Activity text').setRequired(true).setMaxLength(100))
    .addStringOption(o => o.setName('type').setDescription('Activity type').setRequired(true)
      .addChoices({ name: 'Playing', value: 'playing' }, { name: 'Watching', value: 'watching' }, { name: 'Listening', value: 'listening' }, { name: 'Competing', value: 'competing' })))
];
module.exports = { commands };
