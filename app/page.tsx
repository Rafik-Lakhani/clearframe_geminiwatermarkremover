"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { DownloadResult } from "@/components/DownloadResult";
import { Editor } from "@/components/Editor";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { ProcessingProgress } from "@/components/Processing";
import { FAQ, HowItWorks, PrivacyFeatures } from "@/components/Sections";
import { VideoUploader } from "@/components/VideoUploader";
import { defaultBox } from "@/lib/engine/geometry";
import type { DetectionResult, QualityMode, RemovalSettings } from "@/lib/engine/types";
import {
  CancelledError, UserFacingError, detectInFile, probeVideo, processVideo,
  type ProcessResult, type Progress, type VideoInfo,
} from "@/lib/engine/video";

type Phase = "idle" | "loading" | "editing" | "processing" | "done";

export default function Home() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [settings, setSettings] = useState<RemovalSettings | null>(null);
  const [auto, setAuto] = useState<RemovalSettings | null>(null);
  const [detection, setDetection] = useState<DetectionResult | "running" | null>(null);
  const [quality, setQuality] = useState<QualityMode>("max");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress>({ fraction: 0, frames: 0, fps: 0, etaSeconds: null, stage: "Reading video information..." });
  const [result, setResult] = useState<(ProcessResult & { url: string }) | null>(null);
  const [processedOnce, setProcessedOnce] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const run = useRef(0); // guards against stale async results after the user changes video

  const revoke = (u: string | null | undefined) => { if (u) URL.revokeObjectURL(u); };
  const reset = useCallback(() => {
    run.current++;
    abort.current?.abort();
    setUrl((u) => { revoke(u); return null; });
    setResult((r) => { revoke(r?.url); return null; });
    setFile(null); setInfo(null); setSettings(null); setAuto(null); setDetection(null);
    setError(null); setProcessedOnce(false); setPhase("idle");
  }, []);

  useEffect(() => () => { abort.current?.abort(); }, []);
  useEffect(() => {
    if (phase !== "processing") return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase]);

  const detect = useCallback(async (f: File, i: VideoInfo, id: number) => {
    setDetection("running");
    try {
      const d = await detectInFile(f, i);
      if (run.current !== id) return;
      setDetection(d);
      const s: RemovalSettings = { box: d.detected ? d.box : defaultBox(i.width, i.height), gain: d.detected ? d.gain : 0.6, strength: 1 };
      setSettings(s);
      setAuto(d.detected ? s : null);
    } catch (e) {
      if (run.current !== id) return;
      setDetection(null);
      setError(e instanceof UserFacingError ? e.message : "No Gemini sparkle was detected. Try adjusting the selection.");
    }
  }, []);

  const onFile = useCallback(async (f: File) => {
    reset();
    const id = run.current;
    setPhase("loading");
    try {
      const i = await probeVideo(f);
      if (run.current !== id) return;
      const u = URL.createObjectURL(f);
      setFile(f); setInfo(i); setUrl(u);
      setSettings({ box: defaultBox(i.width, i.height), gain: 0.6, strength: 1 });
      setPhase("editing");
      void detect(f, i, id);
    } catch (e) {
      if (run.current !== id) return;
      setError(e instanceof UserFacingError ? e.message : "We couldn't read this video. Please choose a valid video file.");
      setPhase("idle");
    }
  }, [reset, detect]);

  const onProcess = useCallback(async () => {
    if (!file || !info || !settings || phase === "processing") return;
    const ctl = new AbortController();
    abort.current = ctl;
    const id = run.current;
    setError(null); setPhase("processing");
    setProgress({ fraction: 0, frames: 0, fps: 0, etaSeconds: null, stage: "Reading video information..." });
    try {
      const r = await processVideo(file, info, settings, quality, (p) => run.current === id && setProgress(p), ctl.signal);
      if (run.current !== id) return;
      setResult((old) => { revoke(old?.url); return { ...r, url: URL.createObjectURL(r.blob) }; });
      setProcessedOnce(true); setPhase("done");
    } catch (e) {
      if (run.current !== id) return;
      setError(e instanceof CancelledError || e instanceof UserFacingError ? e.message : "Export failed. Please try again, or use the latest desktop Chrome or Edge.");
      setPhase("editing");
    }
  }, [file, info, settings, quality, phase]);

  return (
    <>
      <Header />
      <main>
        {phase === "idle" || phase === "loading" ? (
          <>
            <Hero />
            {error && <div className="mx-auto mb-4 max-w-[850px] px-5"><ErrorMessage message={error} onDismiss={() => setError(null)} /></div>}
            <VideoUploader onFile={onFile} busy={phase === "loading"} />
            <PrivacyFeatures />
            <HowItWorks />
            <FAQ />
          </>
        ) : (
          <div className="pt-8">
            {phase === "editing" && info && settings && url && (
              <Editor key={url} url={url} info={info} settings={settings} onSettings={setSettings} detection={detection} autoSettings={auto}
                quality={quality} onQuality={setQuality} confirmedInit={processedOnce} error={error} onDismissError={() => setError(null)}
                onRedetect={() => file && info && void detect(file, info, run.current)} onChangeVideo={reset} onProcess={onProcess} />
            )}
            {phase === "processing" && info && (
              <ProcessingProgress progress={progress} totalFrames={info.frameCount} onCancel={() => abort.current?.abort()} />
            )}
            {phase === "done" && info && url && result && (
              <DownloadResult info={info} originalUrl={url} cleanedUrl={result.url} result={result}
                onAnother={reset} onAdjust={() => setPhase("editing")} />
            )}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
