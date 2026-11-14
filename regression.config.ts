import { defineConfig } from './src/config';

/**
 * The only file you need to edit for your own site.
 * These defaults match the demo site in demo/ (see the README).
 */
export default defineConfig({
  pages: [
    { name: 'Home', path: '/', selectors: ['header', 'main', 'footer'], text: ['Welcome to Regression Demo'] },
    { name: 'About', path: '/about/', text: ['Our team', 'Book a call'] },
    { name: 'Contact', path: '/contact/', text: ['Get in touch'] },
    { name: 'Blog', path: '/blog/', selectors: ['main'] },
    { name: 'Single post', path: '/spring-schedule/', text: ['Spring schedule'] },
    { name: 'Not found', path: '/this-page-does-not-exist/', expectStatus: 404, skipA11y: true },
  ],

  ignore: {
    consoleErrors: [],
    failedRequests: [/\/favicon\.ico$/],
  },

  a11y: {
    tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    failOn: ['serious', 'critical'],
    disableRules: [],
    exclude: [],
  },

  editor: {
    postTypes: ['pages', 'posts'],
    limit: 50,
  },

  integrity: {
    postTypes: ['pages', 'posts'],
    metaKeys: ['subtitle'],
    baselineFile: 'baseline/content.json',
  },
});
