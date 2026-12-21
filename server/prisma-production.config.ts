import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { getProductionMigrationDatabaseUrl } from './src/config/productionMigrationDatabaseUrl.js';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: getProductionMigrationDatabaseUrl(),
  },
});
