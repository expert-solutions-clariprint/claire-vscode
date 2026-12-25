const vscode = require("vscode");
const path = require("path");
const fs = require("fs");

const {
  CLAIRE_TOOLKIT_REPO,
  shellQuote,
  formatCommand,
  findModuleFolder,
  findProjectFile,
  buildProjectScript,
  getInstallScript,
} = require("./lib/claire");

function getClaireCommand() {
  const configured = vscode.workspace
    .getConfiguration("claire")
    .get("executablePath", "claire");
  return typeof configured === "string" && configured.trim()
    ? configured.trim()
    : "claire";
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

function getModuleFolderPath(startPath) {
  const folderPath = findModuleFolder(startPath);
  if (!folderPath) {
    vscode.window.showErrorMessage("init.cl not found in parent folders.");
    return undefined;
  }

  return folderPath;
}

function runClaireInTerminal(folderPath, args) {
  const terminal = vscode.window.createTerminal({
    name: "Claire",
    cwd: folderPath,
  });
  terminal.show();
  terminal.sendText(`${formatCommand(getClaireCommand())} ${args}`, true);
}

function runInstall(global) {
  if (process.platform === "win32") {
    vscode.window.showErrorMessage(
      "Automatic Claire installation is not supported on Windows. Use WSL or install Claire manually: https://claire-language.com/"
    );
    return;
  }

  const terminal = vscode.window.createTerminal({
    name: global ? "Claire Install (Global)" : "Claire Install (Local)",
  });
  terminal.show();
  terminal.sendText(
    `bash -c ${shellQuote(getInstallScript({ global }))}`,
    true
  );
}

function createContextStatusBar(context) {
  const item = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    100
  );

  const update = () => {
    const startFolder = getStartFolder();
    if (!startFolder) {
      item.hide();
      return;
    }

    const projectFile = findProjectFile(startFolder);
    if (projectFile) {
      item.text = `$(beaker) Claire: ${path.basename(path.dirname(projectFile))}`;
      item.tooltip = `Claire project: ${projectFile}`;
      item.command = "claire.buildProject";
      item.show();
      return;
    }

    const moduleFolder = findModuleFolder(startFolder);
    if (moduleFolder) {
      item.text = `$(book) Claire: ${path.basename(moduleFolder)}`;
      item.tooltip = `Claire module: ${moduleFolder}`;
      item.command = "claire.buildExec";
      item.show();
      return;
    }

    item.hide();
  };

  context.subscriptions.push(
    item,
    vscode.window.onDidChangeActiveTextEditor(update),
    vscode.workspace.onDidOpenTextDocument(update),
    vscode.workspace.onDidChangeWorkspaceFolders(update)
  );

  update();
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

  const runFile = vscode.commands.registerCommand(
    "claire.runFile",
    async (uri) => {
      const editor = vscode.window.activeTextEditor;
      const filePath =
        uri && typeof uri.fsPath === "string"
          ? uri.fsPath
          : editor && editor.document.uri.fsPath;

      if (!filePath) {
        vscode.window.showErrorMessage("No active Claire file found.");
        return;
      }

      if (path.extname(filePath) !== ".cl") {
        vscode.window.showErrorMessage(
          "The active file is not a .cl Claire file."
        );
        return;
      }

      if (
        editor &&
        editor.document.uri.fsPath === filePath &&
        editor.document.isDirty
      ) {
        const saved = await editor.document.save();
        if (!saved) {
          vscode.window.showErrorMessage("Could not save the current file.");
          return;
        }
      }

      runClaireInTerminal(
        path.dirname(filePath),
        `-f ${shellQuote(path.basename(filePath))}`
      );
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
      const folders = vscode.workspace.workspaceFolders;
      const target = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        openLabel: "Install ClaireToolKit here",
        defaultUri: folders && folders[0] ? folders[0].uri : undefined,
        title: "Select the folder where ClaireToolKit should be cloned",
      });

      if (!target || target.length === 0) {
        return;
      }

      const terminal = vscode.window.createTerminal({
        name: "ClaireToolKit Install",
        cwd: target[0].fsPath,
      });
      terminal.show();
      terminal.sendText(`git clone ${shellQuote(CLAIRE_TOOLKIT_REPO)}`, true);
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
        // Chain commands with && so the build stops on the first failure.
        const script = buildProjectScript(project, projectDir, {
          claireCommand: getClaireCommand(),
        });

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
    runFile,
    install,
    installGlobal,
    installToolkit,
    buildProject
  );

  createContextStatusBar(context);
}

function deactivate() {}

module.exports = {
  activate,
  deactivate,
};
