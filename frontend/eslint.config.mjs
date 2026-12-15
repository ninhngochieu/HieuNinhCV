import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tseslint from "typescript-eslint";
import jsxA11y from "eslint-plugin-jsx-a11y";
import boundaries from "eslint-plugin-boundaries";

// Splitser-style strictness (see ../RULES.md): type-aware rules only on
// TS/TSX files, so plain .mjs config files stay out of the TS project.
const strictTypeCheckedForApp = tseslint.configs.strictTypeChecked.map(
  (config) => ({ ...config, files: ["**/*.{ts,tsx}"] }),
);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // a11y recommended rules. Plugin "jsx-a11y" is already registered by
  // eslint-config-next (core-web-vitals) — re-registering it here errors,
  // so only the rules are taken from the recommended config.
  {
    files: ["**/*.{ts,tsx}"],
    rules: jsxA11y.flatConfigs.recommended.rules,
  },
  ...strictTypeCheckedForApp,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Mirror Splitser frontend: explicit floating/misused promise handling.
      "@typescript-eslint/no-floating-promises": ["error", { ignoreVoid: true }],
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      // Numbers are safe in template literals; string|null|undefined|unknown
      // stay banned by the strictTypeChecked defaults above.
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
    },
  },
  {
    // Architecture boundaries (RULES.md §4): data is a leaf layer,
    // components may not depend on the app entry layer.
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      // v7 element patterns match element directories, not files.
      "boundaries/elements": [
        { type: "data", pattern: "src/data" },
        { type: "component", pattern: "src/components" },
        { type: "app", pattern: "src/app" },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { type: "app" } },
              allow: { to: { element: { types: ["app", "component", "data"] } } },
            },
            {
              from: { element: { type: "component" } },
              allow: { to: { element: { types: ["component", "data"] } } },
            },
            {
              from: { element: { type: "data" } },
              allow: { to: { element: { type: "data" } } },
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
