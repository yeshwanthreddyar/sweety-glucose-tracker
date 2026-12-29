export default {
  server: {
    fs: {
      deny: [".env", ".env.*", "**/.git/**", "**/.data/**", "*.{crt,pem}"],
    },
    proxy: { "/api": "http://localhost:3000" },
  },
};
