// Build lalu tayangkan isi dist/ ke branch gh-pages (tanpa GitHub Actions).
// Pakai: npm run deploy
import { execSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";

const run = (cmd, cwd = ".") => execSync(cmd, { cwd, stdio: "inherit" });
const remote = execSync("git remote get-url origin").toString().trim();

run("node build.mjs");
if (existsSync("dist/.git")) rmSync("dist/.git", { recursive: true, force: true });
run("git init -q -b gh-pages", "dist");
run("git add -A", "dist");
run(`git commit -q -m "Deploy ${new Date().toISOString()}"`, "dist");
run(`git push -f "${remote}" gh-pages`, "dist");
rmSync("dist/.git", { recursive: true, force: true });
console.log("Terkirim ke branch gh-pages. Situs ter-update dalam 1-2 menit.");
