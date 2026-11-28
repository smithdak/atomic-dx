import { defineConfig } from '@sitecore-content-sdk/nextjs/config';

export default defineConfig({
  api: {
    edge: {
      contextId: process.env.SITECORE_EDGE_CONTEXT_ID ?? '',
      edgeUrl: process.env.SITECORE_EDGE_URL ?? 'https://edge-platform.sitecorecloud.io',
    },
  },
  defaultSite: 'atomic-enterprise',
  defaultLanguage: 'en',
  multisite: {
    enabled: true,
    useCookieResolution: () => false,
  },
});
