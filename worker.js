// Temporary: serves the static site only. Removed in the next commit.
export default {
  async fetch(request) {
    return new Response("Not found", { status: 404 });
  },
};
