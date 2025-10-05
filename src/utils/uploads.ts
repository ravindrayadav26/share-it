import multer from "multer";
import path from "node:path";
import { existsSync } from "node:fs";

export const createUploadMiddleware = (sharedDirectory: string) => {
  const storage = multer.diskStorage({
    destination: (_, __, cb) => {
      cb(null, sharedDirectory);
    },
    filename: (_, file, cb) => {
      const filePath = path.join(sharedDirectory, file.originalname);
      if (existsSync(filePath)) {
        const fileExtension = path.extname(file.originalname);
        const baseName = path.basename(file.originalname, fileExtension);
        const newFileName = `${baseName}-copy-${Date.now()}${fileExtension}`;
        cb(null, newFileName);
      } else {
        cb(null, file.originalname);
      }
    },
  });

  return multer({ storage: storage });
};
