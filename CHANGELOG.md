# Change Log

All notable changes to the "claire-language" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]

- Improve the Publish workflow: check tag/version consistency, package a single versioned VSIX, publish it via `--packagePath`, create a GitHub Release with the VSIX, and add a manual `publish` input.

## [v0.1.2]

- Fix the misleading `class` snippet prefix: use `<:` (or `classdef`) instead, since `class` is not a CLAIRE keyword.

## [v0.1.1]

- Add `claire.executablePath` setting to use a custom Claire executable.
- Add extension integration tests and a GitHub Actions publish workflow.

## [v0.1.0]

- Add `Claire: run current file` command and Explorer context menus.
- Add CLAIRE snippets and comment continuation on Enter.
- Add a status bar item showing the detected Claire module or project.
- Implement `Claire: install Claire Toolkit` (clones ClaireToolKit).
- Check prerequisites before installing Claire and wrap the install script in `bash -c`.
- Refactor pure logic into `lib/claire.js`, add unit tests and a GitHub Actions CI workflow.
- Add homepage, bugs and keywords metadata to `package.json`.

## [v0.0.4]

- Add `Claire: build project` command for `claire.project.json` projects.
- Add JSON schema validation for `claire.project.json`.
- Update Claire installation commands to v3.8.0 and install the local binary in `$HOME/.local/bin`.
- Quote shell arguments and stop project builds on the first failure.
- Allow commands to run from the workspace folder when no editor is open.
- Improve grammar highlighting (functions, booleans, `unknown`, `integer`).
- Add website, documentation and installation links to the README.

## [v0.0.3]

- Add local and global Claire installation commands.
- Add Claire toolkit installation command.
- Allow module commands to locate the nearest parent folder with init.cl.
- Add command icon for Claire build exec.
