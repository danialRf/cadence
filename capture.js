class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.port.onmessage = () => {
      if (this.i) this.port.postMessage(this.a.slice(0, this.i));
      this.i = 0;
      this.finished = true;
      this.port.postMessage(null);
    };
    this.a = new Float32Array(1024);
    this.i = 0;
  }
  process(inputs) {
    if (this.finished) return false;
    const data = inputs[0][0];
    if (data)
      for (const sample of data) {
        this.a[this.i++] = sample;
        if (this.i === this.a.length) {
          this.port.postMessage(this.a);
          this.i = 0;
        }
      }
    return true;
  }
}
registerProcessor("capture", Capture);
