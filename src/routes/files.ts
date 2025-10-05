import { Router } from "express";
import { lookup } from "mime-types";
import path from "node:path";
import { readdir, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { createUploadMiddleware } from "../utils/uploads.js";

export const createFileRouter = (sharedDirectory: string): Router => {
  const router = Router();
  const upload = createUploadMiddleware(sharedDirectory);

  router.post("/upload", upload.array("files"), (req, res) => {
    if (!req.files || (Array.isArray(req.files) && req.files.length === 0)) {
      return res
        .status(400)
        .json({ success: false, message: "No files uploaded" });
    }
    console.log(
      `${(req.files as Express.Multer.File[]).length} files received.`,
    );
    res
      .status(200)
      .json({ success: true, message: "Files uploaded successfully" });
  });

  router.get(/^\/files/, async (req, res) => {
    const subPath = req.path.replace(/^\/files/, "") || "/";
    const currentDirectory = path.join(sharedDirectory, subPath);

    try {
      const dirEntries = await readdir(currentDirectory, {
        withFileTypes: true,
      });

      const items = dirEntries.map((entry) => ({
        name: entry.name,
        type: entry.isDirectory() ? "directory" : "file",
      }));

      items.sort((a, b) => {
        if (a.type === "directory" && b.type !== "directory") {
          return -1;
        }
        if (b.type === "directory" && a.type !== "directory") {
          return 1;
        }
        return a.name.localeCompare(b.name);
      });

      res.json({
        directoryName: path.basename(currentDirectory),
        items: items,
        currentPath: subPath,
      });
    } catch (error) {
      console.error("Error reading directory:", error);
      res.status(500).json({ error: "Failed to read directory." });
    }
  });

  router.get(/^\/view/, async (req, res) => {
    const subPath = decodeURIComponent(req.path.replace(/^\/view/, "") || "/");
    const fullPath = path.join(sharedDirectory, subPath);

    try {
      const stats = await stat(fullPath);
      const fileSize = stats.size;
      const mimeType = lookup(fullPath) || "application/octet-stream";

      const range = req.headers.range;

      if (range) {
        const parts = range.replace(/bytes=/, "").split("-");
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunksize = end - start + 1;

        const stream = createReadStream(fullPath, { start, end });

        res.writeHead(206, {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": chunksize,
          "Content-Type": mimeType,
        });

        stream.pipe(res);
      } else {
        res.writeHead(200, {
          "Content-Length": fileSize,
          "Content-Type": mimeType,
          "Accept-Ranges": "bytes",
        });
        createReadStream(fullPath).pipe(res);
      }
    } catch (error) {
      console.error(`Error streaming file for view: ${fullPath}`, error);
      if (!res.headersSent) {
        res.status(404).send("File not found");
      }
    }
  });

  router.get(/^\/download/, async (req, res) => {
    const subPath = decodeURIComponent(
      req.path.replace(/^\/download/, "") || "/",
    );
    const fullPath = path.join(sharedDirectory, subPath);

    try {
      const stats = await stat(fullPath);

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${path.basename(fullPath)}"`,
      );
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("Content-Length", stats.size);

      const stream = createReadStream(fullPath);
      stream.pipe(res);
    } catch (error) {
      console.error(`Error streaming file for download: ${fullPath}`, error);
      if (!res.headersSent) {
        res.status(404).send("File not found");
      }
    }
  });

  return router;
};
