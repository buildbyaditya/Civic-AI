"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { FunctionCall } from "@google/genai";
import {
  Camera,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Send,
  Settings,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import { useCivic } from "@/lib/store";
import {
  CivicLiveClient,
  type LiveConnectionState,
  type LivePersona,
  type LiveTranscriptItem,
} from "@/lib/gemini-live-client";

interface CivicLivePanelProps {
  persona: LivePersona;
  cityId: string;
  locale: "en" | "hi";
  officerName?: string;
  locationContext?: {
    lat: number;
    lng: number;
    address?: string;
    landmark?: string;
  };
  reportsSummary?: string;
  allowCamera?: boolean;
  layout?: "stacked" | "banner";
  onToolCall: (call: FunctionCall) => Promise<Record<string, unknown>> | Record<string, unknown>;
  onCaptureSnapshot?: (dataUrl: string) => void;
  onFallbackPrompt?: (spokenOrTypedText: string) => Promise<string | void>;
}

interface SpeechRecognitionMinimal {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function GeminiLivePanel({
  persona,
  cityId,
  locale,
  officerName,
  locationContext,
  reportsSummary,
  allowCamera = false,
  layout = "stacked",
  onToolCall,
  onCaptureSnapshot,
  onFallbackPrompt,
}: CivicLivePanelProps) {
  const { apiKeys } = useCivic();
  const clientRef = useRef<CivicLiveClient | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [connState, setConnState] = useState<LiveConnectionState>("idle");
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(allowCamera);
  const [transcript, setTranscript] = useState<LiveTranscriptItem[]>([]);
  const [interimText, setInterimText] = useState("");
  const [textInput, setTextInput] = useState("");
  const [browserVoiceListening, setBrowserVoiceListening] = useState(false);

  useEffect(() => {
    const client = new CivicLiveClient();
    clientRef.current = client;
    return () => {
      client.disconnect();
    };
  }, []);

  const handleStartLive = async () => {
    if (!clientRef.current) return;
    setMuted(false);
    await clientRef.current.connect({
      persona,
      cityId,
      locale,
      apiKeyOverride: apiKeys.civicAiApiKey || undefined,
      officerName,
      locationContext,
      reportsSummary,
      enableCamera: allowCamera && cameraOn,
      videoElement: videoRef.current,
      onStateChange: (state, message) => {
        setConnState(state);
        if (message) setStatusMsg(message);
      },
      onTranscript: (item) => {
        setTranscript((prev) => [...prev.slice(-14), item]);
      },
      onInterimUserText: (t) => setInterimText(t),
      onToolCall,
    });
  };

  const handleStopLive = () => {
    clientRef.current?.disconnect();
    setConnState("idle");
    setStatusMsg("Session closed.");
    setInterimText("");
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    clientRef.current?.setMuted(next);
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = textInput.trim();
    if (!q) return;
    setTextInput("");

    if (connState === "connected" && clientRef.current) {
      clientRef.current.sendText(q);
      return;
    }

    if (onFallbackPrompt) {
      setTranscript((prev) => [
        ...prev.slice(-12),
        {
          id: `fb-u-${Date.now()}`,
          role: "user",
          text: q,
          timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      const reply = await onFallbackPrompt(q);
      if (reply) {
        setTranscript((prev) => [
          ...prev.slice(-12),
          {
            id: `fb-m-${Date.now()}`,
            role: "model",
            text: reply,
            timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      }
    }
  };

  const handleBrowserVoiceFallback = () => {
    if (typeof window === "undefined") return;
    const W = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionMinimal;
      webkitSpeechRecognition?: new () => SpeechRecognitionMinimal;
    };
    const SR = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!SR) {
      setStatusMsg("Voice recognition is not available in this browser. Type your message below.");
      return;
    }
    const rec = new SR();
    rec.lang = locale === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    setBrowserVoiceListening(true);
    rec.onresult = async (ev) => {
      const spoken = ev.results[0]?.[0]?.transcript?.trim();
      setBrowserVoiceListening(false);
      if (!spoken) return;
      setTranscript((prev) => [
        ...prev.slice(-12),
        {
          id: `sr-u-${Date.now()}`,
          role: "user",
          text: spoken,
          timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      if (onFallbackPrompt) {
        const reply = await onFallbackPrompt(spoken);
        if (reply) {
          setTranscript((prev) => [
            ...prev.slice(-12),
            {
              id: `sr-m-${Date.now()}`,
              role: "model",
              text: reply,
              timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
            },
          ]);
          if ("speechSynthesis" in window) {
            const utter = new SpeechSynthesisUtterance(reply.slice(0, 320));
            utter.lang = locale === "hi" ? "hi-IN" : "en-IN";
            window.speechSynthesis.speak(utter);
          }
        }
      }
    };
    rec.onerror = () => setBrowserVoiceListening(false);
    rec.onend = () => setBrowserVoiceListening(false);
    rec.start();
  };

  const title =
    persona === "citizen_reporter"
      ? "Civic AI Live — Voice & Camera"
      : "Civic AI Sarthi — Live Voice Desk";

  const subtitle =
    persona === "citizen_reporter"
      ? "Point your camera or speak in English or Hindi. Civic AI fills location and report details automatically."
      : "Speak directly with Civic AI Sarthi in English or Hindi to review ward cases or dispatch crews.";

  return (
    <div className="civic-surface rounded-2xl p-5 sm:p-6">
      <div
        className={`flex flex-col gap-3.5 ${
          layout === "banner" ? "md:flex-row md:items-center md:justify-between" : ""
        }`}
      >
        <div className="flex items-start gap-2.5">
          <span
            className={`mt-1.5 flex h-2.5 w-2.5 shrink-0 rounded-full ${
              connState === "connected"
                ? "bg-[#15803D]"
                : connState === "connecting"
                ? "bg-[#B45309]"
                : "bg-[#A8A29E]"
            }`}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-bold text-[#141413]">{title}</h3>
              <span className="rounded bg-[#EFEDE6] px-2 py-0.5 text-[11px] font-medium text-[#44403C]">
                {connState === "connected" ? "Live" : "Voice & Vision"}
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#57534E]">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowCamera && connState !== "connected" && (
            <button
              type="button"
              onClick={() => setCameraOn(!cameraOn)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 text-xs font-medium ${
                cameraOn
                  ? "border-[#141413] bg-[#F6F5F0] text-[#141413]"
                  : "border-[#E5E2DA] bg-white text-[#78716C]"
              }`}
            >
              {cameraOn ? <Video className="h-3.5 w-3.5" /> : <VideoOff className="h-3.5 w-3.5" />}
              <span>{cameraOn ? "Camera on" : "Voice only"}</span>
            </button>
          )}

          {connState === "connected" ? (
            <>
              <button
                type="button"
                onClick={toggleMute}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 text-xs font-semibold ${
                  muted
                    ? "border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]"
                    : "border-[#E5E2DA] bg-white text-[#141413]"
                }`}
              >
                {muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                <span>{muted ? "Muted" : "Mic live"}</span>
              </button>
              <button
                type="button"
                onClick={handleStopLive}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B]"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                <span>End live</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleStartLive}
              disabled={connState === "connecting"}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524] disabled:opacity-60 sm:flex-none"
            >
              <Radio className="h-3.5 w-3.5 shrink-0" />
              <span>
                {connState === "connecting" ? "Connecting Civic AI Live..." : "Start Civic AI Live"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Live Camera Preview when streaming video frames */}
      {allowCamera && (
        <div
          className={`mt-4 overflow-hidden rounded-xl border border-[#E5E2DA] bg-[#141413] ${
            connState === "connected" && cameraOn ? "block" : "hidden"
          }`}
        >
          <div className="relative aspect-[16/9]">
            <video
              ref={videoRef}
              muted
              playsInline
              className="h-full w-full object-cover"
            />
            <div className="absolute bottom-2.5 left-2.5 flex items-center gap-2">
              <span className="rounded-lg bg-[#141413]/80 px-2.5 py-1 text-[11px] font-medium text-white">
                Civic AI Live camera active
              </span>
              {onCaptureSnapshot && (
                <button
                  type="button"
                  onClick={() => {
                    const frame = clientRef.current?.captureCameraFrame(videoRef.current);
                    if (frame) onCaptureSnapshot(frame);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#141413]"
                >
                  <Camera className="h-3 w-3" />
                  <span>Attach frame to report</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Clean Settings Prompt when Civic AI Key is not yet saved */}
      {connState === "needs_key" && (
        <div className="mt-4 rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-4 text-xs">
          <div className="font-semibold text-[#141413]">
            Connect your Civic AI API key to start live voice &amp; camera
          </div>
          <p className="mt-1 leading-relaxed text-[#57534E]">
            Save your Civic AI API key locally in browser storage via Settings. Your key never leaves your browser except to start your live session.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Link
              href="/settings"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 text-xs font-semibold text-white hover:bg-[#292524]"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Open Settings</span>
            </Link>
            {onFallbackPrompt && (
              <button
                type="button"
                onClick={handleBrowserVoiceFallback}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#CFCBC0] bg-white px-3 text-xs font-semibold text-[#141413] hover:border-[#141413]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>
                  {browserVoiceListening ? "Listening (speak now)..." : "Try browser voice now"}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {connState === "error" && statusMsg && (
        <div className="mt-3 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]">
          {statusMsg}
        </div>
      )}

      {/* Real-time Transcript Feed + Text Turn Input */}
      {(transcript.length > 0 || connState === "connected" || connState === "needs_key") && (
        <div className="mt-4 space-y-2.5">
          {transcript.length > 0 && (
            <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5 text-xs">
              {transcript.map((item) => (
                <div key={item.id} className="leading-relaxed">
                  <span
                    className={`mr-1.5 font-semibold ${
                      item.role === "user"
                        ? "text-[#141413]"
                        : item.role === "tool"
                        ? "text-[#15803D]"
                        : item.role === "model"
                        ? "text-[#0F4C81]"
                        : "text-[#78716C]"
                    }`}
                  >
                    {item.role === "user"
                      ? "You:"
                      : item.role === "model"
                      ? persona === "citizen_reporter"
                        ? "Civic AI Live:"
                        : "Civic AI Sarthi:"
                      : item.role === "tool"
                      ? "Completed:"
                      : "Status:"}
                  </span>
                  <span className="text-[#44403C]">{item.text}</span>
                </div>
              ))}
              {interimText && (
                <div className="italic text-[#78716C]">Listening: {interimText}</div>
              )}
            </div>
          )}

          {(connState === "connected" || (connState === "needs_key" && onFallbackPrompt)) && (
            <form onSubmit={handleSendText} className="flex gap-2">
              <input
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={
                  persona === "citizen_reporter"
                    ? "Describe a water leak, blocked drain, waste, or smoke..."
                    : "Speak or type a Civic AI Sarthi command..."
                }
                className="min-h-10 flex-1 rounded-xl border border-[#E5E2DA] bg-white px-3.5 text-xs text-[#141413] outline-none focus:border-[#141413]"
              />
              <button
                type="submit"
                aria-label="Send live message"
                className="inline-flex min-h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#141413] text-white hover:bg-[#292524]"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
