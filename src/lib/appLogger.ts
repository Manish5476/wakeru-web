export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  category: string;
  message: string;
  meta?: Record<string, unknown>;
  requestId?: string;
}

const MAX_LOGS = 250;
const logs: LogEntry[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore subscriber errors
    }
  });
}

function addEntry(
  level: LogLevel,
  category: string,
  message: string,
  meta?: Record<string, unknown>,
  requestId?: string,
) {
  const entry: LogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    level,
    category,
    message,
    meta,
    requestId,
  };
  logs.unshift(entry);
  if (logs.length > MAX_LOGS) {
    logs.length = MAX_LOGS;
  }
  emit();
}

export const appLogger = {
  info(
    category: string,
    message: string,
    meta?: Record<string, unknown>,
    requestId?: string,
  ) {
    addEntry('info', category, message, meta, requestId);
  },
  warn(
    category: string,
    message: string,
    meta?: Record<string, unknown>,
    requestId?: string,
  ) {
    addEntry('warn', category, message, meta, requestId);
  },
  error(
    category: string,
    message: string,
    meta?: Record<string, unknown>,
    requestId?: string,
  ) {
    addEntry('error', category, message, meta, requestId);
  },
  debug(
    category: string,
    message: string,
    meta?: Record<string, unknown>,
    requestId?: string,
  ) {
    addEntry('debug', category, message, meta, requestId);
  },
  getLogs(): LogEntry[] {
    return [...logs];
  },
  clearLogs() {
    logs.length = 0;
    emit();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
