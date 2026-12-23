import { createElahRoute } from "@elah_security/gate/next";

export const { GET, POST } = createElahRoute({ gateUrl: process.env.ELAH_GATE_URL });
export const dynamic = "force-dynamic";
