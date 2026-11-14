import { parse } from '@wordpress/block-serialization-default-parser';
import { visibleText, type WpItem } from './wp';

export interface BlockNode {
  name: string;
  attrs: Record<string, unknown>;
  inner: BlockNode[];
}

export interface ItemSnapshot {
  id: number;
  type: string;
  slug: string;
  status: string;
  title: string;
  blocks: BlockNode[];
  text: string;
  meta: Record<string, unknown>;
}

export interface ContentSnapshot {
  createdAt: string;
  baseURL: string;
  items: Record<string, ItemSnapshot>; // keyed by "type:id"
}

export interface Issue {
  key: string;
  label: string;
  kind:
    | 'missing'
    | 'status'
    | 'title'
    | 'slug'
    | 'blocks'
    | 'meta'
    | 'text'
    | 'unrendered-shortcode';
  detail: string;
}

/** Block tree from raw post content. Whitespace-only freeform chunks between blocks are dropped. */
export function blockTree(raw: string): BlockNode[] {
  const walk = (blocks: ReturnType<typeof parse>): BlockNode[] =>
    blocks
      .filter((b) => b.blockName !== null || b.innerHTML.trim() !== '')
      .map((b) => ({
        name: b.blockName ?? 'core/freeform',
        attrs: b.attrs ?? {},
        inner: walk(b.innerBlocks),
      }));
  return walk(parse(raw ?? ''));
}

export function snapshotItem(item: WpItem, metaKeys: string[]): ItemSnapshot {
  const meta: Record<string, unknown> = {};
  for (const key of metaKeys) {
    if (item.meta && key in item.meta) meta[key] = item.meta[key];
  }
  return {
    id: item.id,
    type: item.type,
    slug: item.slug,
    status: item.status,
    title: item.title.raw ?? item.title.rendered,
    blocks: blockTree(item.content.raw ?? ''),
    text: visibleText(item.content.rendered),
    meta,
  };
}

const SHORTCODE = /\[\/?[a-z][a-z0-9_-]*(\s[^\]]*)?\]/gi;

/**
 * Compare a fresh snapshot against the baseline. New items are fine; anything
 * that existed before and changed or vanished is reported.
 */
export function diffSnapshots(before: ContentSnapshot, after: ContentSnapshot): Issue[] {
  const issues: Issue[] = [];
  for (const [key, a] of Object.entries(before.items)) {
    const b = after.items[key];
    const label = `${a.type} #${a.id} "${a.title}"`;
    const add = (kind: Issue['kind'], detail: string) => issues.push({ key, label, kind, detail });

    if (!b) {
      add('missing', 'Item no longer exists (deleted, trashed, or no longer returned by the REST API).');
      continue;
    }
    if (a.status !== b.status) add('status', `Status changed: ${a.status} -> ${b.status}`);
    if (a.title !== b.title) add('title', `Title changed: "${a.title}" -> "${b.title}"`);
    if (a.slug !== b.slug) add('slug', `Slug changed: ${a.slug} -> ${b.slug} (old URLs may 404)`);

    const blockChange = describeBlockChange(a.blocks, b.blocks);
    if (blockChange) add('blocks', blockChange);

    for (const [mk, mv] of Object.entries(a.meta)) {
      if (!(mk in b.meta)) add('meta', `Meta "${mk}" is no longer exposed (was ${fmt(mv)})`);
      else if (isEmpty(b.meta[mk]) && !isEmpty(mv)) {
        add('meta', `Meta "${mk}" was emptied (data loss): was ${fmt(mv)}`);
      } else if (JSON.stringify(mv) !== JSON.stringify(b.meta[mk])) {
        add('meta', `Meta "${mk}" changed: ${fmt(mv)} -> ${fmt(b.meta[mk])}`);
      }
    }

    if (a.text !== b.text) add('text', describeTextChange(a.text, b.text));

    const newShortcodes = (b.text.match(SHORTCODE) ?? []).filter((s) => !a.text.includes(s));
    if (newShortcodes.length) {
      add(
        'unrendered-shortcode',
        `Raw shortcode now visible to visitors: ${[...new Set(newShortcodes)].join(', ')} (its plugin may be inactive or renamed it)`,
      );
    }
  }
  return issues;
}

function describeBlockChange(a: BlockNode[], b: BlockNode[]): string | null {
  const flat = (nodes: BlockNode[], path = ''): string[] =>
    nodes.flatMap((n, i) => {
      const here = `${path}${i}:${n.name}`;
      return [`${here} ${JSON.stringify(n.attrs)}`, ...flat(n.inner, `${here} > `)];
    });
  const fa = flat(a);
  const fb = flat(b);
  if (fa.join('\n') === fb.join('\n')) return null;
  const removed = fa.filter((x) => !fb.includes(x));
  const added = fb.filter((x) => !fa.includes(x));
  const lines = [
    `Saved block markup changed (${fa.length} -> ${fb.length} blocks).`,
    ...removed.slice(0, 5).map((x) => `  - ${x}`),
    ...added.slice(0, 5).map((x) => `  + ${x}`),
  ];
  return lines.join('\n');
}

function describeTextChange(a: string, b: string): string {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const start = Math.max(0, i - 40);
  return [
    `Rendered text changed at character ${i}:`,
    `  before: ...${a.slice(start, i + 80)}...`,
    `  after:  ...${b.slice(start, i + 80)}...`,
  ].join('\n');
}

function isEmpty(v: unknown): boolean {
  return v === '' || v === null || v === undefined || (Array.isArray(v) && v.length === 0);
}

function fmt(v: unknown): string {
  const s = JSON.stringify(v);
  return s.length > 80 ? `${s.slice(0, 77)}...` : s;
}

export function formatReport(issues: Issue[]): string {
  if (!issues.length) return 'No content changes against the baseline.';
  const byItem = new Map<string, Issue[]>();
  for (const i of issues) byItem.set(i.label, [...(byItem.get(i.label) ?? []), i]);
  const parts = [`${issues.length} change(s) in ${byItem.size} item(s) since the baseline:`, ''];
  for (const [label, list] of byItem) {
    parts.push(label);
    for (const i of list) parts.push(`  [${i.kind}] ${i.detail.replace(/\n/g, '\n    ')}`);
    parts.push('');
  }
  return parts.join('\n');
}
