const vscode = require("vscode");
const path = require("path");
const fs = require("fs");

function getModuleFolderPath() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showErrorMessage("No active editor found.");
    return undefined;
  }

  const folderPath = path.dirname(editor.document.uri.fsPath);
  let currentPath = folderPath;

  while (true) {
    const initPath = path.join(currentPath, "init.cl");
    if (fs.existsSync(initPath)) {
      return currentPath;
    }

    const parentPath = path.dirname(currentPath);
    if (parentPath === currentPath) {
      break;
    }

    currentPath = parentPath;
  }

  vscode.window.showErrorMessage("init.cl not found in parent folders.");
  return undefined;
}

function runClaireInTerminal(folderPath, args) {
  const terminal = vscode.window.createTerminal({
    name: "Claire",
    cwd: folderPath,
  });
  terminal.show();
  terminal.sendText(`claire ${args}`, true);
}

function activate(context) {
  const buildExec = vscode.commands.registerCommand("claire.buildExec", async () => {
    const folderPath = getModuleFolderPath();
    if (!folderPath) {
      return;
    }

    runClaireInTerminal(folderPath, "-cm");
  });

  const buildLib = vscode.commands.registerCommand("claire.buildLib", async () => {
    const folderPath = getModuleFolderPath();
    if (!folderPath) {
      return;
    }

    runClaireInTerminal(folderPath, "-cl");
  });

  const publishLib = vscode.commands.registerCommand("claire.publishLib", async () => {
        const folderPath = getModuleFolderPath();
    if (!folderPath) {
      return;
    }

    runClaireInTerminal(folderPath, "-publish");
  });

  const install = vscode.commands.registerCommand("claire.install", async () => {
    const terminal = vscode.window.createTerminal({
      name: "Claire Install (Local)",
    });

    terminal.show();
    terminal.sendText(
      [
        "set -e",
        "url='https://github.com/expert-solutions-clariprint/Claire/releases/download/v3.7.8/xlclaire-v3.7.8.tgz'",
        "workdir=$(mktemp -d)",
        "cd \"$workdir\"",
        "curl -fL \"$url\" -o claire.tgz",
        "tar -xzf claire.tgz",
        "src_dir=$(find . -mindepth 1 -maxdepth 1 -type d | head -n 1)",
        "if [ -z \"$src_dir\" ]; then echo 'No source directory found after extraction.'; exit 1; fi",
        "cd \"$src_dir\"",
        "./configure --prefix=$HOME/.local",
        "make",
        "make install",
        "ln -s `find $HOME/.local/claire -type f -name 'claire' | head -1` $HOME/bin/claire",
        "echo ''",
        "echo 'Claire installed locally in $HOME/bin'",
        "echo 'Make sure $HOME/bin is in your PATH'",
      ].join(" && "),
      true
    );
  });

  const installGlobal = vscode.commands.registerCommand("claire.installGlobal", async () => {
    const terminal = vscode.window.createTerminal({
      name: "Claire Install (Global)",
    });

    terminal.show();
    terminal.sendText(
      [
        "set -e",
        "url='https://github.com/expert-solutions-clariprint/Claire/releases/download/v3.7.8/xlclaire-v3.7.8.tgz'",
        "workdir=$(mktemp -d)",
        "cd \"$workdir\"",
        "curl -fL \"$url\" -o claire.tgz",
        "tar -xzf claire.tgz",
        "src_dir=$(find . -mindepth 1 -maxdepth 1 -type d | head -n 1)",
        "if [ -z \"$src_dir\" ]; then echo 'No source directory found after extraction.'; exit 1; fi",
        "cd \"$src_dir\"",
        "./configure",
        "make",
        "sudo make install",
        "echo ''",
        "echo 'Claire installed globally (requires sudo password)'",
      ].join(" && "),
      true
    );
  });

  const installToolkit = vscode.commands.registerCommand("claire.installToolkit", async () => {
    vscode.window.showInformationMessage("Claire: Install Claire Toolkit is declared but not implemented yet.");
  });

  context.subscriptions.push(buildExec, buildLib, publishLib, install, installGlobal, installToolkit);
}

function deactivate() {}

module.exports = {
  activate,
  deactivate,
};
