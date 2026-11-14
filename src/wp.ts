import type { APIRequestContext, Page } from '@playwright/test';

export interface WpItem {
  id: number;
  type: string;
  slug: string;
  status: string;
  link: string;
  title: { raw?: string; rendered: string };
  content: { raw?: string; rendered: string };
  meta?: Record<string, unknown>;
}

/**
 * Get a REST nonce for the logged-in session. admin-ajax's rest-nonce action
 * returns one for any logged-in user, so no application password is needed.
 */
export async function getRestNonce(page: Page): Promise<string> {
  const res = await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce');
  const nonce = (await res.text()).trim();
  if (!res.ok() || !/^[a-f0-9]{10}$/.test(nonce)) {
    throw new Error(
      `Could not get a REST nonce (HTTP ${res.status()}). Check WP_USERNAME and WP_PASSWORD, and that the auth setup ran.`,
    );
  }
  return nonce;
}

/**
 * Fetch every item of a post type in edit context (raw content and registered meta),
 * following pagination. Drafts and private items are included.
 */
export async function fetchAll(
  request: APIRequestContext,
  restBase: string,
  nonce: string,
  limit = Infinity,
): Promise<WpItem[]> {
  const items: WpItem[] = [];
  for (let pageNo = 1; items.length < limit; pageNo++) {
    const res = await request.get(restApiUrl(`wp/v2/${restBase}`), {
      headers: { 'X-WP-Nonce': nonce },
      params: {
        context: 'edit',
        per_page: 100,
        page: pageNo,
        status: 'publish,draft,pending,private,future',
        orderby: 'id',
        order: 'asc',
      },
    });
    if (res.status() === 400 && pageNo > 1) break; // past the last page
    if (!res.ok()) {
      throw new Error(`GET ${restBase} page ${pageNo} failed: HTTP ${res.status()} ${await res.text()}`);
    }
    const batch = (await res.json()) as WpItem[];
    items.push(...batch);
    const totalPages = Number(res.headers()['x-wp-totalpages'] ?? 1);
    if (pageNo >= totalPages || batch.length === 0) break;
  }
  return items.slice(0, limit);
}

/**
 * Build a REST URL that works with or without pretty permalinks.
 */
export function restApiUrl(route: string): string {
  return `/?rest_route=/${route.replace(/^\//, '')}`;
}

/** Strip tags, decode common entities and collapse whitespace, for comparing what visitors read. */
export function visibleText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;|&#8220;|&#8221;/g, '"')
    .replace(/&#039;|&#8217;|&#8216;/g, "'")
    .replace(/&#8211;|&#8212;/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}
