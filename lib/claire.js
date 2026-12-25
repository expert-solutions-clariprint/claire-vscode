const fs = require("fs");
const path = require("path");

// Update this version when a new Claire release is published on GitHub.
const CLAIRE_VERSION = "3.8.0";
const CLAIRE_RELEASE_BASE =
  "https://github.com/expert-solutions-clariprint/Claire/releases/download";
const CLAIRE_TOOLKIT_REPO =
  "https://github.com/expert-solutions-clariprint/ClaireToolKit.git";

function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

function formatCommand(command) {
  return /^[A-Za-z0-9_./-]+$/.test(command) ? command : shellQuote(command);
}

function getReleaseUrl(version = CLAIRE_VERSION) {
  return `${CLAIRE_RELEASE_BASE}/v${version}/xlclaire-v${version}.tgz`;
}

function findParentFile(startPath, filename) {
  let currentPath = startPath;

  while (true) {
    const filePath = path.join(currentPath, filename);
    if (fs.existsSync(filePath)) {
      return filePath;
    }

    const parentPath = path.dirname(currentPath);
    if (parentPath === currentPath) {
      return undefined;
    }

    currentPath = parentPath;
  }
}

function findModuleFolder(startPath) {
  const initPath = findParentFile(startPath, "init.cl");
  return initPath ? path.dirname(initPath) : undefined;
}

function findProjectFile(startPath) {
  return findParentFile(startPath, "claire.project.json");
}

function buildProjectScript(project, projectDir, { claireCommand = "claire" } = {}) {
  if (!project || typeof project !== "object" || Array.isArray(project)) {
    throw new Error("The project file must contain a JSON object.");
  }

  const commands = [];

  if (project.env !== undefined) {
    if (
      !project.env ||
      typeof project.env !== "object" ||
      Array.isArray(project.env)
    ) {
      throw new Error('"env" must be an object.');
    }
    for (const [key, value] of Object.entries(project.env)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
        throw new Error(`Invalid environment variable name: "${key}".`);
      }
      commands.push(`export ${key}=${shellQuote(value)}`);
    }
  }

  if (project.modules !== undefined && !Array.isArray(project.modules)) {
    throw new Error('"modules" must be an array.');
  }

  const commandOptions = project["command-options"] || "";
  if (typeof commandOptions !== "string") {
    throw new Error('"command-options" must be a string.');
  }

  const buildCommands = [];
  for (const module of project.modules || []) {
    if (!module || typeof module.name !== "string" || module.name.length === 0) {
      throw new Error('Each module must have a non-empty "name".');
    }

    const mpath = module.path || module.name;
    if (typeof mpath !== "string") {
      throw new Error('Module "path" must be a string.');
    }

    const args = [];
    if (commandOptions.trim()) {
      args.push(commandOptions.trim());
    }
    args.push(module.lib === true ? "-cls -ov -publish" : "-cm");

    const moduleDir = path.isAbsolute(mpath)
      ? mpath
      : path.join(projectDir, mpath);
    buildCommands.push(`cd ${shellQuote(moduleDir)}`);
    buildCommands.push(`${formatCommand(claireCommand)} ${args.join(" ")}`);
  }

  if (buildCommands.length === 0) {
    throw new Error("No modules found in claire.project.json");
  }

  return [...commands, ...buildCommands].join(" && ");
}

function getInstallScript({ global = false, version = CLAIRE_VERSION } = {}) {
  const url = getReleaseUrl(version);
  const lines = [
    "set -euo pipefail",
    `url=${shellQuote(url)}`,
    "for cmd in curl tar make; do",
    '  if ! command -v "$cmd" >/dev/null 2>&1; then',
    '    echo "Missing required command: $cmd" >&2',
    "    exit 1",
    "  fi",
    "done",
    "if ! command -v g++ >/dev/null 2>&1 && ! command -v clang++ >/dev/null 2>&1 && ! command -v c++ >/dev/null 2>&1; then",
    '  echo "No C++ compiler found (g++ or clang++ required)." >&2',
    "  exit 1",
    "fi",
    "workdir=$(mktemp -d)",
    'trap \'rm -rf "$workdir"\' EXIT',
    'cd "$workdir"',
    'curl -fL "$url" -o claire.tgz',
    "tar -xzf claire.tgz",
    "src_dir=$(find . -mindepth 1 -maxdepth 1 -type d | head -n 1)",
    'if [ -z "$src_dir" ]; then echo "No source directory found after extraction." >&2; exit 1; fi',
    'cd "$src_dir"',
  ];

  if (global) {
    lines.push(
      "./configure",
      "make",
      "sudo make install",
      'echo ""',
      'echo "Claire installed globally (requires sudo password)"'
    );
  } else {
    const versionDir = `$HOME/.local/claire/claire-v${version}`;
    lines.push(
      './configure --prefix="$HOME/.local"',
      "make",
      "make install",
      'mkdir -p "$HOME/.local/bin"',
      `claire_bin=$(find "${versionDir}" -type f -name 'claire' | head -n 1)`,
      'if [ -z "$claire_bin" ]; then echo "claire binary not found under $HOME/.local/claire." >&2; exit 1; fi',
      'ln -sf "$claire_bin" "$HOME/.local/bin/claire"',
      'echo ""',
      'echo "Claire installed locally in $HOME/.local/bin"',
      'echo "Make sure $HOME/.local/bin is in your PATH"'
    );
  }

  return lines.join("\n");
}

module.exports = {
  CLAIRE_VERSION,
  CLAIRE_TOOLKIT_REPO,
  shellQuote,
  formatCommand,
  getReleaseUrl,
  findParentFile,
  findModuleFolder,
  findProjectFile,
  buildProjectScript,
  getInstallScript,
};
