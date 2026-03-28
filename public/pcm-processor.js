/**
 * PCM Processor AudioWorklet
 * Runs in a separate thread. Captures mic audio, converts float32 → int16 PCM,
 * and sends 100ms chunks (1600 samples at 16kHz) to the main thread.
 */
class PCMProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.bufferSize = 1600; // 1600 samples = 100ms at 16kHz
    this.buffer = new Int16Array(this.bufferSize);
    this.framesRecorded = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const channelData = input[0]; // Mono

    for (let i = 0; i < channelData.length; i++) {
      const sample = Math.max(-1, Math.min(1, channelData[i]));
      this.buffer[this.framesRecorded] = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
      this.framesRecorded++;

      if (this.framesRecorded === this.bufferSize) {
        const payload = this.buffer.buffer.slice(0);
        this.port.postMessage(payload, [payload]);
        this.buffer = new Int16Array(this.bufferSize);
        this.framesRecorded = 0;
      }
    }
    return true;
  }
}

registerProcessor('pcm-processor', PCMProcessor);
