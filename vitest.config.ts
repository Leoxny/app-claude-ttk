import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    env: {
      DATABASE_URL: "postgresql://skale_app:skale_app@localhost:5432/skale_test",
      DATABASE_URL_ADMIN: "postgresql://skale:skale@localhost:5432/skale_test",
      ENCRYPTION_KEY: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=",
    },
    fileParallelism: false,
  },
});
