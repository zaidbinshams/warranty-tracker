import type {
  NextFunction,
  Request,
  Response,
} from "express";

type Visitor = {
  count: number;
  resetAt: number;
};

/*
 * Allows each visitor (IP address) a fixed
 * number of requests per time window.
 *
 * Counts live in memory, so they reset when
 * the server restarts. That is enough for one
 * small server.
 */
export function createRateLimiter(
  maxRequests: number,
  windowMs: number,
  clientIpHeader?: string
) {
  const visitors = new Map<string, Visitor>();

  /* Forget old visitors so memory can't grow forever. */
  setInterval(() => {
    const now = Date.now();

    for (const [ip, visitor] of visitors) {
      if (visitor.resetAt <= now) {
        visitors.delete(ip);
      }
    }
  }, windowMs).unref();

  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const now = Date.now();

    /*
     * On a host, req.ip is the host's own proxy,
     * so the real address comes from a header
     * that the host sets.
     */
    const ip =
      (clientIpHeader &&
        req.get(clientIpHeader)) ||
      req.ip ||
      "unknown";

    let visitor = visitors.get(ip);

    if (!visitor || visitor.resetAt <= now) {
      visitor = {
        count: 0,
        resetAt: now + windowMs,
      };

      visitors.set(ip, visitor);
    }

    visitor.count += 1;

    if (visitor.count > maxRequests) {
      const seconds = Math.ceil(
        (visitor.resetAt - now) / 1000
      );

      res.set("Retry-After", String(seconds));

      res.status(429).json({
        error: `Too many receipts analysed. Please try again in ${Math.ceil(
          seconds / 60
        )} min.`,
      });

      return;
    }

    next();
  };
}
