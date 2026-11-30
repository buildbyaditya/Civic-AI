"use client";

import {
  GoogleGenAI,
  Modality,
  type FunctionCall,
  type FunctionDeclaration,
  type LiveServerMessage,
  type Session,
} from "@google/genai";

export type LivePersona = "citizen_reporter" | "municipality_sarthi";

export type LiveConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "needs_key"
  | "error";

export interface LiveTranscriptItem {
  id: string;
  role: "user" | "model" | "tool" | "system";
  text: string;
  timestamp: string;
}

export interface LiveSessionOptions {
  persona: LivePersona;
  cityId: string;
  locale: "en" | "hi";
  apiKeyOverride?: string;
  officerName?: string;
  locationContext?: {
    lat: number;
    lng: number;
    address?: string;
    landmark?: string;
  };
  reportsSummary?: string;
  enableCamera?: boolean;
  videoElement?: HTMLVideoElement | null;
  onStateChange: (state: LiveConnectionState, message?: string) => void;
  onTranscript: (item: LiveTranscriptItem) => void;
  onInterimUserText?: (text: string) => void;
  onToolCall: (call: FunctionCall) => Promise<Record<string, unknown>> | Record<string, unknown>;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

function base64ToInt16Array(b64: string): Int16Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
}

function downsampleTo16kPcm(input: Float32Array, sourceRate: number): Int16Array {
  if (sourceRate === 16000) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }
  const ratio = sourceRate / 16000;
  const outLength = Math.max(1, Math.floor(input.length / ratio));
  const out = new Int16Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += input[j];
      count++;
    }
    const sample = count > 0 ? sum / count : input[start] ?? 0;
    const clamped = Math.max(-1, Math.min(1, sample));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return out;
}

function nowTime(): string {
  return new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatHumanActionSummary(call: FunctionCall): string {
  const args = (call.args ?? {}) as Record<string, unknown>;
  if (call.name === "fill_civic_report") {
    const title = typeof args.title === "string" ? args.title : "detected civic issue";
    return `Auto-filled report card for "${title}".`;
  }
  if (call.name === "update_ward_case") {
    const caseId = typeof args.caseId === "string" ? args.caseId : "ward ticket";
    const actionMap: Record<string, string> = {
      acknowledge: "acknowledged",
      dispatch_crew: "dispatched field crew for",
      upload_verified_proof: "verified cleanup proof for",
      close_case: "closed",
    };
    const verb = actionMap[String(args.action ?? "")] ?? "updated";
    return `Civic AI Sarthi ${verb} ${caseId}.`;
  }
  if (call.name === "filter_ward_queue") {
    const filterMap: Record<string, string> = {
      needs_action: "cases needing action",
      all: "all ward reports",
      awaiting_close: "cases awaiting closure",
      resolved: "resolved cases",
    };
    return `Filtered ward queue to ${filterMap[String(args.filter ?? "")] ?? "selected view"}.`;
  }
  return "Completed live workspace action.";
}

/**
 * Real-time bidirectional voice & camera WebSocket client for Civic AI Live and Civic AI Sarthi.
 */
export class CivicLiveClient {
  private session: Session | null = null;
  private micStream: MediaStream | null = null;
  private camStream: MediaStream | null = null;
  private inputCtx: AudioContext | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private playbackCtx: AudioContext | null = null;
  private nextPlaybackTime = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private videoTimer: ReturnType<typeof setInterval> | null = null;
  private micMuted = false;
  private options: LiveSessionOptions | null = null;
  private outputBuffer = "";
  private inputBuffer = "";

  async connect(options: LiveSessionOptions): Promise<boolean> {
    this.disconnect();
    this.options = options;
    options.onStateChange("connecting", "Opening secure Civic AI Live session...");

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (options.apiKeyOverride?.trim()) {
        headers["x-civic-ai-key"] = options.apiKeyOverride.trim();
      }

      const tokenResp = await fetch("/api/v1/gemini/live-token", {
        method: "POST",
        headers,
        body: JSON.stringify({
          persona: options.persona,
          cityId: options.cityId,
          locale: options.locale,
          officerName: options.officerName,
          locationContext: options.locationContext,
          reportsSummary: options.reportsSummary,
        }),
      });

      const tokenJson = (await tokenResp.json()) as {
        configured?: boolean;
        token?: string;
        sessionModel?: string;
        systemInstruction?: string;
        functionDeclarations?: FunctionDeclaration[];
        reason?: string;
        error?: string;
      };

      if (!tokenJson.configured) {
        options.onStateChange(
          "needs_key",
          tokenJson.reason || "Add your Civic AI API key in Settings to activate live sessions."
        );
        return false;
      }

      if (!tokenResp.ok || !tokenJson.token) {
        options.onStateChange(
          "error",
          tokenJson.error || "Could not authenticate live session. Check your key in Settings."
        );
        return false;
      }

      this.playbackCtx = new AudioContext({ sampleRate: 24000 });
      this.nextPlaybackTime = this.playbackCtx.currentTime;

      const ai = new GoogleGenAI({
        apiKey: tokenJson.token,
        httpOptions: { apiVersion: "v1alpha" },
      });

      const internalModel = tokenJson.sessionModel || "gemini-3.8-live";

      options.onStateChange("connecting", "Connecting live audio & camera stream...");

      this.session = await ai.live.connect({
        model: internalModel,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: tokenJson.systemInstruction
            ? { parts: [{ text: tokenJson.systemInstruction }] }
            : undefined,
          tools: tokenJson.functionDeclarations
            ? [{ functionDeclarations: tokenJson.functionDeclarations }]
            : undefined,
        },
        callbacks: {
          onopen: () => {
            options.onStateChange("connected", "Civic AI Live connected");
            options.onTranscript({
              id: `sys-${Date.now()}`,
              role: "system",
              text:
                options.persona === "citizen_reporter"
                  ? "Civic AI Live is active. Speak or point your camera at a street, water, drainage, waste, or air hazard — details will fill automatically."
                  : "Civic AI Sarthi Live is active. Ask for today's brief, water or air alerts, or speak a crew dispatch order.",
              timestamp: nowTime(),
            });
          },
          onmessage: (msg: LiveServerMessage) => {
            void this.handleServerMessage(msg);
          },
          onerror: () => {
            options.onStateChange("error", "Live connection interrupted. Try reconnecting or verify your key in Settings.");
          },
          onclose: () => {
            this.stopMediaOnly();
            options.onStateChange("idle", "Live session ended.");
          },
        },
      });

      await this.startMicrophone();
      if (options.enableCamera && options.videoElement) {
        await this.startCamera(options.videoElement);
      }

      return true;
    } catch {
      options.onStateChange(
        "error",
        "Could not start Civic AI Live session. Verify your saved API key in Settings."
      );
      this.disconnect();
      return false;
    }
  }

  private async handleServerMessage(msg: LiveServerMessage) {
    const opts = this.options;
    if (!opts) return;

    const sc = msg.serverContent;
    if (sc) {
      if (sc.interrupted) {
        this.clearAudioPlaybackQueue();
      }

      if (sc.modelTurn?.parts) {
        for (const part of sc.modelTurn.parts) {
          if (part.inlineData?.data) {
            this.enqueuePcm24kAudio(part.inlineData.data);
          }
        }
      }

      if (sc.interimInputTranscription?.text) {
        opts.onInterimUserText?.(sc.interimInputTranscription.text);
      }
      if (sc.inputTranscription?.text) {
        this.inputBuffer += sc.inputTranscription.text;
        opts.onInterimUserText?.(this.inputBuffer);
      }

      if (sc.outputTranscription?.text) {
        this.outputBuffer += sc.outputTranscription.text;
      }

      if (sc.turnComplete) {
        if (this.inputBuffer.trim()) {
          opts.onTranscript({
            id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: "user",
            text: this.inputBuffer.trim(),
            timestamp: nowTime(),
          });
          this.inputBuffer = "";
          opts.onInterimUserText?.("");
        }
        if (this.outputBuffer.trim()) {
          opts.onTranscript({
            id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: "model",
            text: this.outputBuffer.trim(),
            timestamp: nowTime(),
          });
          this.outputBuffer = "";
        }
      }
    }

    if (msg.toolCall?.functionCalls && this.session) {
      for (const call of msg.toolCall.functionCalls) {
        try {
          const result = await opts.onToolCall(call);
          // Human-friendly action message — NEVER display raw internal function names
          opts.onTranscript({
            id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: "tool",
            text: formatHumanActionSummary(call),
            timestamp: nowTime(),
          });
          this.session?.sendToolResponse({
            functionResponses: [
              {
                id: call.id,
                name: call.name,
                response: result,
              },
            ],
          });
        } catch (err) {
          this.session?.sendToolResponse({
            functionResponses: [
              {
                id: call.id,
                name: call.name,
                response: {
                  ok: false,
                  error: err instanceof Error ? err.message : "Action could not be completed",
                },
              },
            ],
          });
        }
      }
    }
  }

  private enqueuePcm24kAudio(base64Pcm: string) {
    if (!this.playbackCtx) return;
    if (this.playbackCtx.state === "suspended") {
      void this.playbackCtx.resume();
    }
    const pcm16 = base64ToInt16Array(base64Pcm);
    if (pcm16.length === 0) return;

    const float32 = new Float32Array(pcm16.length);
    for (let i = 0; i < pcm16.length; i++) {
      float32[i] = pcm16[i] / 32768;
    }

    const buffer = this.playbackCtx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const src = this.playbackCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.playbackCtx.destination);

    const startAt = Math.max(this.playbackCtx.currentTime, this.nextPlaybackTime);
    src.start(startAt);
    this.nextPlaybackTime = startAt + buffer.duration;
    this.activeSources.push(src);
    src.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== src);
    };
  }

  private clearAudioPlaybackQueue() {
    for (const s of this.activeSources) {
      try {
        s.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    this.activeSources = [];
    if (this.playbackCtx) {
      this.nextPlaybackTime = this.playbackCtx.currentTime;
    }
  }

  private async startMicrophone() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      this.inputCtx = new AudioContext();
      const source = this.inputCtx.createMediaStreamSource(this.micStream);
      const processor = this.inputCtx.createScriptProcessor(4096, 1, 1);
      this.processorNode = processor;

      processor.onaudioprocess = (event) => {
        if (!this.session || this.micMuted) return;
        const floatData = event.inputBuffer.getChannelData(0);
        const pcm16 = downsampleTo16kPcm(floatData, this.inputCtx?.sampleRate ?? 48000);
        const b64 = uint8ToBase64(new Uint8Array(pcm16.buffer));
        try {
          this.session.sendRealtimeInput({
            audio: {
              data: b64,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } catch {
          // Ignore closed socket race
        }
      };

      source.connect(processor);
      processor.connect(this.inputCtx.destination);
    } catch {
      this.options?.onTranscript({
        id: `sys-mic-${Date.now()}`,
        role: "system",
        text: "Microphone permission was declined — you can still type or stream camera frames below.",
        timestamp: nowTime(),
      });
    }
  }

  async startCamera(videoEl: HTMLVideoElement): Promise<boolean> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return false;
    try {
      this.camStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      videoEl.srcObject = this.camStream;
      await videoEl.play();

      const canvas = document.createElement("canvas");
      this.videoTimer = setInterval(() => {
        if (!this.session || videoEl.readyState < 2) return;
        const w = Math.min(640, videoEl.videoWidth || 640);
        const h = Math.round((w / (videoEl.videoWidth || 640)) * (videoEl.videoHeight || 480));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(videoEl, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.68);
        const base64 = dataUrl.split(",")[1];
        if (base64) {
          try {
            this.session.sendRealtimeInput({
              video: { data: base64, mimeType: "image/jpeg" },
            });
          } catch {
            // Ignore closed socket
          }
        }
      }, 1000);
      return true;
    } catch {
      return false;
    }
  }

  setMuted(muted: boolean) {
    this.micMuted = muted;
    if (muted && this.session) {
      try {
        this.session.sendRealtimeInput({ audioStreamEnd: true });
      } catch {
        // Ignore
      }
    }
  }

  sendText(text: string) {
    const clean = text.trim();
    if (!clean || !this.session) return;
    this.session.sendRealtimeInput({ text: clean });
    this.options?.onTranscript({
      id: `ut-${Date.now()}`,
      role: "user",
      text: clean,
      timestamp: nowTime(),
    });
  }

  captureCameraFrame(videoEl: HTMLVideoElement | null): string | null {
    if (!videoEl || videoEl.readyState < 2) return null;
    const canvas = document.createElement("canvas");
    canvas.width = videoEl.videoWidth || 640;
    canvas.height = videoEl.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.85);
  }

  private stopMediaOnly() {
    if (this.videoTimer) {
      clearInterval(this.videoTimer);
      this.videoTimer = null;
    }
    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode = null;
    }
    if (this.inputCtx) {
      void this.inputCtx.close();
      this.inputCtx = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.camStream) {
      this.camStream.getTracks().forEach((t) => t.stop());
      this.camStream = null;
    }
    this.clearAudioPlaybackQueue();
    if (this.playbackCtx) {
      void this.playbackCtx.close();
      this.playbackCtx = null;
    }
  }

  disconnect() {
    this.stopMediaOnly();
    if (this.session) {
      try {
        this.session.close();
      } catch {
        // Ignore
      }
      this.session = null;
    }
    this.outputBuffer = "";
    this.inputBuffer = "";
    this.micMuted = false;
  }
}
