import { io, type Socket } from 'socket.io-client';
import type { Ack, ClientToServer, ErrorCode, ServerToClient } from '@bv/engine';

/** One shared connection per tab. Same origin: Vite proxies /socket.io in dev, the game server serves both in production. */
export const isPreview = import.meta.env.MODE === 'pages';

export const socket: Socket<ServerToClient, ClientToServer> = io({
  // The static preview has no game server to talk to.
  autoConnect: !isPreview,
  transports: ['websocket', 'polling'],
  reconnectionDelayMax: 3000,
});

type Payload<E extends keyof ClientToServer> = Parameters<ClientToServer[E]> extends [infer P, unknown] ? P : never;
type Reply<E extends keyof ClientToServer> = Parameters<ClientToServer[E]> extends [...unknown[], (r: infer R) => void]
  ? R
  : never;

/** Emit with acknowledgement as a promise. Resolves to a failed Ack on timeout instead of hanging. */
export function request<E extends keyof ClientToServer>(
  event: E,
  ...args: Payload<E> extends never ? [] : [Payload<E>]
): Promise<Reply<E>> {
  return new Promise((resolve) => {
    const s = socket.timeout(8000) as unknown as {
      emit: (e: string, ...a: unknown[]) => void;
    };
    s.emit(event, ...args, (err: unknown, res: Reply<E>) => {
      resolve(err ? ({ ok: false, error: 'bad_request' } as Reply<E>) : res);
    });
  });
}

export const errorText: Record<ErrorCode, string> = {
  room_not_found: 'مفيش روم بالكود ده. اتأكد من الحروف.',
  scenario_unavailable: 'القضية دي لسه مش متاحة.',
  bad_request: 'حصلت مشكلة في الاتصال. جرّب تاني.',
  not_authorized: 'الجهاز ده مش مسجّل في الروم.',
  team_taken: 'الفريق ده اتاخد من جهاز تاني.',
  team_not_found: 'الفريق مش موجود.',
  wrong_status: 'مينفعش تعمل كده دلوقتي.',
  cooldown: 'استنوا ثانيتين قبل المحاولة الجاية.',
  not_enough_teams: 'لازم فريقين على الأقل يدخلوا قبل البداية.',
};

export type { Ack };
