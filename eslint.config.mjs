import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    // A plain <a> is for mail, places on the page and the other language only
    files: ['src/**/*.tsx'],
    ignores: ['src/components/text/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...[
          'Literal[value=/^https?:/]',
          'JSXExpressionContainer > Identifier',
          'JSXExpressionContainer > MemberExpression'
        ].map((address) => ({
          selector: `JSXOpeningElement[name.name='a'] > JSXAttribute[name.name='href'] > ${address}`,
          message:
            'Use ExternalLink for links to other websites, it opens them in a new tab.'
        }))
      ]
    }
  },
  // docs/entwurf is a read-only copy of the design, the types come from Sanity
  globalIgnores([
    '.next/**',
    'next-env.d.ts',
    'docs/**',
    'src/sanity/types.generated.ts'
  ])
])
