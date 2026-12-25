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
- VS Code commands to build and publish modules
- Local or global Claire installation from VS Code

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
- Claire: install Claire (local)
  - Downloads Claire, builds, and installs into `$HOME/.local`.
  - Reminds you to add `$HOME/.local/bin` to PATH.
- Claire: install Claire (global - all users)
  - Downloads Claire, builds, and installs globally (prompts for `sudo`).
- Claire: build project
  - Builds the modules declared in the nearest parent `claire.project.json` (supports `env`, `modules`, `command-options`, `lib`).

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

## Prerequisites

- `curl`, `make`, `tar`, and a C build environment.

## Settings

No specific settings.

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
