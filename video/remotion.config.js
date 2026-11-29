const {Config} = require('@remotion/cli/config');
Config.setEntryPoint('./src/index.jsx');
// CRF 26: texto de la web legible y render completo de 4:28 en un tamaño razonable.
Config.setCrf(26);
Config.setOverwriteOutput(true);
