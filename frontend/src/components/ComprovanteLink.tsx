import { useState } from "react";
import { fetchWithAuth } from "../api/client";

interface ComprovanteLinkProps {
  filename: string;
}

export default function ComprovanteLink({ filename }: ComprovanteLinkProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetchWithAuth(`/uploads/${filename}`);
      if (!response.ok) {
        throw new Error("Não foi possível abrir o comprovante");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao abrir comprovante");
    } finally {
      setLoading(false);
    }
  }

  return (
    <span>
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="text-sm text-blue-600 hover:underline disabled:text-gray-400"
      >
        {loading ? "Abrindo..." : "Ver comprovante"}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </span>
  );
}
