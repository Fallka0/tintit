import { defineConfig } from "wxt";

export default defineConfig({
  manifest: {
    name: "Tintit — themes for FACEIT",
    short_name: "Tintit",
    description:
      "Open-source themes for FACEIT. No ads, no tracking. Not affiliated with FACEIT.",
    permissions: ["storage", "alarms"],
    host_permissions: ["*://*.faceit.com/*", "https://tintit.planary.ch/*"],
    web_accessible_resources: [
      { resources: ["bg/*", "fonts/*"], matches: ["*://*.faceit.com/*"] },
    ],
    homepage_url: "https://tintit.planary.ch",
    browser_specific_settings: {
      gecko: {
        id: "tintit@fallka0.github.io",
        // Tintit collects nothing.
        data_collection_permissions: { required: ["none"],
          optional: ["technicalAndInteraction"] },
      },
    },
  },
});
