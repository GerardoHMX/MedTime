// La versión web lleva dentro esta configuración: al publicarla se quita la cuenta de Expo.
// EAS Build sí la necesita, así que se conserva en app.json.
module.exports = ({ config }) => {
  if (process.env.SIN_CUENTA_EXPO) delete config.owner;
  return config;
};
