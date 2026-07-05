import type { CheerioAPI } from "cheerio";

export interface JsonLdData {
  /** Every top-level node, with @graph arrays flattened in. */
  nodes: Record<string, unknown>[];
  blocks: number;
  parseErrors: number;
}

function typesOf(node: Record<string, unknown>): string[] {
  const t = node["@type"];
  if (typeof t === "string") return [t];
  if (Array.isArray(t)) return t.filter((x): x is string => typeof x === "string");
  return [];
}

export function extractJsonLd($: CheerioAPI): JsonLdData {
  const nodes: Record<string, unknown>[] = [];
  let blocks = 0;
  let parseErrors = 0;

  $('script[type="application/ld+json"]').each((_, el) => {
    blocks++;
    const raw = $(el).text();
    try {
      const parsed: unknown = JSON.parse(raw);
      for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          nodes.push(obj);
          const graph = obj["@graph"];
          if (Array.isArray(graph)) {
            for (const g of graph) {
              if (g && typeof g === "object") nodes.push(g as Record<string, unknown>);
            }
          }
        }
      }
    } catch {
      parseErrors++;
    }
  });

  return { nodes, blocks, parseErrors };
}

export function findByType(data: JsonLdData, ...types: string[]): Record<string, unknown>[] {
  const wanted = types.map((t) => t.toLowerCase());
  return data.nodes.filter((n) => typesOf(n).some((t) => wanted.includes(t.toLowerCase())));
}

export function nodeTypes(node: Record<string, unknown>): string[] {
  return typesOf(node);
}
