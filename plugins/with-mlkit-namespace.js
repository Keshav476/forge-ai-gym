const { withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

/**
 * @react-native-ml-kit/image-labeling 2.0.0 predates AGP 8's required namespace.
 * Add it during prebuild so the native Android build does not fail with
 * "Namespace not specified" on a clean install.
 */
const withMlKitNamespace = (config) =>
  withDangerousMod(config, [
    "android",
    async (config) => {
      const buildGradle = path.join(
        config.modRequest.projectRoot,
        "node_modules",
        "@react-native-ml-kit",
        "image-labeling",
        "android",
        "build.gradle",
      );
      if (!fs.existsSync(buildGradle)) return config;
      const source = fs.readFileSync(buildGradle, "utf8");
      if (/namespace\s+["']/.test(source)) return config;
      const patched = source.replace(
        /android\s*\{/,
        'android {\n    namespace "com.rnmlkit.imagelabeling"',
      );
      if (patched !== source) fs.writeFileSync(buildGradle, patched);
      return config;
    },
  ]);

module.exports = withMlKitNamespace;
