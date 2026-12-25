# Change Log

All notable changes to the "claire-language" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]

- None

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
