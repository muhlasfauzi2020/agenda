const { spawnSync } = require("child_process");

const nextCliPath = require.resolve("next/dist/bin/next");
const env = {
  ...process.env,
  NODE_ENV: "production",
  NEXT_DISABLE_SWC_WORKER: "1",
};

const result = spawnSync(process.execPath, [nextCliPath, "build"], {
  env,
  stdio: "inherit",
});

if (typeof result.status === "number") {
  process.exit(result.status);
}

if (result.error) {
  console.error(result.error);
}

process.exit(1);
