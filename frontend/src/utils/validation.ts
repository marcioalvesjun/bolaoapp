export function validateCampaignDates(dtInicio: string, dtFim: string): string | null {
  if (!dtInicio || !dtFim) {
    return null;
  }

  const inicio = new Date(dtInicio);
  const fim = new Date(dtFim);

  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) {
    return "Datas inválidas";
  }

  if (fim < inicio) {
    return "Data fim deve ser maior ou igual à data início";
  }

  return null;
}

export function toDateInputValue(isoDate: string): string {
  return isoDate.slice(0, 10);
}

export function toApiDate(dateInput: string): string {
  return new Date(`${dateInput}T00:00:00`).toISOString();
}
