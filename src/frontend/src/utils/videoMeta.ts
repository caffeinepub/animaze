/**
 * Metadata encoding for video descriptions.
 *
 * Format:
 *   SEASON:1
 *   SUBTITLE:https://...
 *   ---
 *   Actual description text
 *
 * All metadata lines are optional. Everything after `---` is the real description.
 * If no `---` separator exists, the entire string is treated as the description.
 */

export interface VideoMeta {
  season: number;
  subtitleUrl: string | null;
  description: string;
}

export function parseVideoMeta(raw: string): VideoMeta {
  const sepIndex = raw.indexOf("\n---\n");
  if (sepIndex === -1) {
    // No metadata block — legacy or plain description
    return { season: 1, subtitleUrl: null, description: raw };
  }

  const metaBlock = raw.slice(0, sepIndex);
  const description = raw.slice(sepIndex + 5); // skip "\n---\n"

  let season = 1;
  let subtitleUrl: string | null = null;

  for (const line of metaBlock.split("\n")) {
    if (line.startsWith("SEASON:")) {
      const val = Number.parseInt(line.slice(7), 10);
      if (!Number.isNaN(val) && val > 0) season = val;
    } else if (line.startsWith("SUBTITLE:")) {
      const url = line.slice(9).trim();
      if (url) subtitleUrl = url;
    }
  }

  return { season, subtitleUrl, description };
}

export function encodeVideoMeta(
  season: number,
  subtitleUrl: string | null,
  description: string,
): string {
  const lines: string[] = [];
  lines.push(`SEASON:${season}`);
  if (subtitleUrl) lines.push(`SUBTITLE:${subtitleUrl}`);
  return `${lines.join("\n")}\n---\n${description}`;
}
