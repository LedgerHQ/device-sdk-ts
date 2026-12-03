import http from "node:http";

const HARNESS_PORT = 9753;

/** Where the read-result subflow posts the device action output. */
export const RESULT_URL = `http://127.0.0.1:${HARNESS_PORT}/result`;

/**
 * The test's local HTTP endpoint. Maestro has no other way to hand back what
 * it reads on screen.
 */
export class HarnessServer {
  private result: string | undefined;

  private readonly server = http.createServer((request, response) => {
    if (request.method !== "POST" || request.url !== "/result") {
      response.writeHead(404).end();
      return;
    }
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk: string) => {
      body += chunk;
    });
    request.on("end", () => {
      this.result = body;
      response.writeHead(204).end();
    });
  });

  listen(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server.once("error", reject);
      this.server.listen(HARNESS_PORT, "127.0.0.1", resolve);
    });
  }

  /** The last posted result, which is then cleared. */
  takeResult(): string | undefined {
    const result = this.result;
    this.result = undefined;
    return result;
  }

  close(): Promise<void> {
    return new Promise(resolve => this.server.close(() => resolve()));
  }
}
