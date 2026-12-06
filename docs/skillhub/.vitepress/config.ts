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
          { text: 'Accounts and access tokens', link: '/guide/account-access' },
          { text: 'Documentation map', link: '/guide/' },
          { text: 'FAQ', link: '/faq' },
        ],
      },
      {
        text: 'Use skills',
        items: [
          { text: 'Find and install skills', link: '/guide/skill-discovery' },
          { text: 'Source-grounded extraction with local Spark', link: '/guide/source-grounded-extraction' },
          { text: 'Manage skill suites', link: '/guide/skill-suites' },
          { text: 'CLI reference', link: '/guide/cli' },
          { text: 'Stars, ratings and notifications', link: '/guide/social' },
        ],
      },
      {
        text: 'Author skills',
        collapsed: false,
        items: [
          { text: 'Publish and update skills', link: '/guide/skill-publish' },
          { text: 'Import a bundle', link: '/guide/suite-bundle' },
        ],
      },
      {
        text: 'Team governance',
        collapsed: false,
        items: [
          { text: 'Manage namespaces', link: '/guide/namespace' },
          { text: 'Review submissions', link: '/guide/review' },
          { text: 'Team-only automatic publication', link: '/guide/team-auto-publication' },
          { text: 'Configure scanning', link: '/guide/scanner' },
          { text: 'Skill avatars and moderation', link: '/guide/skill-avatars' },
        ],
      },
      {
        text: 'Deploy and operate',
        collapsed: false,
        items: [
          { text: 'Run Locally', link: '/guide/deployment' },
          { text: 'Frontend analytics', link: '/guide/frontend-analytics' },
          { text: 'Homepage picks and collections', link: '/guide/homepage-recommendations' },
          { text: 'Configure avatar machine moderation', link: '/guide/avatar-moderation-configuration' },
        ],
      },
      {
        text: 'Develop and integrate',
        collapsed: false,
        items: [
          { text: 'Integrate a runtime', link: '/guide/runtime-integration' },
          { text: 'Development handbook', link: 'https://github.com/iflytek/skillhub/blob/main/docs/dev-workflow.md' },
        ],
      },
    ],
    outline: { label: 'On this page', level: [2, 3] },
    lastUpdated: { text: 'Last updated' },
    docFooter: { prev: 'Previous', next: 'Next' },
    footer: { message: 'Copyright © iFlytek Co., Ltd.' },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/iflytek/skillhub' },
    ],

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
