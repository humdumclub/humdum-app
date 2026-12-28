// Shrinks a video on the phone before it is uploaded: 480p, up to 30 seconds,
// about 4 MB. Built into public/app/video.js with `npm run build:video`
// (mediabunny, MPL-2.0), and only loaded when someone adds a video.
import { BlobSource, BufferTarget, Conversion, Input, MP4, Mp4OutputFormat, Output, QTFF, WEBM } from "mediabunny";

export async function shrinkVideo(file: Blob): Promise<Blob> {
  const input = new Input({ source: new BlobSource(file), formats: [MP4, QTFF, WEBM] });
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error("no video");
  const w = await track.getDisplayWidth();
  const h = await track.getDisplayHeight();
  const k = Math.min(1, 480 / Math.min(w, h));
  const even = (n: number) => Math.max(2, Math.round((n * k) / 2) * 2);
  const target = new BufferTarget();
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target }),
    trim: { start: 0, end: 30 },
    // H.264 plays on every phone. forceTranscode keeps an already-small file from skipping the shrink.
    video: { width: even(w), height: even(h), fit: "fill", frameRate: 30, codec: "avc", bitrate: 1_000_000, forceTranscode: true },
    audio: { numberOfChannels: 1, bitrate: 64_000, codec: "aac" },
    tags: {}, // leaves out where and when it was filmed
  });
  if (!conversion.utilizedTracks.some((t) => t.type === "video")) throw new Error("can't convert");
  await conversion.execute();
  return new Blob([target.buffer!], { type: "video/mp4" });
}
