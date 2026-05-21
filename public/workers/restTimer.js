let interval = null;
let remaining = 0;

self.onmessage = function (e) {
  const { type, seconds } = e.data;

  if (type === "start") {
    if (interval) clearInterval(interval);
    remaining = seconds;
    self.postMessage({ type: "tick", remaining });

    interval = setInterval(() => {
      remaining -= 1;
      self.postMessage({ type: "tick", remaining });

      if (remaining <= 0) {
        clearInterval(interval);
        interval = null;
        self.postMessage({ type: "done" });
      }
    }, 1000);
  }

  if (type === "stop") {
    if (interval) clearInterval(interval);
    interval = null;
    remaining = 0;
  }

  if (type === "adjust") {
    remaining = Math.max(0, remaining + seconds);
    self.postMessage({ type: "tick", remaining });
  }
};
