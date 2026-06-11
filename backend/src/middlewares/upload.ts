import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { env } from "../config/env";
import { ValidationError } from "../shared/errors";

const uploadPath = path.resolve(process.cwd(), env.uploadDir);

if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadPath);
  },
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${unique}${ext}`);
  },
});

function imageFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
): void {
  if (!file.mimetype.startsWith("image/")) {
    cb(new ValidationError("Apenas arquivos de imagem são permitidos"));
    return;
  }

  cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export function deleteUploadedFile(file: Express.Multer.File | undefined): void {
  if (!file?.path) {
    return;
  }

  fs.unlink(file.path, () => {});
}
