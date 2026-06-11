import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { AppError, ConflictError, ValidationError } from "../shared/errors";
import { isPrismaUniqueViolation } from "../shared/prisma-errors";
import { deleteUploadedFile } from "./upload";

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ message: `Rota não encontrada: ${req.method} ${req.path}` });
}

// Middleware central de erros: converte erros de domínio e validação em JSON.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function multerErrorMessage(err: multer.MulterError): string {
  switch (err.code) {
    case "LIMIT_FILE_SIZE":
      return "Arquivo excede o tamanho máximo permitido";
    case "LIMIT_UNEXPECTED_FILE":
      return "Campo de upload inválido";
    default:
      return "Falha no upload do arquivo";
  }
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  deleteUploadedFile(req.file);

  if (err instanceof multer.MulterError) {
    const message = multerErrorMessage(err);
    res.status(new ValidationError(message).statusCode).json({ message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(422).json({
      message: "Dados inválidos",
      details: err.flatten(),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      ...(err.code !== undefined ? { code: err.code } : {}),
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }

  if (isPrismaUniqueViolation(err)) {
    const target = err.meta?.target;
    const fields = Array.isArray(target) ? target : [];
    const message =
      fields.includes("cpf")
        ? "CPF já cadastrado"
        : fields.includes("email")
          ? "E-mail já cadastrado"
          : new ConflictError().message;

    res.status(409).json({ message });
    return;
  }

  // eslint-disable-next-line no-console
  console.error("Erro não tratado:", err);
  res.status(500).json({ message: "Erro interno do servidor" });
}
