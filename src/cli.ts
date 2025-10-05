#!/usr/bin/env node
import { Command } from "commander";
import path from "node:path";
import { startServer } from "./server.js";

const program = new Command();

program
  .name("share-it")
  .version("1.0.0")
  .description("A simple CLI tool to share files over your local network.")
  .argument("[directory]", "The directory to serve", ".")
  .option("-p, --port <number>", "The port to run the server on", "8520")
  .action((directory, options) => {
    const targetDirectory = path.resolve(process.cwd(), directory);
    const port = parseInt(options.port, 10);

    if (isNaN(port)) {
      console.error("❌ Error: Invalid port number provided.");
      process.exit(1);
    }
    startServer(port, targetDirectory);
  });

program.parse(process.argv);
