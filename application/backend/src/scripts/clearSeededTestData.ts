import prisma from "../db/prisma.js";
import { clearSeededData, SEED_PREFIX } from "./seedDataUtils.js";

async function main() {
  await clearSeededData();
  console.log(`Cleared seeded data with prefix: ${SEED_PREFIX}_`);
}

main()
  .catch((error) => {
    console.error("Failed to clear seeded test data:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
