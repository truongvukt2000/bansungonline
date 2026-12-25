// Loaded only for AR. The worker receives a single resized frame at a time.
import { FilesetResolver, PoseLandmarker } from './vendor/pose-1.5/vision_bundle.mjs';

export async function openPose(numPoses=2) {
  const base = new URL('./vendor/pose-1.5', import.meta.url).href;
  const wasm = await FilesetResolver.forVisionTasks(base, true);
  const pose = await PoseLandmarker.createFromOptions(wasm, {
    baseOptions: {modelAssetPath: base+'/pose.task', delegate:'CPU'},
    runningMode:'VIDEO', numPoses, minPoseDetectionConfidence:.52,
    minPosePresenceConfidence:.52, minTrackingConfidence:.55
  });
  return {
    detect(frame, time) {
      // Discard every landmark except shoulders, hips and knees, even inside the worker.
      const {landmarks} = pose.detectForVideo(frame, time);
      return landmarks.map(person => [11,12,24,23,25,26].map(i => {
        const {x,y,visibility} = person[i];
        return {x,y,visibility};
      }));
    },
    close:()=>pose.close()
  };
}

if (typeof document==='undefined') {
  let pose;
  self.onmessage = async ({data}) => {
    try {
      if (!data.frame) {
        pose = await openPose(data.numPoses);
        self.postMessage({ready:true});
      } else {
        self.postMessage({people:pose.detect(data.frame,data.time)});
      }
    } catch (error) {
      self.postMessage({error:String(error)});
    } finally { data.frame?.close(); }
  };
}
