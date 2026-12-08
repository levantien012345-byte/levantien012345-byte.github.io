import { PURCHASES_AVAILABLE } from "./purchase";
/** Voice rooms. LocalVoiceBackend simulates a partner on this phone.
 * A live room needs a WebRTC host: LiveKit Cloud (LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET)
 * or Daily.co (DAILY_API_KEY). Set NEXT_PUBLIC_VOICE_ROOM_URL to that service's token endpoint.
 * The browser must never see the API secret.
 */

export type VoiceSession = {
  id: string;
  partnerName: string;
  endsAt: number;
};

export interface VoiceRoomBackend {
  match(): Promise<VoiceSession>;
  extend(session: VoiceSession): Promise<VoiceSession>;
  sendFlower(session: VoiceSession): Promise<string>;
}

const MATCH_MS = 900;
const FREE_MS = 15 * 60 * 1000;
const EXTRA_MS = 15 * 60 * 1000;

export class LocalVoiceBackend implements VoiceRoomBackend {
  async match() {
    await wait(MATCH_MS);
    return {
      id: `phong-${Date.now()}`,
      partnerName: "Lan",
      endsAt: Date.now() + FREE_MS,
    };
  }

  async extend(session: VoiceSession) {
    await wait(400);
    return { ...session, endsAt: session.endsAt + EXTRA_MS };
  }

  async sendFlower() {
    await wait(300);
    return PURCHASES_AVAILABLE ? "Đã gửi 1 bông hoa. Bản thử không trừ 10.000đ." : "Đã gửi 1 bông hoa.";
  }
}

export function createVoiceBackend(): VoiceRoomBackend {
  return new LocalVoiceBackend();
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
