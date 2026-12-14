// Laying rows of known height on the pages of a FlowBook. No React, testable.

export interface FlowRow {
  key: string;
  group: string;
  height: number;
}
export interface FlowPage {
  blocks: { group: string; keys: string[] }[];
  /** Headings and rows, px. */
  height: number;
}

/**
 * A group begins on a fresh page, unless all of it still fits on the open one (short months
 * share a page). A row taller than the page still gets a page of its own.
 */
export function layPages(rows: FlowRow[], o: { room: number; head: number; gap: number }): FlowPage[] {
  const pages: FlowPage[] = [];
  let at = 0;
  while (at < rows.length) {
    const { group } = rows[at];
    let end = at;
    let whole = o.head;
    while (end < rows.length && rows[end].group === group) whole += rows[end++].height + o.gap;
    const open = pages[pages.length - 1];
    if (open && open.height + whole <= o.room) {
      open.blocks.push({ group, keys: rows.slice(at, end).map((r) => r.key) });
      open.height += whole;
    } else {
      let page: FlowPage | null = null;
      for (const r of rows.slice(at, end)) {
        const need = r.height + o.gap;
        if (!page || page.height + need > o.room) {
          page = { blocks: [{ group, keys: [] }], height: o.head };
          pages.push(page);
        }
        page.blocks[0].keys.push(r.key);
        page.height += need;
      }
    }
    at = end;
  }
  return pages;
}

export const pageKeys = (p: FlowPage): string[] => p.blocks.flatMap((b) => b.keys);
