import type { Config } from "@netlify/functions";
import { createHandler, defaultDeps } from "./lib/handler.ts";

const handle = createHandler(defaultDeps());

export default (req: Request): Promise<Response> => handle(req);

export const config: Config = {
  rateLimit: {
    windowLimit: 10,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
  },
};
