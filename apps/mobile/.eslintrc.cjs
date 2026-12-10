/**
 * Mobile lint config — UI copy must come from CMS `t()` / defaults.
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
      "error",
      {
        noStrings: true,
        ignoreProps: true,
        allowedStrings: ["·", "—", "@", "$", "₦", "%", "+", "0"],
      },
    ],
  },
};
