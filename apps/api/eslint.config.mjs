import { createConfig } from '@repo/eslint-config/nestjs';

const DATABASE_OWNERS = ['iam', 'courses', 'purchases'];

/** Of another module's schema, only the enums may be used. */
const forbidDatabasesOf = (owners) => ({
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          regex: `/(${owners.join('|')})/prisma/(?!generated/enums$)`,
          message: "Ask the module's facade, or handle its events.",
        },
      ],
    },
  ],
});

export default [
  { ignores: ['src/*/prisma/generated/**'] },
  ...createConfig({ tsconfigRootDir: import.meta.dirname }),
  {
    files: ['src/**/*.ts'],
    ignores: ['src/health-check/**'],
    rules: forbidDatabasesOf(DATABASE_OWNERS),
  },
  ...DATABASE_OWNERS.map((owner) => ({
    files: [`src/${owner}/**/*.ts`],
    rules: forbidDatabasesOf(DATABASE_OWNERS.filter((name) => name !== owner)),
  })),
];
