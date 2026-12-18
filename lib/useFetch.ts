"use client";
import { useEffect, useState } from "react";

interface Result<T> {
  url: string | null;
  data: T | null;
  error: string | null;
}

/**
 * Lee una respuesta como JSON. Si el servidor devuelve texto (por ejemplo, la página de error de Vercel
 * cuando una función tarda demasiado), da un mensaje claro en lugar del error de formato.
 */
export async function readJson<T>(r: Response): Promise<T> {
  const text = await r.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(
      r.status === 504 || /timed out|timeout|An error occurred/i.test(text)
        ? "El servidor ha tardado demasiado en responder. Se vuelve a intentar solo en unos segundos."
        : `El servidor ha devuelto un error (${r.status}). Vuelve a intentarlo en un minuto.`,
    );
  }
  if (!r.ok) throw new Error((body as { error?: string })?.error ?? `Error ${r.status}`);
  return body as T;
}

/** Carga JSON de una URL. `refreshMs` vuelve a pedirlo periódicamente; si falla, reintenta una vez a los 15 s. */
export function useFetch<T>(url: string | null, refreshMs = 0) {
  const [res, setRes] = useState<Result<T>>({ url: null, data: null, error: null });
  useEffect(() => {
    if (!url) return;
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | null = null;
    const load = (canRetry: boolean) =>
      fetch(url)
        .then((r) => readJson<T>(r))
        .then((data) => alive && setRes({ url, data, error: null }))
        .catch((e: Error) => {
          if (!alive) return;
          setRes((prev) => ({ url, data: prev.url === url ? prev.data : null, error: e.message }));
          if (canRetry) retry = setTimeout(() => load(false), 15_000);
        });
    load(true);
    const timer = refreshMs ? setInterval(() => load(false), refreshMs) : null;
    return () => {
      alive = false;
      if (timer) clearInterval(timer);
      if (retry) clearTimeout(retry);
    };
  }, [url, refreshMs]);
  const fresh = res.url === url;
  return { data: fresh ? res.data : null, error: fresh ? res.error : null, loading: !!url && !fresh };
}
