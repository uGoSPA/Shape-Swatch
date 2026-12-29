# Share the Swatch Board module via root npm workspaces

`vanilla/` and `preact/` implement the same Shape Swatch domain across two UI adapters, and keeping them isolated caused duplicated state logic and behavioral drift (missing Vanilla undo/redo controls, a broken Vanilla delete-redo path, and mismatched validation/generation bounds). We adopt root npm workspaces with a shared `core/` package so both adapters consume one **Swatch Board** module and one Vitest test suite across a single seam.

## Considered Options

- **Keep `vanilla/` and `preact/` completely standalone**: preserves zero cross-directory coupling as independent framework demos, but forces every domain rule and bug fix to be implemented and tested twice.
- **Relative imports (`../shared/`) without workspaces**: avoids a root `package.json`, but complicates TypeScript path resolution, Vite `fs.allow` configuration, and unified test execution.

## Consequences

- Dependencies are installed from the repository root (`npm install`) instead of separately inside `vanilla/` and `preact/`, and `README.md` setup commands will be updated to match.
