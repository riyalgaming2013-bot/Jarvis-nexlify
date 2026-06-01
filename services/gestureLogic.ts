
export type DetectedGesture = 'OPEN_PALM' | 'FIST' | 'VICTORY' | 'THUMB_UP' | 'THUMB_DOWN' | 'NONE';

// Helper to calculate distance between two points
const dist = (p1: any, p2: any) => {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
};

// Check if a finger is extended (Tip is farther from wrist than PIP)
const isFingerExtended = (landmarks: any[], tipIdx: number, pipIdx: number, wrist: any) => {
    return dist(landmarks[tipIdx], wrist) > dist(landmarks[pipIdx], wrist) * 1.2;
};

export const detectGesture = (landmarks: any[]): DetectedGesture => {
    if (!landmarks || landmarks.length < 21) return 'NONE';

    const wrist = landmarks[0];
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];
    const pinkyTip = landmarks[20];

    const thumbPip = landmarks[2];
    const indexPip = landmarks[6];
    const middlePip = landmarks[10];
    const ringPip = landmarks[14];
    const pinkyPip = landmarks[18];

    const indexExtended = isFingerExtended(landmarks, 8, 6, wrist);
    const middleExtended = isFingerExtended(landmarks, 12, 10, wrist);
    const ringExtended = isFingerExtended(landmarks, 16, 14, wrist);
    const pinkyExtended = isFingerExtended(landmarks, 20, 18, wrist);
    
    // Check for Fist (All fingers curled, except maybe thumb)
    if (!indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
        // Check for Thumb Up/Down specifically when fist is formed
        const thumbY = thumbTip.y;
        const wristY = wrist.y;
        
        // Thumb Up: Thumb tip is significantly higher than wrist (smaller y)
        if (thumbY < wristY - 0.1 && dist(thumbTip, wrist) > 0.2) {
             return 'THUMB_UP';
        }
        // Thumb Down: Thumb tip is significantly lower than wrist (larger y)
        if (thumbY > wristY + 0.1 && dist(thumbTip, wrist) > 0.2) {
             return 'THUMB_DOWN';
        }

        return 'FIST';
    }

    // Check for Open Palm (All fingers extended)
    if (indexExtended && middleExtended && ringExtended && pinkyExtended) {
        return 'OPEN_PALM';
    }

    // Check for Victory (Index and Middle extended, others curled)
    if (indexExtended && middleExtended && !ringExtended && !pinkyExtended) {
        return 'VICTORY';
    }

    return 'NONE';
};
