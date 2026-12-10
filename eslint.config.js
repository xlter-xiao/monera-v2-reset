const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@react-navigation/*'],
              message: 'Gunakan expo-router, dilarang mengimpor @react-navigation/* langsung (SPEC-002).'
            }
          ]
        }
      ]
    }
  },
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-native', 'expo*', '@supabase/*', 'drizzle-orm*'],
              message: 'src/core harus murni TypeScript tanpa dependency UI/DB/framework (SPEC-003).'
            }
          ]
        }
      ]
    }
  }
]);
