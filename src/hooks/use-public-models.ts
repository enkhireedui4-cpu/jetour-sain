"use client";

import { useEffect, useState } from "react";

export type PublicModel = { id: string; name: string; heroImage: string; status: string };

let request: Promise<PublicModel[]> | null = null;

function loadPublicModels() {
  request ??= fetch("/api/public/models")
    .then((response) => response.json())
    .then((data) => {
      if (!data?.ok) throw new Error("Public models unavailable");
      return data.models as PublicModel[];
    })
    .catch((error) => {
      request = null;
      throw error;
    });
  return request;
}

export function usePublicModels(): PublicModel[] {
  const [models, setModels] = useState<PublicModel[]>([]);

  useEffect(() => {
    let mounted = true;
    loadPublicModels()
      .then((loaded) => {
        if (mounted) setModels(loaded);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return models;
}
