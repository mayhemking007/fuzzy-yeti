import { convertBlob, AlreadyKepubError } from "./kepubify/index.js";

// One worker per conversion. Do not forward raw errors or archive paths.
self.onmessage = async ({ data }) => {
  try {
    let last = -1;
    const blob = await convertBlob(data, {
      dummyTitlepage: false,
      warn() {
        throw new Error("Lossy input");
      },
      progress(ratio) {
        const percent = Math.floor(ratio * 100);
        if (percent > last) {
          last = percent;
          self.postMessage({ percent });
        }
      },
    });
    self.postMessage({ blob });
  } catch (e) {
    self.postMessage({
      error: e instanceof AlreadyKepubError ? "already" : "failed",
    });
  }
};
