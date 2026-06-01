
import { HandLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

let handLandmarker: HandLandmarker | undefined;
let initializationPromise: Promise<HandLandmarker> | null = null;

export const initializeHandDetector = async () => {
  if (handLandmarker) return handLandmarker;
  
  // Prevent multiple initialization calls happening at once
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    try {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
      );
      
      handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1,
        minHandDetectionConfidence: 0.6,
        minHandPresenceConfidence: 0.6,
        minTrackingConfidence: 0.6
      });
      
      return handLandmarker;
    } catch (error) {
      console.error("Failed to initialize HandLandmarker:", error);
      initializationPromise = null; // Reset promise so we can try again
      throw error;
    }
  })();

  return initializationPromise;
};
