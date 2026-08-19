import { existsSync, unlinkSync } from "node:fs";
import path from "node:path";
import { getDb, resetDbConnection } from "./index";

const file = path.resolve(process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "ai-fit.db"));
resetDbConnection();
for (const suffix of ["", "-wal", "-shm"]) {
  const candidate = `${file}${suffix}`;
  if (existsSync(candidate)) unlinkSync(candidate);
}
getDb();
console.log(`Reseeded EXAMPLE DATA at ${file}`);
console.log("This is sample training, not Adam Wilson’s real stats.");
