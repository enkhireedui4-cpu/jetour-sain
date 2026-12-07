export const cheryHeroModels = {
  "tiggo-8": "Tiggo 8",
  "tiggo-7": "Tiggo 7",
  "tiggo-4": "Tiggo 4",
  "tiggo-2": "Tiggo 2",
} as const;

export const bundledCheryHeroKeys = Object.keys(cheryHeroModels).map(model => "hero-" + model);
export const maxCheryHeroSlides = 8;
export const maxHeroVideoBytes = 4 * 1024 * 1024;
export const cheryHeroVideoSite = "chery-hero-video";
const uuid = "[a-f\\d]{8}(?:-[a-f\\d]{4}){3}-[a-f\\d]{12}";
const videoPath = new RegExp("^(?:https://jetour\\.mn)?/cms-video/(" + uuid + ")\\.mp4$", "i");
const customKey = new RegExp("^hero-" + uuid + "$");

export function workspaceHeroKey(key: string) {
  return bundledCheryHeroKeys.includes(key) || customKey.test(key);
}

export function workspaceHeroVideoId(value: string | null | undefined) {
  return value ? videoPath.exec(value)?.[1]?.toLowerCase() : undefined;
}

export function workspaceHeroVideoPath(id: string) {
  return "/cms-video/" + id + ".mp4";
}
