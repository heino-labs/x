import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'HT PLUS',
  description: 'Enterprise Self-hosted Agent Skill Registry',
  base: '/skillhub/',
  ignoreDeadLinks: [/^http:\/\/localhost/],

  head: [],
  vite: {
    build: {
      target: 'es2020',
    },
  },

  themeConfig: {
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Quick Start', link: '/quickstart' },
      { text: 'Guides', link: '/guide/' },
      { text: 'FAQ', link: '/faq' },
    ],
    sidebar: [
      {
        text: 'Start',
        items: [
          { text: 'Introduction', link: '/introduction' },
          { text: 'Quick start', link: '/quickstart' },
          { text: 'FAQ', link: '/faq' },
        ],
      },
      {
        text: 'Guides',
        items: [
          { text: 'Overview', link: '/guide/' },
          { text: 'Accounts and tokens', link: '/guide/account-access' },
          { text: 'Find and use skills', link: '/guide/skill-discovery' },
          { text: 'Publish skills', link: '/guide/skill-publish' },
          { text: 'Manage teams and reviews', link: '/guide/namespace' },
          { text: 'CLI reference', link: '/guide/cli' },
        ],
      },
    ],
    outline: { label: 'On this page', level: [2, 3] },
    lastUpdated: { text: 'Last updated' },
    docFooter: { prev: 'Previous', next: 'Next' },
    footer: { message: 'Copyright © HT PLUS' },

    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Search docs' },
          modal: {
            noResultsText: 'No results found',
            resetButtonTitle: 'Clear search',
            footer: { selectText: 'Select', navigateText: 'Navigate' },
          },
        },
      },
    },
  },
})
