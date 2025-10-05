import express, { Express } from "express";
import qrcode from "qrcode-terminal";
import chalk from "chalk";
import boxen from "boxen";
import http from "node:http";
import path from "node:path";
import { getNetworkAddress } from "./utils/network.js";
import { initializeShutdownLogic } from "./utils/shutdown.js";
import { createFileRouter } from "./routes/files.js";

const app: Express = express();
const server = http.createServer(app);

initializeShutdownLogic(server);

app.use((req, res, next) => {
  const startTime = Date.now();
  res.on("finish", () => {
    const elapsedTime = Date.now() - startTime;
    const status = res.statusCode;

    const statusColor =
      status >= 500
        ? chalk.red
        : status >= 400
          ? chalk.yellow
          : status >= 300
            ? chalk.cyan
            : chalk.green;

    console.log(
      `${chalk.bold(req.method)} ${req.originalUrl} - ${statusColor(status)} [${elapsedTime}ms]`,
    );
  });
  next();
});

app.get("/favicon.ico", (_, res) => res.status(204).send());

export const startServer = (port: number, targetDirectory: string): void => {
  const publicPath = path.resolve(
    path.dirname(new URL(import.meta.url).pathname),
    "..",
    "public",
  );

  app.use(express.static(publicPath));

  const fileApiRouter = createFileRouter(targetDirectory);
  app.use("/api", fileApiRouter);

  app.get(/(.*)/, (_, res) => {
    res.sendFile(path.join(publicPath, "index.html"));
  });

  server.listen(port, () => {
    const networkAddress = getNetworkAddress();
    const localUrl = `http://localhost:${port}`;
    const networkUrl = networkAddress
      ? `http://${networkAddress}:${port}`
      : null;

    let output = chalk.green.bold("🚀 share-it is running!");
    output += `\n\n${chalk.bold("Serving:")} ${chalk.dim(targetDirectory)}`;
    output += `\n\n${chalk.bold("Access URLs:")}`;
    output += `\n  ${chalk.bold("Local:")}   ${chalk.cyan(localUrl)}`;
    if (networkUrl) {
      output += `\n  ${chalk.bold("Network:")} ${chalk.cyan(networkUrl)}`;
    }

    console.log(
      boxen(output, {
        padding: 1,
        margin: 1,
        borderStyle: "round",
        borderColor: "green",
        title: "Server Ready",
        titleAlignment: "center",
      }),
    );

    if (networkUrl) {
      console.log("✔ Scan the QR code below with your phone to connect:");
      qrcode.generate(networkUrl, { small: true }, (code) => {
        const indentedCode = code
          .split("\n")
          .map((line) => "  " + line)
          .join("\n");
        console.log(indentedCode);
      });
    } else {
      console.log("  - Network: Could not determine network address.");
    }
  });

  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(`❌ Error: Port ${port} is already in use.`);
      console.error("Please try a different port using the --port option.");
    } else {
      console.error(`❌ Server Error: ${error.message}`);
    }
    process.exit(1);
  });
};
