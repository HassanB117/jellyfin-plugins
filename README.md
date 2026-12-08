# Jellyfin Plugin Repository

Central Jellyfin plugin repository for HassanB117's Jellyfin plugins.

## Add to Jellyfin

1. Open **Dashboard → Plugins → Manage Repositories** (gear icon).
2. Click **+** to add a repository.
3. Set **Repository Name** to `HassanB117 Plugins` (or any name you prefer).
4. Set **Repository URL** to:

```text
https://raw.githubusercontent.com/HassanB117/jellyfin-plugins/main/manifest.json
```

5. Save, then install plugins from **Dashboard → Plugins → Catalog**.

Jellyfin's built-in **Update Plugins** scheduled task checks `manifest.json` automatically and installs updates on the next server restart.

## Automatic Updates from Plugin Repositories

Each plugin repository builds its own `.zip` package and publishes a GitHub Release, then sends a `plugin-release` `repository_dispatch` event to this repository.

To connect a plugin repository:

1. Create a fine-grained GitHub Personal Access Token scoped **only** to `HassanB117/jellyfin-plugins` with **Contents: Read and write** permission.
2. Add it as a repository secret named `PLUGIN_REPO_TOKEN` in each plugin repository.
3. Dispatch the release metadata from the plugin's release workflow to `repos/HassanB117/jellyfin-plugins/dispatches` with `event_type: "plugin-release"`.
