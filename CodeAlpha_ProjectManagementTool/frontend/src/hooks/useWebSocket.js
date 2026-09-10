import { useEffect, useState } from "react";
import { socketService } from "../services/socket";
import { useAuthStore } from "../store/authStore";

export function useWebSocketConnection() {
  const { user, isAuthenticated } = useAuthStore();
  const [status, setStatus] = useState("disconnected");

  useEffect(() => {
    const unsubscribe = socketService.onStatusChange(setStatus);
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (isAuthenticated && user?.id) {
      socketService.connect(user.id);
    } else {
      socketService.disconnect();
    }
    return () => {
      if (!isAuthenticated) socketService.disconnect();
    };
  }, [isAuthenticated, user?.id]);

  return status;
}

export function useSocketEvent(eventType, callback, deps = []) {
  useEffect(() => {
    const unsubscribe = socketService.on(eventType, callback);
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
