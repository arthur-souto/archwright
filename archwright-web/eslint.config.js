// @ts-check
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

const FEATURES = ['dashboard', 'project-builder', 'history', 'getting-started', 'docs', 'about'];

const crossRelative = {
  group: ['../../../*', '../../../../*'],
  message: 'Use os aliases @core, @shared ou @features em vez de subir pastas.',
};

const noAngular = {
  group: ['@angular/*', 'rxjs', 'rxjs/*'],
  message: 'O domínio não importa Angular nem RxJS.',
};

const featureBoundary = (feature) => ({
  files: [`src/app/features/${feature}/**/*.ts`],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      {
        patterns: [
          crossRelative,
          {
            group: FEATURES.filter((other) => other !== feature).map((other) => `@features/${other}`).concat(
              FEATURES.filter((other) => other !== feature).map((other) => `@features/${other}/*`),
            ),
            message: 'Uma feature não importa outra feature.',
          },
        ],
      },
    ],
  },
});

module.exports = tseslint.config(
  { ignores: ['dist/**', '.angular/**', 'node_modules/**', 'playwright-report/**', 'test-results/**', 'src/app/shared/ui/icon/icons.generated.ts'] },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.strictTypeChecked,
      ...tseslint.configs.stylisticTypeChecked,
      ...angular.configs.tsRecommended,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: __dirname,
      },
    },
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'aw', style: 'camelCase' }],
      '@angular-eslint/component-selector': [
        'error',
        { type: ['element', 'attribute'], prefix: 'aw', style: 'kebab-case' },
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/prefer-standalone': 'error',
      '@angular-eslint/prefer-inject': 'error',
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-output-emitter-ref': 'error',
      '@angular-eslint/use-lifecycle-interface': 'error',
      '@angular-eslint/consistent-component-styles': ['error', 'string'],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-member-accessibility': ['error', { accessibility: 'no-public' }],
      '@typescript-eslint/no-restricted-imports': ['error', { patterns: [crossRelative] }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='subscribe'] CallExpression[callee.property.name='subscribe']",
          message: 'Sem subscribe aninhado: componha com operadores RxJS.',
        },
        {
          selector: "ClassProperty[value.callee.name='inject']:not([readonly=true])",
          message: 'Dependências são sempre private readonly nome = inject(Tipo).',
        },
      ],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      'no-console': 'error',
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/no-negated-async': 'error',
    },
  },
  {
    files: ['src/app/shared/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            crossRelative,
            {
              group: ['@core/*', '!@core/i18n', '!@core/i18n/*', '@features/*'],
              message: 'shared não importa core (só o @core/i18n) nem features.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/core/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: [crossRelative, { group: ['@features/*'], message: 'core não importa features.' }] },
      ],
    },
  },
  {
    files: ['src/app/shared/ui/button/button.component.ts'],
    rules: { '@angular-eslint/component-selector': 'off' },
  },
  ...FEATURES.map(featureBoundary),
  {
    files: ['src/app/features/*/domain/**/*.ts', 'src/app/core/**/*.model.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', { patterns: [crossRelative, noAngular] }],
    },
  },
  {
    files: ['**/*.spec.ts', 'e2e/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/unbound-method': 'off',
      'no-restricted-syntax': 'off',
    },
  },
);
