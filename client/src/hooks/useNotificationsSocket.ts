import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { getSocketUrl } from "@/api/client";

export function useNotificationsSocket(
  token: string | null,
  onNew: (payload: { id: string; title: string; body: string; severity: string; createdAt: string }) => void,
) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }
    const socket = io(getSocketUrl(), {
      transports: ["websocket", "polling"],
      auth: { token },
    });
    socketRef.current = socket;
    socket.on("notification:new", onNew);
    return () => {
      socket.off("notification:new", onNew);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, onNew]);
}
