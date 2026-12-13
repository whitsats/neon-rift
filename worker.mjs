// Minimal Worker for Freebuff Sites: serve the static build in site/.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
