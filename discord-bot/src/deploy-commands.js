require("dotenv").config();
const { REST, Routes } = require("discord.js");
const { commands } = require("./commands");

const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);

const body = commands.map((c) => c.toJSON());

(async () => {
  try {
    console.log(`Deploying ${body.length} slash commands...`);

    if (process.env.DISCORD_GUILD_ID) {
      // Guild-scoped (instant, good for dev)
      await rest.put(
        Routes.applicationGuildCommands(
          process.env.DISCORD_CLIENT_ID,
          process.env.DISCORD_GUILD_ID
        ),
        { body }
      );
      console.log(`Deployed to guild ${process.env.DISCORD_GUILD_ID}`);
    } else {
      // Global (takes up to 1 hour to propagate)
      await rest.put(Routes.applicationCommands(process.env.DISCORD_CLIENT_ID), {
        body,
      });
      console.log("Deployed globally (may take up to 1 hour to appear)");
    }
  } catch (err) {
    console.error("Failed to deploy commands:", err);
    process.exit(1);
  }
})();
