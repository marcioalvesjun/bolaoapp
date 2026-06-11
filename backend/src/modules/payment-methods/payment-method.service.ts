import type { MeioPagamento } from "@prisma/client";
import { NotFoundError } from "../../shared/errors";
import type { CreatePaymentMethodDto } from "./payment-method.dto";
import type { IPaymentMethodRepository } from "./payment-method.repository";

export class PaymentMethodService {
  constructor(private readonly repository: IPaymentMethodRepository) {}

  list(): Promise<MeioPagamento[]> {
    return this.repository.findAll();
  }

  create(dto: CreatePaymentMethodDto): Promise<MeioPagamento> {
    return this.repository.create({
      descricao: dto.descricao,
      comprovanteObrigatorio: dto.comprovanteObrigatorio,
    });
  }

  async getById(id: number): Promise<MeioPagamento> {
    const method = await this.repository.findById(id);
    if (!method) {
      throw new NotFoundError("Meio de pagamento não encontrado");
    }

    return method;
  }
}
