const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const Module = require("module");

function createMockVscode() {
  const state = {
    commands: {},
    terminals: [],
    errors: [],
    infos: [],
    statusItems: [],
    workspaceFolders: [],
    activeTextEditor: undefined,
    config: {},
    dialogResult: undefined,
    listeners: { activeEditor: [], openDoc: [], folders: [] },
  };

  const vscode = {
    StatusBarAlignment: { Left: 1, Right: 2 },
    window: {
      get activeTextEditor() {
        return state.activeTextEditor;
      },
      showErrorMessage: (message) => {
        state.errors.push(message);
        return Promise.resolve(undefined);
      },
      showInformationMessage: (message) => {
        state.infos.push(message);
      },
      showOpenDialog: async () => state.dialogResult,
      createStatusBarItem: () => {
        const item = {
          text: "",
          tooltip: "",
          command: "",
          visible: false,
          show() {
            this.visible = true;
          },
          hide() {
            this.visible = false;
          },
          dispose() {},
        };
        state.statusItems.push(item);
        return item;
      },
      onDidChangeActiveTextEditor: (callback) => {
        state.listeners.activeEditor.push(callback);
        return { dispose() {} };
      },
      createTerminal: (options) => {
        const terminal = {
          options,
          shown: false,
          texts: [],
          show() {
            this.shown = true;
          },
          sendText(text) {
            this.texts.push(text);
          },
        };
        state.terminals.push(terminal);
        return terminal;
      },
    },
    commands: {
      registerCommand: (id, callback) => {
        state.commands[id] = callback;
        return { dispose() {} };
      },
    },
    workspace: {
      get workspaceFolders() {
        return state.workspaceFolders;
      },
      getConfiguration: () => ({
        get: (key, defaultValue) =>
          key in state.config ? state.config[key] : defaultValue,
      }),
      onDidOpenTextDocument: (callback) => {
        state.listeners.openDoc.push(callback);
        return { dispose() {} };
      },
      onDidChangeWorkspaceFolders: (callback) => {
        state.listeners.folders.push(callback);
        return { dispose() {} };
      },
    },
    Uri: { file: (fsPath) => ({ fsPath }) },
  };

  return { vscode, state };
}

const { vscode, state } = createMockVscode();
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "vscode") {
    return vscode;
  }
  return originalLoad.call(this, request, parent, isMain);
};
const extension = require("../extension.js");
Module._load = originalLoad;

extension.activate({ subscriptions: [] });
const statusItem = state.statusItems[0];

function resetState() {
  state.terminals.length = 0;
  state.errors.length = 0;
  state.infos.length = 0;
  state.workspaceFolders.length = 0;
  state.activeTextEditor = undefined;
  state.config = {};
  state.dialogResult = undefined;
  statusItem.text = "";
  statusItem.tooltip = "";
  statusItem.command = "";
  statusItem.visible = false;
}

function makeTempDir(prefix = "claire-ext-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function makeWorkspace() {
  const root = makeTempDir();
  fs.mkdirSync(path.join(root, "app"));
  fs.writeFileSync(path.join(root, "init.cl"), "// init\n");
  return root;
}

function setWorkspace(root) {
  state.workspaceFolders.push({ uri: { fsPath: root } });
}

test.beforeEach(resetState);

test("activate registers all commands and creates the status bar item", () => {
  for (const id of [
    "claire.buildExec",
    "claire.buildLib",
    "claire.publishLib",
    "claire.runFile",
    "claire.install",
    "claire.installGlobal",
    "claire.installToolkit",
    "claire.buildProject",
  ]) {
    assert.equal(typeof state.commands[id], "function", id);
  }
  assert.ok(statusItem);
});

test("buildExec / buildLib / publishLib run claire in the module folder", async () => {
  const root = makeWorkspace();
  setWorkspace(root);

  await state.commands["claire.buildExec"]();
  assert.equal(state.terminals.at(-1).options.cwd, root);
  assert.equal(state.terminals.at(-1).texts[0], "claire -cm");

  await state.commands["claire.buildLib"]();
  assert.equal(state.terminals.at(-1).texts[0], "claire -cl");

  await state.commands["claire.publishLib"]();
  assert.equal(state.terminals.at(-1).texts[0], "claire -publish");
});

test("buildExec accepts an URI argument and claire.executablePath setting", async () => {
  const root = makeWorkspace();
  const file = path.join(root, "app", "main.cl");
  fs.writeFileSync(file, "// main\n");
  state.config = { executablePath: "/opt/my claire/claire" };

  await state.commands["claire.buildExec"]({ fsPath: file });

  assert.equal(state.terminals.at(-1).options.cwd, root);
  assert.equal(state.terminals.at(-1).texts[0], "'/opt/my claire/claire' -cm");
});

test("runFile saves a dirty .cl file and runs claire -f", async () => {
  const root = makeWorkspace();
  const file = path.join(root, "app", "main.cl");
  fs.writeFileSync(file, "// main\n");
  let saved = false;
  state.activeTextEditor = {
    document: {
      uri: { fsPath: file, scheme: "file" },
      isDirty: true,
      save: async () => {
        saved = true;
        return true;
      },
    },
  };

  await state.commands["claire.runFile"]();

  assert.equal(saved, true);
  assert.equal(state.terminals.at(-1).options.cwd, path.dirname(file));
  assert.equal(state.terminals.at(-1).texts[0], "claire -f 'main.cl'");
});

test("runFile rejects files that are not .cl", async () => {
  const root = makeWorkspace();
  const file = path.join(root, "app", "notes.txt");
  fs.writeFileSync(file, "text\n");
  state.activeTextEditor = {
    document: {
      uri: { fsPath: file, scheme: "file" },
      isDirty: false,
      save: async () => true,
    },
  };

  await state.commands["claire.runFile"]();

  assert.equal(state.terminals.length, 0);
  assert.match(state.errors.at(-1), /not a \.cl Claire file/);
});

test("buildProject runs the script generated from claire.project.json", async () => {
  const root = makeWorkspace();
  fs.writeFileSync(
    path.join(root, "claire.project.json"),
    JSON.stringify({
      env: { FOO: "a'b" },
      modules: [{ name: "app" }, { name: "lib", path: "app", lib: true }],
    })
  );
  setWorkspace(root);

  await state.commands["claire.buildProject"]();

  const terminal = state.terminals.at(-1);
  assert.equal(terminal.options.cwd, root);
  assert.match(terminal.texts[0], /^export FOO='a'\\''b' && cd '/);
  assert.match(terminal.texts[0], / -cls -ov -publish$/);
});

test("buildProject reports invalid project files", async () => {
  const root = makeWorkspace();
  fs.writeFileSync(path.join(root, "claire.project.json"), "{ invalid");
  setWorkspace(root);

  await state.commands["claire.buildProject"]();

  assert.equal(state.terminals.length, 0);
  assert.match(state.errors.at(-1), /Error reading claire\.project\.json/);
});

test("install commands wrap the install script in bash -c", async (t) => {
  if (process.platform === "win32") {
    t.skip("Unix install script");
    return;
  }

  await state.commands["claire.install"]();
  const local = state.terminals.at(-1).texts[0];
  assert.match(local, /^bash -c '/);
  assert.match(local, /xlclaire-v3\.8\.0\.tgz/);
  assert.match(local, /\$HOME\/\.local\/bin\/claire/);

  await state.commands["claire.installGlobal"]();
  const global = state.terminals.at(-1).texts[0];
  assert.match(global, /sudo make install/);
});

test("installToolkit clones ClaireToolKit in the selected folder", async () => {
  const root = makeTempDir();
  state.dialogResult = [{ fsPath: root }];

  await state.commands["claire.installToolkit"]();

  const terminal = state.terminals.at(-1);
  assert.equal(terminal.options.cwd, root);
  assert.equal(
    terminal.texts[0],
    "git clone 'https://github.com/expert-solutions-clariprint/ClaireToolKit.git'"
  );

  state.terminals.length = 0;
  state.dialogResult = undefined;
  await state.commands["claire.installToolkit"]();
  assert.equal(state.terminals.length, 0);
});

test("status bar shows the detected project or module", () => {
  const root = makeWorkspace();
  fs.writeFileSync(path.join(root, "claire.project.json"), "{}");
  const file = path.join(root, "app", "main.cl");
  fs.writeFileSync(file, "// main\n");
  state.activeTextEditor = {
    document: { uri: { fsPath: file, scheme: "file" } },
  };

  for (const listener of state.listeners.activeEditor) {
    listener(state.activeTextEditor);
  }
  assert.equal(statusItem.visible, true);
  assert.equal(statusItem.command, "claire.buildProject");
  assert.match(statusItem.text, /Claire: /);

  fs.unlinkSync(path.join(root, "claire.project.json"));
  for (const listener of state.listeners.activeEditor) {
    listener(state.activeTextEditor);
  }
  assert.equal(statusItem.visible, true);
  assert.equal(statusItem.command, "claire.buildExec");
  assert.match(statusItem.text, /Claire: /);
});
