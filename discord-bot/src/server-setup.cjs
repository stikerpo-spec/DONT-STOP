'use strict';

const { ChannelType, PermissionFlagsBits } = require('discord.js');

const SERVER_LAYOUT = [
  {
    category: 'START HERE',
    channels: [
      { name: 'welcome', topic: 'Welcome to the official DONT STOP community.', readOnly: true },
      { name: 'rules', topic: 'Community rules and expectations.', readOnly: true },
      { name: 'announcements', topic: 'Official news and important community announcements.', readOnly: true }
    ]
  },
  {
    category: 'GAME UPDATES',
    channels: [
      { name: 'changelog', topic: 'Official game updates, version notes, and downloads.', readOnly: true },
      { name: 'sneak-peeks', topic: 'Previews, teasers, and upcoming features.', readOnly: true },
      { name: 'maintenance', topic: 'Maintenance notices and service status updates.', readOnly: true },
      { name: 'roadmap', topic: 'Planned features and development progress.', readOnly: true },
      { name: 'known-issues', topic: 'Known problems and the latest status of fixes.', readOnly: true }
    ]
  },
  {
    category: 'COMMUNITY',
    channels: [
      { name: 'general', topic: 'Chat with other DONT STOP players.' },
      { name: 'screenshots-and-clips', topic: 'Share your best moments, screenshots, and clips.' },
      { name: 'suggestions', topic: 'Share constructive ideas to improve the game.' },
      { name: 'polls', topic: 'Community polls and votes.' }
    ]
  },
  {
    category: 'SUPPORT',
    channels: [
      { name: 'help-and-support', topic: 'Ask questions and get help from the community.' },
      { name: 'bug-reports', topic: 'Report bugs with steps to reproduce them.' }
    ]
  }
];

async function ensureServerSetup(guild, botUser) {
  if (!guild || !botUser) throw new Error('This command can only be used inside a server.');
  const botMember = guild.members.me || await guild.members.fetch(botUser.id);
  if (!botMember.permissions.has(PermissionFlagsBits.ManageChannels)) {
    throw new Error('I need the Manage Channels permission to create the server layout. No existing channels will be deleted.');
  }

  await guild.channels.fetch();
  let categoriesCreated = 0;
  let channelsCreated = 0;
  let channelsAlreadyPresent = 0;
  const errors = [];

  for (const section of SERVER_LAYOUT) {
    let category = guild.channels.cache.find(channel =>
      channel.type === ChannelType.GuildCategory && channel.name === section.category
    );

    if (!category) {
      try {
        category = await guild.channels.create({
          name: section.category,
          type: ChannelType.GuildCategory
        });
        categoriesCreated += 1;
      } catch (error) {
        errors.push(`Could not create category "${section.category}": ${error.message}`);
        continue;
      }
    }

    for (const definition of section.channels) {
      const existing = guild.channels.cache.find(channel =>
        channel.type === ChannelType.GuildText && channel.name === definition.name
      );
      if (existing) {
        channelsAlreadyPresent += 1;
        continue;
      }

      const permissionOverwrites = definition.readOnly
        ? [
            {
              id: guild.roles.everyone.id,
              allow: [PermissionFlagsBits.ViewChannel],
              deny: [PermissionFlagsBits.SendMessages]
            },
            {
              id: botUser.id,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.EmbedLinks,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.AddReactions
              ]
            }
          ]
        : undefined;

      try {
        await guild.channels.create({
          name: definition.name,
          type: ChannelType.GuildText,
          parent: category.id,
          topic: definition.topic,
          ...(permissionOverwrites ? { permissionOverwrites } : {})
        });
        channelsCreated += 1;
      } catch (error) {
        errors.push(`Could not create #${definition.name}: ${error.message}`);
      }
    }
  }

  return { categoriesCreated, channelsCreated, channelsAlreadyPresent, errors };
}

module.exports = { SERVER_LAYOUT, ensureServerSetup };
