import firebaseRulesPlugin from './web/node_modules/@firebase/eslint-plugin-security-rules/dist/index.js';

export default [
  {
    ignores: ['web/dist/**/*', 'web/node_modules/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
