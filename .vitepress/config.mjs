import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'OpenIdentity Protocol',
  description: 'OpenIdentity Protocol Specification & AxiomID Integration Docs',
  lang: 'en-US',
  ignoreDeadLinks: true, // ponytail: guides referenced but not yet written; re-enable when guides land
  head: [
    ['link', { rel: 'icon', href: '/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#00D4AA' }],
    ['meta', { name: 'og:title', content: 'OpenIdentity Protocol' }],
    ['meta', { name: 'og:description', content: 'OpenIdentity Protocol Specification & AxiomID Integration Docs' }],
    ['meta', { name: 'og:image', content: '/og-image.png' }],
  ],
  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'OpenIdentity Protocol',
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '/guide/' },
      { text: 'API Reference', link: '/reference/api-reference', activeMatch: '/reference/' },
      { text: 'Guides', link: '/guide/guides/quickstart', activeMatch: '/guide/guides/' },
      { text: 'Spec & Schema', link: '/spec/openidentity-v0.1', activeMatch: '/spec/|/schema/' },
      { text: 'Changelog', link: '/changelog' },
      { text: 'GitHub', link: 'https://github.com/pai-list/openidentity' },
    ],
    sidebar: {
      '/guide/': [
        {
          text: 'Getting Started',
          items: [
            { text: 'Introduction', link: '/guide/getting-started' },
            { text: 'Architecture', link: '/guide/architecture' },
            { text: 'Identity Primer', link: '/guide/identity-primer' },
            { text: 'DID Method', link: '/guide/did-method' },
            { text: 'TrustChain', link: '/guide/trustchain' },
            { text: 'Passport', link: '/guide/passport' },
          ],
        },
        {
          text: 'API Reference',
          items: [
            { text: 'Overview', link: '/reference/api-reference' },
            { text: 'Auth', link: '/reference/auth' },
            { text: 'Memory', link: '/reference/memory' },
            { text: 'Verify', link: '/reference/verify' },
            { text: 'Webhooks', link: '/reference/webhooks' },
            { text: 'DID Spec', link: '/reference/did-spec' },
            { text: 'Passport Schema', link: '/reference/passport-schema' },
            { text: 'TrustChain', link: '/reference/trustchain' },
            { text: 'Errors', link: '/reference/errors' },
            { text: 'Rate Limits', link: '/reference/rate-limits' },
          ],
        },
        {
          text: 'Guides',
          items: [
            { text: 'Quickstart', link: '/guide/guides/quickstart' },
            { text: 'Integration', link: '/guide/guides/integration' },
            { text: 'SDK Setup', link: '/guide/guides/sdk-setup' },
            { text: 'Pi KYC', link: '/guide/guides/pi-kyc' },
            { text: 'Passport Verify', link: '/guide/guides/passport-verify' },
            { text: 'Trust Score', link: '/guide/guides/trust-score' },
          ],
        },
      ],
      '/guide/guides/': [
        { text: 'Quickstart', link: '/guide/guides/quickstart' },
        { text: 'Integration', link: '/guide/guides/integration' },
        { text: 'SDK Setup', link: '/guide/guides/sdk-setup' },
        { text: 'Pi KYC', link: '/guide/guides/pi-kyc' },
        { text: 'Passport Verify', link: '/guide/guides/passport-verify' },
        { text: 'Trust Score', link: '/guide/guides/trust-score' },
      ],
      '/reference/': [
        { text: 'API Reference', link: '/reference/api-reference' },
        { text: 'Auth', link: '/reference/auth' },
        { text: 'Memory', link: '/reference/memory' },
        { text: 'Verify', link: '/reference/verify' },
        { text: 'DID Spec', link: '/reference/did-spec' },
        { text: 'Passport Schema', link: '/reference/passport-schema' },
        { text: 'TrustChain', link: '/reference/trustchain' },
        { text: 'Errors', link: '/reference/errors' },
        { text: 'Rate Limits', link: '/reference/rate-limits' },
      ],
      '/spec/': [
        {
          text: 'OpenIdentity Specification',
          items: [
            { text: 'v0.1 Specification', link: '/spec/openidentity-v0.1' },
            { text: 'Changelog', link: '/changelog' },
          ],
        },
      ],
      '/schema/': [
        {
          text: 'Schemas',
          items: [
            { text: 'OpenIdentity Schema', link: '/schema/openidentity.schema.json' },
          ],
        },
      ],
    },
    editLink: {
      pattern: 'https://github.com/pai-list/openidentity/edit/main/docs/:path',
      text: 'Edit this page on GitHub',
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/pai-list/openidentity' },
      { icon: 'discord', link: 'https://discord.gg/pai-universe' },
      { icon: 'twitter', link: 'https://twitter.com/pai_universe' },
    ],
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2024-present PAI Universe',
    },
    search: {
      provider: 'local',
    },
  },
})