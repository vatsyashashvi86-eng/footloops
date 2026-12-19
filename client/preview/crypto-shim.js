// Only what server/api.js needs from Node's crypto in the preview
module.exports = {
  randomBytes: (n) => {
    const hex = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
    return { toString: () => hex };
  },
};
