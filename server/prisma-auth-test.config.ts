import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { getAuthTestDatabaseUrl } from './src/config/authTestDatabaseUrl.js';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: getAuthTestDatabaseUrl(),
  },
});
