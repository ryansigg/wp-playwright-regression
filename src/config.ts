/**
 * Types for regression.config.ts. Everything a site needs to change lives in
 * that one file; the specs in tests/ read it and never need editing.
 */

export interface PageCheck {
  /** Label used in test names and reports. */
  name: string;
  /** Path relative to WP_BASE_URL, for example "/about/". */
  path: string;
  /** Expected HTTP status for the document. Defaults to "anything below 400". */
  expectStatus?: number;
  /** CSS selectors that must be visible on the page. */
  selectors?: string[];
  /** Text that must appear somewhere in the page body. */
  text?: string[];
  /** Compare a full-page screenshot against a stored snapshot. Off by default. */
  visual?: boolean;
  /** Skip the accessibility scan for this page. */
  skipA11y?: boolean;
}

export interface RegressionConfig {
  pages: PageCheck[];

  ignore?: {
    /** Console errors matching any of these are not treated as failures. */
    consoleErrors?: RegExp[];
    /** Request URLs matching any of these may fail (4xx, 5xx or network error). */
    failedRequests?: RegExp[];
  };

  a11y?: {
    /** axe-core rule tags to run. */
    tags?: string[];
    /** Only violations with these impacts fail the test. Others are attached to the report. */
    failOn?: Array<'minor' | 'moderate' | 'serious' | 'critical'>;
    /** axe rule ids to turn off, for known issues you have accepted. */
    disableRules?: string[];
    /** CSS selectors to leave out of the scan, such as third-party embeds. */
    exclude?: string[];
  };

  editor?: {
    /** REST bases of the post types to open in the block editor. */
    postTypes?: string[];
    /** Upper bound per post type, so large sites stay fast. */
    limit?: number;
  };

  integrity?: {
    /** REST bases to snapshot, for example "pages", "posts" or a custom type's rest_base. */
    postTypes?: string[];
    /** Post meta keys to snapshot. They must be registered with show_in_rest. */
    metaKeys?: string[];
    /** Where the baseline snapshot is written and read. */
    baselineFile?: string;
  };
}

export function defineConfig(config: RegressionConfig): RegressionConfig {
  return config;
}
