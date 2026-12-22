import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    {
        ignores: [
            'node_modules/**',
            '.git/**',
            '**/dist/**',
            'coverage/**',
            '.next/**',
            'out/**'
        ]
    },
    {
        files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
        ...js.configs.recommended,
        languageOptions: {
            sourceType: 'module',
            globals: globals.node
        },
        rules: {
            'no-unused-vars': ['warn', {
                args: 'none',
                argsIgnorePattern: '^_',
                varsIgnorePattern: '^_'
            }]
        }
    },
    {
        files: ['**/*.ts', '**/*.mts', '**/*.cts'],
        extends: [
            ...tseslint.configs.recommended
        ],
        languageOptions: {
            sourceType: 'module',
            globals: globals.node
        },
        rules: {
            'no-undef': 'off',
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': ['warn', {
                args: 'none',
                argsIgnorePattern: '^_',
                varsIgnorePattern: '^_'
            }],
            '@typescript-eslint/consistent-type-imports': 'error',
            '@typescript-eslint/no-explicit-any': 'warn'
        }
    },
    {
        files: ['**/*.js', '**/*.mjs', '**/*.cjs', '**/*.ts', '**/*.mts', '**/*.cts'],
        rules: {
            indent: ['error', 4],
            quotes: ['error', 'single'],
            semi: ['error', 'always'],
            'comma-dangle': ['error', 'never'],

            'no-trailing-spaces': 'error',
            'no-whitespace-before-property': 'error',
            'no-irregular-whitespace': 'error',
            'object-curly-spacing': ['error', 'always'],
            'array-bracket-spacing': ['error', 'never'],
            'comma-spacing': 'error',
            'key-spacing': 'error',
            'space-before-blocks': 'error',
            'keyword-spacing': 'error',
            'space-infix-ops': 'error',
            'arrow-spacing': 'error',
            'arrow-parens': ['error', 'as-needed'],
            'brace-style': ['error', '1tbs'],
            'block-spacing': 'error',
            'no-multiple-empty-lines': ['error', { max: 1 }],

            'prefer-const': 'error',
            'no-var': 'error',
            'prefer-template': 'error',
            'object-shorthand': ['error', 'always'],
            'dot-notation': 'error',

            eqeqeq: ['error', 'always', { null: 'ignore' }],
            'no-shadow': 'error',
            'no-cond-assign': 'error',
            'no-unreachable': 'error',
            'no-fallthrough': 'error',
            'no-duplicate-case': 'error',
            'default-case-last': 'error',
            'no-dupe-keys': 'error',
            'no-dupe-args': 'error',
            'no-redeclare': 'error',
            'no-self-assign': 'error',
            'no-empty': ['error', { allowEmptyCatch: true }],
            'no-empty-function': ['warn', {
                allow: [
                    'methods',
                    'constructors'
                ]
            }],
            'no-useless-concat': 'error',
            'no-useless-return': 'error',
            'no-useless-escape': 'error',
            'no-extra-boolean-cast': 'error',
            'no-async-promise-executor': 'error'
        }
    }
);