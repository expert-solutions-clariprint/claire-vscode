const vscode = require("vscode");
const path = require("path");
const fs = require("fs");

// Update this version when a new Claire release is published on GitHub.
const CLAIRE_VERSION = "3.8.0";
const CLAIRE_RELEASE_URL =
  `https://github.com/expert-solutions-clariprint/Claire/releases/download/v${CLAIRE_VERSION}/xlclaire-v${CLAIRE_VERSION}.tgz`;

function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

function getStartFolder(uri) {
  if (uri && typeof uri.fsPath === "string") {
    try {
      return fs.statSync(uri.fsPath).isDirectory()
        ? uri.fsPath
        : path.dirname(uri.fsPath);
    } catch (error) {
      // Fall through to the active editor / workspace folder.
    }
  }

  const editor = vscode.window.activeTextEditor;
  if (editor && editor.document.uri.scheme === "file") {
    return path.dirname(editor.document.uri.fsPath);
  }

  const workspaceFolder =
    vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
  if (workspaceFolder) {
    return workspaceFolder.uri.fsPath;
  }

  return undefined;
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

function getModuleFolderPath(startPath) {
  const initPath = findParentFile(startPath, "init.cl");
  if (!initPath) {
    vscode.window.showErrorMessage("init.cl not found in parent folders.");
    return undefined;
  }

  return path.dirname(initPath);
}

function findProjectFile(startPath, filename = "claire.project.json") {
  return findParentFile(startPath, filename);
}

function runClaireInTerminal(folderPath, args) {
  const terminal = vscode.window.createTerminal({
    name: "Claire",
    cwd: folderPath,
  });
  terminal.show();
  terminal.sendText(`claire ${args}`, true);
}

function getInstallCommands(global) {
  const commands = [
    "set -e",
    `url=${shellQuote(CLAIRE_RELEASE_URL)}`,
    "workdir=$(mktemp -d)",
    'cd "$workdir"',
    'curl -fL "$url" -o claire.tgz',
    "tar -xzf claire.tgz",
    "src_dir=$(find . -mindepth 1 -maxdepth 1 -type d | head -n 1)",
    "if [ -z \"$src_dir\" ]; then echo 'No source directory found after extraction.'; exit 1; fi",
    'cd "$src_dir"',
  ];

  if (global) {
    commands.push(
      "./configure",
      "make",
      "sudo make install",
      "echo ''",
      "echo 'Claire installed globally (requires sudo password)'"
    );
  } else {
    const versionDir = `$HOME/.local/claire/claire-v${CLAIRE_VERSION}`;
    commands.push(
      './configure --prefix="$HOME/.local"',
      "make",
      "make install",
      'mkdir -p "$HOME/.local/bin"',
      `claire_bin=$(find "${versionDir}" -type f -name 'claire' | head -n 1)`,
      "if [ -z \"$claire_bin\" ]; then echo 'claire binary not found under $HOME/.local/claire.'; exit 1; fi",
      'ln -sf "$claire_bin" "$HOME/.local/bin/claire"',
      "echo ''",
      "echo 'Claire installed locally in $HOME/.local/bin'",
      "echo 'Make sure $HOME/.local/bin is in your PATH'"
    );
  }

  return commands;
}

function runInstall(global) {
  const terminal = vscode.window.createTerminal({
    name: global ? "Claire Install (Global)" : "Claire Install (Local)",
  });
  terminal.show();
  terminal.sendText(getInstallCommands(global).join(" && "), true);
}

function activate(context) {
  const buildExec = vscode.commands.registerCommand(
    "claire.buildExec",
    async (uri) => {
      const startFolder = getStartFolder(uri);
      if (!startFolder) {
        vscode.window.showErrorMessage(
          "No active editor or workspace folder found."
        );
        return;
      }

      const folderPath = getModuleFolderPath(startFolder);
      if (!folderPath) {
        return;
      }

      runClaireInTerminal(folderPath, "-cm");
    }
  );

  const buildLib = vscode.commands.registerCommand(
    "claire.buildLib",
    async (uri) => {
      const startFolder = getStartFolder(uri);
      if (!startFolder) {
        vscode.window.showErrorMessage(
          "No active editor or workspace folder found."
        );
        return;
      }

      const folderPath = getModuleFolderPath(startFolder);
      if (!folderPath) {
        return;
      }

      runClaireInTerminal(folderPath, "-cl");
    }
  );

  const publishLib = vscode.commands.registerCommand(
    "claire.publishLib",
    async (uri) => {
      const startFolder = getStartFolder(uri);
      if (!startFolder) {
        vscode.window.showErrorMessage(
          "No active editor or workspace folder found."
        );
        return;
      }

      const folderPath = getModuleFolderPath(startFolder);
      if (!folderPath) {
        return;
      }

      runClaireInTerminal(folderPath, "-publish");
    }
  );

  const install = vscode.commands.registerCommand("claire.install", async () => {
    runInstall(false);
  });

  const installGlobal = vscode.commands.registerCommand(
    "claire.installGlobal",
    async () => {
      runInstall(true);
    }
  );

  const installToolkit = vscode.commands.registerCommand(
    "claire.installToolkit",
    async () => {
      vscode.window.showInformationMessage(
        "Claire: Install Claire Toolkit is declared but not implemented yet."
      );
    }
  );

  const buildProject = vscode.commands.registerCommand(
    "claire.buildProject",
    async (uri) => {
      const startFolder = getStartFolder(uri);
      if (!startFolder) {
        vscode.window.showErrorMessage(
          "No active editor or workspace folder found."
        );
        return;
      }

      const projectFilePath = findProjectFile(startFolder);

      if (!projectFilePath) {
        vscode.window.showErrorMessage(
          "claire.project.json not found in parent folders."
        );
        return;
      }

      try {
        const projectContent = fs.readFileSync(projectFilePath, "utf-8");
        const project = JSON.parse(projectContent);
        const projectDir = path.dirname(projectFilePath);

        const commands = [];

        if (project.env && typeof project.env === "object") {
          for (const [key, value] of Object.entries(project.env)) {
            if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
              vscode.window.showErrorMessage(
                `Invalid environment variable name in claire.project.json: "${key}".`
              );
              return;
            }
            commands.push(`export ${key}=${shellQuote(value)}`);
          }
        }

        const buildCommands = [];
        if (project.modules && Array.isArray(project.modules)) {
          for (const module of project.modules) {
            if (
              !module ||
              typeof module.name !== "string" ||
              module.name.length === 0
            ) {
              vscode.window.showErrorMessage(
                'Each module in claire.project.json must have a non-empty "name".'
              );
              return;
            }

            const moduleName = module.name;
            let args = project["command-options"] || "";
            const mpath = module.path || moduleName;

            if (module.lib === true) {
              args += ` -cls -ov -publish`;
            } else {
              args += ` -cm `;
            }

            const moduleDir = path.isAbsolute(mpath)
              ? mpath
              : path.join(projectDir, mpath);
            buildCommands.push(`cd ${shellQuote(moduleDir)}`);
            buildCommands.push(`claire ${args}`);
          }
        }

        if (buildCommands.length === 0) {
          vscode.window.showErrorMessage(
            "No modules found in claire.project.json"
          );
          return;
        }

        // Chain commands with && so the build stops on the first failure.
        const script = [...commands, ...buildCommands].join(" && ");

        const terminal = vscode.window.createTerminal({
          name: "Claire Build Project",
          cwd: projectDir,
        });
        terminal.show();
        terminal.sendText(script, true);
      } catch (error) {
        vscode.window.showErrorMessage(
          `Error reading claire.project.json: ${error.message}`
        );
      }
    }
  );

  context.subscriptions.push(
    buildExec,
    buildLib,
    publishLib,
    install,
    installGlobal,
    installToolkit,
    buildProject
  );
}

function deactivate() {}

module.exports = {
  activate,
  deactivate,
};
