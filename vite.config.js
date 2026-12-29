import tailwindcss from "@tailwindcss/vite";
export default {
  plugins: [tailwindcss()],
  server: {
    fs: {
      deny: [".env", ".env.*", "**/.git/**", "**/.data/**", "*.{crt,pem}"],
    },
    proxy: { "/api": "http://localhost:3000" },
  },
};
