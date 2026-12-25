# Claire language support

Syntax highlighting and tooling support for the Claire language.

## Links

- **Official website:** [claire-language.com](https://claire-language.com/)
- **Documentation / manual:** [claire-language.com/manual](https://claire-language.com/manual/)
- **Download / install Claire:** [Claire releases](https://github.com/expert-solutions-clariprint/Claire/releases/latest)
- **Source code:** [github.com/expert-solutions-clariprint/Claire](https://github.com/expert-solutions-clariprint/Claire)
- **VS Code extension repository:** [github.com/expert-solutions-clariprint/claire-vscode](https://github.com/expert-solutions-clariprint/claire-vscode)
- **ClaireToolKit modules:** [github.com/expert-solutions-clariprint/ClaireToolKit](https://github.com/expert-solutions-clariprint/ClaireToolKit)

## Features

- Claire syntax highlighting
- Highlighting for strings, characters, and formats
- Snippets for classes, methods, rules, loops and common expressions
- VS Code commands to run, build and publish modules
- Project build from `claire.project.json` (with validation and autocompletion)
- Local or global Claire installation from VS Code
- Status bar item showing the detected Claire module or project

## Claire modules

If a folder contains an init.cl file, it is a module. You can build it with:

- claire -cm to build an executable
- claire -cl to build a library

The VS Code commands search the nearest parent folder that contains init.cl.

## Claire projects (claire.project.json)

A project can be described by a `claire.project.json` file at its root. The
`Claire: build project` command finds the nearest project file in the parent
folders, exports the declared environment variables and builds every module in
order (stopping on the first failure). The file is validated and autocompleted
by the extension.

```json
{
  "env": {
    "CLAIRE_HOME": "/opt/claire"
  },
  "command-options": "-s 8 0",
  "modules": [
    { "name": "myModule" },
    { "name": "myLib", "path": "libs/myLib", "lib": true }
  ]
}
```

- `env`: environment variables exported before the build.
- `command-options`: extra options passed to `claire` for every module.
- `modules`: modules to build, in order.
  - `name`: module name (required).
  - `path`: module directory relative to the project file (defaults to `name`).
  - `lib`: build as a library (`-cls -ov -publish`) instead of an executable (`-cm`).

## VS Code commands

Command palette:

- Claire: build module as executable
  - Runs `claire -cm` in the module folder.
- Claire: build module as library
  - Runs `claire -cl` in the module folder.
- Claire: publish module as library
  - Runs `claire -publish` in the module folder.
- Claire: run current file
  - Saves the current `.cl` file and runs `claire -f <file>` in its folder.
- Claire: install Claire (local)
  - Downloads Claire v3.8.0, builds, and installs into `$HOME/.local`.
  - Links the binary into `$HOME/.local/bin/claire`.
  - Reminds you to add `$HOME/.local/bin` to PATH.
- Claire: install Claire (global - all users)
  - Downloads Claire v3.8.0, builds, and installs globally (prompts for `sudo`).
- Claire: install Claire Toolkit
  - Clones the ClaireToolKit repository in a folder of your choice.
- Claire: build project
  - Builds the modules declared in the nearest parent `claire.project.json` (supports `env`, `modules`, `command-options`, `lib`).

The build, publish and project commands are also available from the Explorer context menu.

## Installing Claire manually

Download the latest release from GitHub: [Claire releases](https://github.com/expert-solutions-clariprint/Claire/releases/latest) (currently `v3.8.0`, `xlclaire-v3.8.0.tgz`).

Quick start from [claire-language.com](https://claire-language.com/):

```sh
curl -LO https://github.com/expert-solutions-clariprint/Claire/releases/download/v3.8.0/xlclaire-v3.8.0.tgz
tar -xzf xlclaire-v3.8.0.tgz && cd xlclaire-v3.8.0
./configure && make
sudo make install   # installs the claire command in /usr/local/bin
claire
```

## Snippets

Type one of the following prefixes in a `.cl` file and press `Tab`:

`<:` (or `classdef`), `method`, `rule`, `for`, `let`, `if`, `exists`, `some`, `printf`, `branch`, `try`, `store`.

Snippet prefixes are only triggers and are replaced when the snippet is inserted. For example, `<:` expands to `Name <: thing(slot:integer = 0)` — there is no `class` keyword in CLAIRE.

## Prerequisites

- `curl`, `make`, `tar`, and a C++ build environment (Linux and macOS; automatic installation is not supported on Windows).

## Settings

- `claire.executablePath` (default: `claire`): path or command name of the Claire executable used to run, build and publish modules (for example `/Users/me/.local/bin/claire`).

## Publishing a release

Releases are published by the GitHub Actions workflow `.github/workflows/publish.yml`.

Prerequisite: add a `VSCE_PAT` repository secret containing an Azure DevOps Personal Access Token with the **Marketplace > Manage** scope for the `EXPERT-SOLUTIONS-SARL` publisher.

1. Update `CHANGELOG.md` and `README.md`.
2. Bump the version and push a tag matching `package.json`:

```sh
npm version patch --no-git-tag-version
git add package.json CHANGELOG.md README.md
git commit -m "release: v0.1.3"
git tag v0.1.3
git push origin main v0.1.3
```

The workflow checks that the tag matches `package.json`, runs the tests, packages a single `.vsix`, publishes it to the VS Code Marketplace, creates a GitHub Release with the `.vsix` attached, and uploads the `.vsix` as a workflow artifact.

You can also run the workflow manually (Actions → Publish → Run workflow): tick `publish` to publish the current `package.json` version to the Marketplace without creating a tag; otherwise it only runs the tests and packages the `.vsix`.

## Known issues

None at the moment.

## Release notes

### 0.0.1

Initial release.

### 0.0.2

Minor updates.

### 0.0.3

- Add local and global Claire installation commands.
- Find the nearest parent folder containing init.cl.
- Add a command icon for the build exec command.

### 0.0.4

- Add `Claire: build project` command and JSON schema for `claire.project.json`.
- Update Claire installation to v3.8.0 and install the local binary in `$HOME/.local/bin`.
- Improve grammar highlighting and shell quoting, stop project builds on first failure.
- Add website, documentation and installation links.

### 0.1.0

- Add `Claire: run current file` command and Explorer context menus.
- Add CLAIRE snippets, status bar module/project indicator and comment continuation.
- Implement `Claire: install Claire Toolkit` (clones ClaireToolKit).
- Check prerequisites before installing Claire; wrap the install script in `bash -c`.
- Refactor pure logic into `lib/claire.js`, add unit tests and a GitHub Actions CI workflow.

### 0.1.1

- Add `claire.executablePath` setting to use a custom Claire executable.
- Add extension integration tests and a GitHub Actions publish workflow.

### 0.1.2

- Fix the misleading `class` snippet prefix: use `<:` (or `classdef`) instead, since `class` is not a CLAIRE keyword.
