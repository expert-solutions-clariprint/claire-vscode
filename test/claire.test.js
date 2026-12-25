const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const {
  CLAIRE_VERSION,
  shellQuote,
  formatCommand,
  getReleaseUrl,
  findParentFile,
  findModuleFolder,
  findProjectFile,
  buildProjectScript,
  getInstallScript,
} = require("../lib/claire");

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "claire-ext-test-"));
}

test("shellQuote escapes single quotes", () => {
  assert.equal(shellQuote("simple"), "'simple'");
  assert.equal(shellQuote("a'b"), "'a'\\''b'");
  assert.equal(shellQuote("a b $HOME"), "'a b $HOME'");
});

test("formatCommand quotes only when needed", () => {
  assert.equal(formatCommand("claire"), "claire");
  assert.equal(formatCommand("/usr/local/bin/claire"), "/usr/local/bin/claire");
  assert.equal(formatCommand("/opt/my claire/claire"), "'/opt/my claire/claire'");
});

test("getReleaseUrl uses the configured version", () => {
  assert.equal(
    getReleaseUrl("3.8.0"),
    "https://github.com/expert-solutions-clariprint/Claire/releases/download/v3.8.0/xlclaire-v3.8.0.tgz"
  );
  assert.match(getReleaseUrl(), new RegExp(`v${CLAIRE_VERSION}/xlclaire-v${CLAIRE_VERSION}\\.tgz$`));
});

test("findParentFile / findModuleFolder / findProjectFile walk up the tree", () => {
  const root = makeTempDir();
  const nested = path.join(root, "a", "b", "c");
  fs.mkdirSync(nested, { recursive: true });
  fs.writeFileSync(path.join(root, "init.cl"), "");
  fs.writeFileSync(path.join(root, "a", "claire.project.json"), "{}");

  assert.equal(findParentFile(nested, "init.cl"), path.join(root, "init.cl"));
  assert.equal(findModuleFolder(nested), root);
  assert.equal(findProjectFile(nested), path.join(root, "a", "claire.project.json"));
  assert.equal(findProjectFile(makeTempDir()), undefined);
  assert.equal(findModuleFolder(makeTempDir()), undefined);
});

test("buildProjectScript chains env, cd and claire commands", () => {
  const projectDir = "/tmp/my project";
  const script = buildProjectScript(
    {
      env: { FOO: "a'b $HOME", BAR: "x y" },
      "command-options": "-s 8 0",
      modules: [
        { name: "app" },
        { name: "myLib", path: "libs/myLib", lib: true },
      ],
    },
    projectDir
  );

  assert.equal(
    script,
    [
      "export FOO='a'\\''b $HOME'",
      "export BAR='x y'",
      "cd '/tmp/my project/app'",
      "claire -s 8 0 -cm",
      "cd '/tmp/my project/libs/myLib'",
      "claire -s 8 0 -cls -ov -publish",
    ].join(" && ")
  );
});

test("buildProjectScript supports a custom claire executable", () => {
  const script = buildProjectScript(
    { modules: [{ name: "app" }] },
    "/tmp/project",
    { claireCommand: "/opt/my claire/claire" }
  );
  assert.equal(
    script,
    "cd '/tmp/project/app' && '/opt/my claire/claire' -cm"
  );
});

test("buildProjectScript validates the project file", () => {
  assert.throws(() => buildProjectScript({}, "/tmp"), /No modules found/);
  assert.throws(
    () => buildProjectScript({ modules: [{ name: "app" }], env: { "BAD-NAME": "1" } }, "/tmp"),
    /Invalid environment variable name/
  );
  assert.throws(
    () => buildProjectScript({ modules: [{}] }, "/tmp"),
    /non-empty "name"/
  );
  assert.throws(
    () => buildProjectScript({ modules: "app" }, "/tmp"),
    /"modules" must be an array/
  );
  assert.throws(
    () => buildProjectScript({ modules: [{ name: "app" }], "command-options": 42 }, "/tmp"),
    /"command-options" must be a string/
  );
});

test("getInstallScript produces valid bash for local and global installs", () => {
  const local = getInstallScript({ global: false, version: "3.8.0" });
  const global = getInstallScript({ global: true, version: "3.8.0" });

  assert.match(local, /xlclaire-v3\.8\.0\.tgz/);
  assert.match(local, /--prefix="\$HOME\/\.local"/);
  assert.match(local, /mkdir -p "\$HOME\/\.local\/bin"/);
  assert.match(local, /ln -sf "\$claire_bin" "\$HOME\/\.local\/bin\/claire"/);
  assert.match(global, /sudo make install/);

  if (process.platform !== "win32") {
    for (const script of [local, global]) {
      const result = spawnSync("bash", ["-n"], { input: script, encoding: "utf-8" });
      assert.equal(result.status, 0, result.stderr);
    }
  }
});
