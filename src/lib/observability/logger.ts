import pino from "pino";

export function createLogger(
  destination?: pino.DestinationStream,
) {
  const severity: Record<string, string> = {
    trace: "DEBUG",
    debug: "DEBUG",
    info: "INFO",
    warn: "WARNING",
    error: "ERROR",
    fatal: "CRITICAL",
  };

  const options: pino.LoggerOptions = {
    level: "info",

    base: {
      service: "smartstore",
      environment:
        process.env.APP_ENV ?? "development",
    },

    formatters: {
      level(label) {
        return {
          severity: severity[label] ?? "DEFAULT",
        };
      },
    },

    redact: {
      paths: [
        "authorization",
        "cookie",
        "password",
        "token",
        "email",
        "customerId",
        "headers",
        "body",
        "request",
        "req",
        "user",
        "err",
        "error",
      ],
      remove: true,
    },
  };

  return destination
    ? pino(options, destination)
    : pino(options);
}

export const logger = createLogger();
