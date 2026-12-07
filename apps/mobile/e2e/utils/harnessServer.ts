import http from "node:http";

import { runFlow } from "./maestro";

const HARNESS_PORT = 9753;
const RESULT_URL = `http://127.0.0.1:${HARNESS_PORT}/result`;

/**
 * The test's local HTTP endpoint, which Maestro has no other way to hand back
 * what it reads on screen.
 */
export class HarnessServer {
  private result: string | undefined;

  private readonly server = http.createServer((request, response) => {
    if (request.method === "POST" && request.url === "/result") {
      let body = "";
      request.setEncoding("utf8");
      request.on("data", (chunk: string) => {
        body += chunk;
      });
      request.on("end", () => {
        this.result = body;
        response.writeHead(204).end();
      });
      return;
    }
    response.writeHead(404).end();
  });

  async listen(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.server.once("error", reject);
      this.server.listen(HARNESS_PORT, "127.0.0.1", resolve);
    });
  }

  /** Runs a subflow that posts what it reads on screen, and returns that. */
  async read(flow: string, env: Record<string, string> = {}): Promise<string> {
    this.result = undefined;
    await runFlow(flow, { ...env, RESULT_URL });
    const result = this.result;
    if (result === undefined) {
      throw new Error(`The ${flow} flow posted nothing`);
    }
    return result;
  }

  close(): Promise<void> {
    return new Promise(resolve => this.server.close(() => resolve()));
  }
}
