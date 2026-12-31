# DSH plugin conventions

The plugin in this repository follows the DeepSeek Harness (DSH) bundle and plugin conventions
for DSH `0.4.0-rc.1`. This page is a practical summary for reviewers and
contributors, not a replacement for the upstream specification. The installed
DSH documentation and package sources are authoritative.

## 1. Bundle manifest

A DSH bundle is an ESM Node package whose `package.json` declares a patch layer:

```json
{
  "name": "@local/example",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "description": "Short, plain-text description.",
  "exports": {
    ".": "./index.js",
    "./client": "./client.js",
    "./icon": "./icon.svg",
    "./locale/*.json": "./locale/*.json",
    "./package.json": "./package.json"
  },
  "files": ["index.js", "client.js", "cordis.patch.yml", "icon.svg", "locale/*.json", "README.md"],
  "engines": { "dsh": "^0.4.0-rc.1" },
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": { "platform": "web", "immediately": true, "inject": ["..."] }
  }
}
```

- `dsh.bundle.patch` is required. It names the patch file that inserts the
  bundle's plugin rows.
- `dsh.client` describes a Web Client half. `platform: "web"` restricts it to
  the Web UI, `immediately` controls early loading, and `inject` lists the
  client module packages the entry depends on. `external` (when needed) names
  non-baseline runtime imports supplied by the host.
- `exports` should expose the package root, `./client`, `./locale/*.json`, the
  manifest itself, and `./icon` when an icon is supplied. A local bundle that
  omits `./package.json` loses manifest-based title/description fallback.
- `files` should contain everything needed at install time: runtime code, the
  patch, locales, icon, README, and third-party notices/licenses. Linked local
  directories are not filtered by `files`, so check the directory contents
  before publishing.
- Declare the DSH range the bundle was built for in `engines.dsh`; this plugin
  declares `^0.4.0-rc.1`.
- Keep DSH-provided packages out of `dependencies`; bundle or declare only what
  the plugin actually needs. Some plugins need no runtime dependencies, while
  others declare `@deepseek-ai/schemastery` for a Host Config schema.
- Third-party bundles must not use `@deepseek`, `@deepseek-ai`,
  `@deepseek-harness`, or similar identifiers that imply an official release.
  Use a local scope such as `@local/<plugin>`.

## 2. Patch layer

`cordis.patch.yml` is a top-level YAML array. An insert entry adds plugin rows:

```yaml
- insert:
    - id: example
      name: '@local/example'
      config:
        enabledFor: web
```

- Row ids and package names must be unique.
- A matching override replaces the complete `config`; keep defaults in the
  patch row or in the plugin's `Config` schema.
- The Host row owns the package's Host half. The bundle's Client half is loaded
  from the package's `./client` export by `dsh.client`, not by a separate row.

## 3. Host half

The package root (`index.js`) exports one of these forms:

1. `export async function apply(ctx, config)`, with optional `export const inject`
   and optional `export const Config`; or
2. a Cordis service class as the default export.

Do not mix the forms. Register every resource from `apply` with `ctx.effect` or
`ctx.on`, and return or let those effects own cleanup. Required services belong
in `inject`; optional services are reached with `ctx.get` or `ctx.inject`.

Configuration read from a row is validated by the exported `Config` schema.
Use `@deepseek-ai/schemastery` for schema definition where the plugin needs it.
Keep Client-facing Remote data safe: credentials, tokens, and private paths stay
on the Host.

## 4. Client half

The `./client` artifact is a browser module loaded by DSH's Client module
loader. It registers a lazy factory whose id equals the package name:

```js
window.__ModuleLoader__.load({
  id: '@local/example',
  factory(require) {
    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        // register slots, styles, listeners, and locale dictionaries here
      },
    }
  },
})
```

- React comes from the browser module table; do not include a second React or a
  CDN/UMD script. Declare non-baseline runtime imports under
  `dsh.client.external`.
- Keep the factory free of side effects. Register styles, timers, listeners, and
  other resources inside `apply` with `ctx.effect` or `ctx.on`, and return
  cleanup from those effects.
- Add UI through an allocated slot using `ctx.slots.inject` and
  `ctx.slots.register`. Do not replace the application root.
- Route visible text through the Client locale service. Inherit the Host theme
  for containers and controls; use theme tokens rather than fixed colors for
  DSH UI.
- HMR can update an open page only when the runtime watcher is active. Otherwise
  a page refresh or profile recomposition is required.

## 5. Display metadata

Plugin Manager and Settings read metadata without activating the plugin.

- Provide localized `locale/*.json` files with plain-text `meta.title` and
  `meta.description`. Avoid links, markup, images, and promotional details in
  these fields.
- Export `./locale/*.json` and `./icon`. The icon should be a self-contained SVG,
  normally `36×36` with the subject occupying about 18–22 units, no tile or
  background, no scripts/styles/animation, and readable in both light and dark
  themes. Keep the icon below 256 KiB. An unavailable or invalid icon falls back
  to default artwork, so do not rely on that fallback.
- `meta.detail` is optional. When present, it names a Markdown document that
  contains one feature image and is served in place of the README. When absent,
  the package README is the detail page. The plugin in this repository uses the
  README fallback and does not declare `meta.detail`.
- Include icon, locale, and detail resources in `files`. Keep third-party
  artwork licenses with the package and record them in
  `THIRD_PARTY_NOTICES.md`.

## 6. Packaging, privacy, and secrets

- Do not commit `node_modules`, credentials, browser sessions, account data,
  access tokens, API keys, private server addresses, or personal filesystem
  paths. Use environment or DSH credential references at runtime.
- Prefer `pnpm install --frozen-lockfile` in CI when a lockfile is present.
- For local linked installs, the package directory is not filtered by
  `files` when it is served. Check the actual directory, not only the manifest.
- Keep the plugin's runtime dependency set minimal. Development dependencies
  used for tests and artwork generation belong in `devDependencies`.
- If a plugin needs an API key, read it on the Host through DSH's credentials
  service or an allowed environment reference. Never send the key to the
  browser. If a Host HTTP route exposes derived data, require an authenticated
  owner connection.

## 7. Install and verify

Install a local bundle from **Plugins → Add plugin** or with
`plugin_manager` action `install_bundle` and the directory's absolute path.
Because these directories are linked rather than copied by the profile, install
their runtime dependencies in the package directory first when needed:

```sh
pnpm install
```

After installation:

1. Check that the package-manager result reports `application: applied` and no
   warnings.
2. Run `node --check` on the Host and Client JavaScript and run the plugin's
   tests (`pnpm test` when the package defines a test script).
3. Confirm the live Host row and Client slot registration. For Web plugins,
   verify the affected slot rather than only the plugin list.
4. Verify title, description, icon, and the detail page in the user's locale.
   Browser-rendered checks may be unavailable in a headless environment; report
   that limitation rather than claiming visual verification.
5. Refresh the Web UI after a Client change; recompose or restart the profile
   when the runtime reports that HMR did not apply the change.

## 8. Compliance checklist

- [ ] `package.json` declares `dsh.bundle.patch`, a unique package name, and
  `engines.dsh`.
- [ ] `cordis.patch.yml` inserts the Host row with a unique id and only the
  intended configuration.
- [ ] The Host entry exports `apply` (or a service) and declares required
  injections.
- [ ] The Client entry registers through the DSH module loader and adds UI only
  to an allocated slot.
- [ ] `locale/*.json` includes localized `meta.title` and `meta.description`.
- [ ] `./locale/*.json`, `./icon`, and `./package.json` are exported; the icon is
  valid and included in `files`.
- [ ] The README or a declared detail document explains usage and limitations.
- [ ] Runtime dependencies are minimal and installed for local linked use.
- [ ] Syntax checks and tests pass.
- [ ] No secrets, credentials, personal data, or `node_modules` are committed.
- [ ] Third-party licenses are included and referenced.
- [ ] Installation and live UI verification are performed and documented.
