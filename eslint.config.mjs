import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import house from "./eslint/design-scale.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/**"],
    rules: {
      "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],
      // Guard clauses: handle the bad case first and return/continue, so the main path stays flat.
      "max-depth": ["error", 3],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}"],
    ignores: ["**/*.test.ts"],
    plugins: { house },
    rules: { "house/design-scale": "error" },
  },
  {
    files: ["src/lib/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["react", "react-dom", "next", "next/*", "maplibre-gl", "three", "three/*", "terra-draw*", "@/components/*", "@/app/*"],
          message: "src/lib is pure rules and geometry so it stays testable without a browser. Do the UI or map work in src/components and pass plain data into src/lib.",
        }],
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/maplibre/**",
  ]),
]);

export default eslintConfig;
