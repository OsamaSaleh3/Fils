const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// @fils/release-signing';

const BLOCK = `
${MARKER}
def filsSigningFile = new File(rootDir, "../credentials/release.properties")
if (filsSigningFile.exists()) {
    def filsSigning = new Properties()
    filsSigningFile.withInputStream { filsSigning.load(it) }
    android.signingConfigs.create("filsRelease") {
        storeFile new File(rootDir, "../credentials/" + filsSigning["storeFile"])
        storePassword filsSigning["storePassword"]
        keyAlias filsSigning["keyAlias"]
        keyPassword filsSigning["keyPassword"]
    }
    android.buildTypes.release.signingConfig android.signingConfigs.filsRelease
}
`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (!cfg.modResults.contents.includes(MARKER)) cfg.modResults.contents += BLOCK;
    return cfg;
  });
};
