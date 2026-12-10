/**
 * Mobile lint config. `react/jsx-no-literals` is warn-only until screens are
 * fully driven by `t()` / CMS strings (brief acceptance item).
 */
module.exports = {
  root: true,
  env: { es2022: true },
  parser: "@typescript-eslint/parser",
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
    ecmaFeatures: { jsx: true },
  },
  plugins: ["react"],
  settings: { react: { version: "18.3" } },
  rules: {
    "react/jsx-no-literals": [
      "warn",
      {
        noStrings: true,
        ignoreProps: true,
        allowedStrings: ["·", "—", "@", "$", "₦", "%", "+"],
      },
    ],
  },
};
