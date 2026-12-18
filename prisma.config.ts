import 'dotenv/config';
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Sử dụng directUrl cho các lệnh CLI (db push, migrate)
    url: env("DIRECT_URL"), 
  },
});