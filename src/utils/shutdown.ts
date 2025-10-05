import { Server } from "node:http";
import { Socket } from "node:net";
import chalk from "chalk";

const trackConnections = (server: Server): Set<Socket> => {
  const activeSockets = new Set<Socket>();
  server.on("connection", (socket) => {
    activeSockets.add(socket);
    socket.on("close", () => {
      activeSockets.delete(socket);
    });
  });
  return activeSockets;
};

const setupGracefulShutdown = (
  server: Server,
  activeSockets: Set<Socket>,
): void => {
  const gracefullyShutdown = () => {
    console.log(chalk.yellow("\n👋 Shutting down server gracefully..."));

    for (const socket of activeSockets) {
      socket.destroy();
    }
    activeSockets.clear();

    server.close(() => {
      console.log(chalk.green("✅ Server has been closed. Goodbye!"));
      process.exit(0);
    });
  };

  process.on("SIGINT", gracefullyShutdown);
  process.on("SIGTERM", gracefullyShutdown);
};

export const initializeShutdownLogic = (server: Server): void => {
  const activeSockets = trackConnections(server);
  setupGracefulShutdown(server, activeSockets);
};
