/**
 * Clean-voice microphone settings shared by speaking practice and the live rooms:
 * 48 kHz mono, echo cancellation + noise suppression on, auto gain off (stops iPhone background hiss pumping).
 * Falls back step by step on browsers that reject some constraints.
 */
export const CLEAN_MIC_AUDIO: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: false,
  sampleRate: 48000,
  channelCount: 1,
};

function isDenied(error: unknown) {
  const name = (error as { name?: string } | null)?.name ?? "";
  return name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError";
}

export async function getCleanMicStream(devices: Pick<MediaDevices, "getUserMedia"> = navigator.mediaDevices): Promise<MediaStream> {
  try {
    return await devices.getUserMedia({ audio: CLEAN_MIC_AUDIO });
  } catch (error) {
    if (isDenied(error)) throw error;
  }
  try {
    return await devices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (error) {
    if (isDenied(error)) throw error;
  }
  return devices.getUserMedia({ audio: true });
}
