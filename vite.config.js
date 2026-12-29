import tailwindcss from "@tailwindcss/vite";
export default {
  plugins: [tailwindcss()],
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/.git/**",
        "**/.data/**",
        "*.{crt,pem,log}",
        "**/*.log",
      ],
    },
    proxy: { "/api": "http://localhost:3000" },
  },
};
