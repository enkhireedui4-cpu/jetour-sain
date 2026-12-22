type Entry = [path: string, width?: number, height?: number];

const files = new Map(
  (JSON.parse(process.env.PUBLIC_FILES ?? "[]") as Entry[])
    .map(([path, width, height]) => [path, width && height ? { width, height } : null]),
);

export const hasPublicFile = (path: string) => files.has(path);
export const publicImageSize = (path: string) => files.get(path) ?? null;
