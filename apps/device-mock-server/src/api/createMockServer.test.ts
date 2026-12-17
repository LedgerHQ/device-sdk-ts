import { type Server } from "node:http";
import { type AddressInfo } from "node:net";

import { afterEach, beforeEach } from "vitest";

import { createMockServer } from "@api/createMockServer";
import { type MockServerConfig } from "@api/model/MockServerConfig";

/**
 * Drives the fully-assembled server over real HTTP. This is the contract gate
 * for the transport layer: routes, the bearer-auth middleware, request
 * validation and the DI composition are all exercised together, the same way a
 * client (DMK / the e2e suite) hits them.
 */
let server: Server;
let close: () => void;
let baseUrl: string;

const start = async (config: MockServerConfig = {}): Promise<void> => {
  const built = createMockServer(config);
  close = built.close;
  await new Promise<void>((resolve) => {
    server = built.app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};

const api = (path: string, init: RequestInit = {}, token?: string) =>
  fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

const authenticate = async (): Promise<string> => {
  const res = await api("/auth", { method: "POST" });
  const body = (await res.json()) as { token: string };
  return body.token;
};

const addDevice = async (token: string) => {
  const res = await api(
    "/devices",
    {
      method: "POST",
      body: JSON.stringify({
        device_type: "nanoX",
        firmware_version: "1.3.0",
        apps: [{ name: "Bitcoin", version: "2.1.0" }],
      }),
    },
    token,
  );
  return (await res.json()) as { id: string; name: string };
};

beforeEach(() => start());

afterEach(() => {
  close();
  server.close();
});

describe("createMockServer (HTTP contract)", () => {
  describe("auth", () => {
    it("issues a bearer token from POST /auth", async () => {
      const res = await api("/auth", { method: "POST" });
      expect(res.status).toBe(201);
      const body = (await res.json()) as Record<string, unknown>;
      expect(typeof body["token"]).toBe("string");
      expect(typeof body["expires_at"]).toBe("number");
    });

    it("rejects a protected route without a token (401)", async () => {
      const res = await api("/devices");
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: "Missing bearer token" });
    });

    it("rejects a protected route with an unknown token (401)", async () => {
      const res = await api("/devices", {}, "not-a-real-token");
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: "Invalid or expired session" });
    });
  });

  describe("CORS", () => {
    it("allows PUT requests in preflight responses", async () => {
      const res = await api("/sessions/current/seed", { method: "OPTIONS" });

      expect(res.status).toBe(204);
      expect(res.headers.get("access-control-allow-methods")).toBe(
        "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      );
    });
  });

  describe("health", () => {
    it("reports liveness without auth", async () => {
      const res = await api("/health");
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ status: "ok" });
    });
  });

  describe("devices", () => {
    it("never revalidates GET /devices, so a polling client keeps its list", async () => {
      const token = await authenticate();
      await addDevice(token);

      const first = await api("/devices", {}, token);
      expect(first.headers.get("etag")).toBeNull();

      const again = await api(
        "/devices",
        { headers: { "If-None-Match": 'W/"anything"' } },
        token,
      );
      expect(again.status).toBe(200);
      expect((await again.json()) as unknown[]).toHaveLength(1);
    });

    it("creates, lists, fetches, edits and deletes a device", async () => {
      const token = await authenticate();

      const created = await addDevice(token);
      expect(created.id).toBeTruthy();
      expect(created.name).toBe("Ledger Nano X");

      const list = (await (
        await api("/devices", {}, token)
      ).json()) as unknown[];
      expect(list).toHaveLength(1);

      const fetched = await api(`/devices/${created.id}`, {}, token);
      expect(fetched.status).toBe(200);

      const edited = await api(
        `/devices/${created.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ firmware_version: "2.0.0" }),
        },
        token,
      );
      expect(edited.status).toBe(200);
      expect((await edited.json()) as Record<string, unknown>).toMatchObject({
        firmware_version: "2.0.0",
      });

      const removed = await api(
        `/devices/${created.id}`,
        { method: "DELETE" },
        token,
      );
      expect(removed.status).toBe(204);
    });

    it("returns 404 for an unknown device", async () => {
      const token = await authenticate();
      const res = await api("/devices/does-not-exist", {}, token);
      expect(res.status).toBe(404);
    });

    it("rejects a malformed device payload (400)", async () => {
      const token = await authenticate();
      const res = await api(
        "/devices",
        { method: "POST", body: JSON.stringify({ device_type: 123 }) },
        token,
      );
      expect(res.status).toBe(400);
      expect((await res.json()) as { error: string }).toHaveProperty("error");
    });

    it("connects and disconnects a device", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);

      const connected = await api(
        `/devices/${id}/connect`,
        { method: "POST" },
        token,
      );
      expect(connected.status).toBe(200);
      expect((await connected.json()) as Record<string, unknown>).toMatchObject(
        {
          connected: true,
        },
      );

      const disconnected = await api(
        `/devices/${id}/disconnect`,
        { method: "POST" },
        token,
      );
      expect(disconnected.status).toBe(200);
      expect(
        (await disconnected.json()) as Record<string, unknown>,
      ).toMatchObject({ connected: false });
    });
  });

  describe("chosen device id", () => {
    const post = (token: string, body: Record<string, unknown>) =>
      api("/devices", { method: "POST", body: JSON.stringify(body) }, token);

    const listIds = async (token: string) =>
      (
        (await (await api("/devices", {}, token)).json()) as { id: string }[]
      ).map(({ id }) => id);

    it("creates a device with the id in the body", async () => {
      const token = await authenticate();

      const res = await post(token, { id: "flex-1", device_type: "flex" });

      expect(res.status).toBe(201);
      expect(await res.json()).toMatchObject({ id: "flex-1" });
      expect((await api("/devices/flex-1", {}, token)).status).toBe(200);
    });

    it("brings back a deleted device with the same id", async () => {
      const token = await authenticate();
      await post(token, { id: "flex-1", device_type: "flex" });

      await api("/devices/flex-1", { method: "DELETE" }, token);
      expect(await listIds(token)).toEqual([]);

      expect(
        (await post(token, { id: "flex-1", device_type: "flex" })).status,
      ).toBe(201);
      expect(await listIds(token)).toEqual(["flex-1"]);
    });

    it("refuses an id that is already taken (409)", async () => {
      const token = await authenticate();
      await post(token, { id: "flex-1", name: "First", device_type: "flex" });

      const res = await post(token, {
        id: "flex-1",
        name: "Second",
        device_type: "stax",
      });

      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({
        error: "Device flex-1 already exists",
      });
      const kept = (await (await api("/devices/flex-1", {}, token)).json()) as {
        name: string;
      };
      expect(kept.name).toBe("First");
    });

    it.each(["", "has space", "a.b", "x".repeat(65)])(
      "refuses the id %j (400)",
      async (id) => {
        const token = await authenticate();

        const res = await post(token, { id, device_type: "flex" });

        expect(res.status).toBe(400);
        expect(await listIds(token)).toEqual([]);
      },
    );

    it("ignores the id in a PATCH body", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);

      const res = await api(
        `/devices/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ id: "other", name: "Renamed" }),
        },
        token,
      );

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ id, name: "Renamed" });
      expect(await listIds(token)).toEqual([id]);
    });
  });

  describe("disabled device", () => {
    const setEnabled = (token: string, id: string, enabled: boolean) =>
      api(
        `/devices/${id}`,
        { method: "PATCH", body: JSON.stringify({ enabled }) },
        token,
      );

    const listIds = async (token: string) =>
      (
        (await (await api("/devices", {}, token)).json()) as { id: string }[]
      ).map(({ id }) => id);

    it("leaves a disabled device out of GET /devices and keeps it in the session", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);
      await api(
        `/devices/${id}/mocks`,
        {
          method: "POST",
          body: JSON.stringify({ prefix: "b001", response: "5515" }),
        },
        token,
      );

      expect((await setEnabled(token, id, false)).status).toBe(200);

      expect(await listIds(token)).toEqual([]);
      const session = (await (
        await api("/sessions/current", {}, token)
      ).json()) as { devices: { id: string; enabled?: boolean }[] };
      expect(session.devices).toEqual([
        expect.objectContaining({ id, enabled: false }),
      ]);
      const mocks = (await (
        await api(`/devices/${id}/mocks`, {}, token)
      ).json()) as unknown[];
      expect(mocks).toHaveLength(1);

      await setEnabled(token, id, true);
      expect(await listIds(token)).toEqual([id]);
    });

    it("disconnects a disabled device and refuses connect and APDUs (409)", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);
      await api(`/devices/${id}/connect`, { method: "POST" }, token);

      const disabled = await setEnabled(token, id, false);
      expect(await disabled.json()).toMatchObject({ connected: false });

      const connect = await api(
        `/devices/${id}/connect`,
        { method: "POST" },
        token,
      );
      expect(connect.status).toBe(409);
      expect(await connect.json()).toEqual({ error: "Device is disabled" });
      const apdu = await api(
        `/devices/${id}/apdu`,
        { method: "POST", body: JSON.stringify({ apdu: "e001000000" }) },
        token,
      );
      expect(apdu.status).toBe(409);
    });

    it("keeps a device disabled through an export and an import", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);
      await setEnabled(token, id, false);

      const snapshot = (await (
        await api("/export", {}, token)
      ).json()) as unknown;
      await api(
        "/import",
        { method: "POST", body: JSON.stringify(snapshot) },
        token,
      );

      expect(await listIds(token)).toEqual([]);
      const device = (await (
        await api(`/devices/${id}`, {}, token)
      ).json()) as {
        enabled?: boolean;
      };
      expect(device.enabled).toBe(false);
    });
  });

  describe("apdu resolution", () => {
    const sendApdu = async (token: string, id: string, apdu: string) => {
      const res = await api(
        `/devices/${id}/apdu`,
        { method: "POST", body: JSON.stringify({ apdu }) },
        token,
      );
      return {
        status: res.status,
        body: (await res.json()) as { response?: string },
      };
    };

    it("derives the handshake responses from device metadata", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);

      const os = await sendApdu(token, id, "e001000000");
      expect(os.body.response?.startsWith("3300000")).toBe(true);

      const appAndVersion = await sendApdu(token, id, "b001000000");
      expect(appAndVersion.body.response).toBe(
        "0105424f4c4f5305312e332e309000",
      );
    });

    it("serves an explicit mock and falls back to 6d00 otherwise", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);

      await api(
        `/devices/${id}/mocks`,
        {
          method: "POST",
          body: JSON.stringify({ prefix: "e0aa0000", response: "cafe9000" }),
        },
        token,
      );

      expect((await sendApdu(token, id, "e0aa0000")).body.response).toBe(
        "cafe9000",
      );
      expect((await sendApdu(token, id, "e0bb000000")).body.response).toBe(
        "6d00",
      );
    });

    it("returns 404 when the device is unknown", async () => {
      const token = await authenticate();
      const res = await api(
        "/devices/ghost/apdu",
        { method: "POST", body: JSON.stringify({ apdu: "e001000000" }) },
        token,
      );
      expect(res.status).toBe(404);
    });

    // The 4-byte seFlags in a GetOsVersion response: targetId (4 bytes) +
    // seVersion LV + seFlags LV (len byte + flags). seVersion "1.3.0" is fixed,
    // so the flags are a fixed slice. byte0 & 0x04 = onboarded, byte3 = step.
    const seFlagsOf = (response: string): string => response.slice(22, 30);

    it("walks a not-onboarded device through the onboarding steps", async () => {
      const token = await authenticate();
      const created = (await (
        await api(
          "/devices",
          {
            method: "POST",
            body: JSON.stringify({
              device_type: "nanoX",
              firmware_version: "1.3.0",
              onboarded: false,
            }),
          },
          token,
        )
      ).json()) as { id: string };
      const id = created.id;

      // Starts not onboarded at WELCOME and dwells there until the enter APDU.
      const welcome = await sendApdu(token, id, "e001000000");
      expect(seFlagsOf(welcome.body.response!)).toBe("00000000");
      const stillWelcome = await sendApdu(token, id, "e001000000");
      expect(seFlagsOf(stillWelcome.body.response!)).toBe("00000000");

      // Enter the early security check, then dwell there until the exit APDU.
      expect((await sendApdu(token, id, "e0030000")).body.response).toBe(
        "9000",
      );
      const early = await sendApdu(token, id, "e001000000");
      expect(seFlagsOf(early.body.response!)).toBe("0000000f");
      const stillEarly = await sendApdu(token, id, "e001000000");
      expect(seFlagsOf(stillEarly.body.response!)).toBe("0000000f");

      // Exit, then successive polls walk to READY with the onboarded bit set.
      expect((await sendApdu(token, id, "e0030001")).body.response).toBe(
        "9000",
      );
      const steps: string[] = [];
      for (let i = 0; i < 7; i += 1) {
        const res = await sendApdu(token, id, "e001000000");
        steps.push(seFlagsOf(res.body.response!));
      }
      expect(steps).toEqual([
        "0000000c",
        "00000006",
        "00000005",
        "00000007",
        "00000008",
        "0000000a",
        "e600000b",
      ]);

      // The device is now reported as onboarded.
      const fetched = (await (
        await api(`/devices/${id}`, {}, token)
      ).json()) as { onboarded?: boolean };
      expect(fetched.onboarded).toBe(true);
    });
  });

  describe("mock validation", () => {
    it("rejects a mock without a response (400)", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);
      const res = await api(
        `/devices/${id}/mocks`,
        { method: "POST", body: JSON.stringify({ prefix: "e0010000" }) },
        token,
      );
      expect(res.status).toBe(400);
      expect((await res.json()) as { error: string }).toHaveProperty("error");
    });

    it("rejects editing a mock with no response (400)", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);
      const created = (await (
        await api(
          `/devices/${id}/mocks`,
          {
            method: "POST",
            body: JSON.stringify({ prefix: "e0010000", response: "9000" }),
          },
          token,
        )
      ).json()) as { id: string };

      const res = await api(
        `/devices/${id}/mocks/${created.id}`,
        { method: "PATCH", body: JSON.stringify({ prefix: "e0010000" }) },
        token,
      );
      expect(res.status).toBe(400);
      expect((await res.json()) as { error: string }).toHaveProperty("error");
    });

    it("lists and clears a device's mocks", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);
      await api(
        `/devices/${id}/mocks`,
        {
          method: "POST",
          body: JSON.stringify({ prefix: "e0010000", response: "9000" }),
        },
        token,
      );

      const list = (await (
        await api(`/devices/${id}/mocks`, {}, token)
      ).json()) as unknown[];
      expect(list).toHaveLength(1);

      const cleared = await api(
        `/devices/${id}/mocks`,
        { method: "DELETE" },
        token,
      );
      expect(cleared.status).toBe(204);
    });
  });

  describe("speculos", () => {
    it("returns 409 when no Speculos instance is active for the device", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);
      const res = await api(`/devices/${id}/speculos`, {}, token);
      expect(res.status).toBe(409);
    });

    it("has no catalogue without a Speculos operator (404)", async () => {
      expect((await api("/speculos/catalogue/nanoX")).status).toBe(404);
      const res = await api("/speculos/catalogue/nanoX/2.7.1");
      expect(res.status).toBe(404);
    });
  });

  describe("transfer", () => {
    it("exports a snapshot with device-nested mocks and re-imports it", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);
      await api(
        `/devices/${id}/mocks`,
        {
          method: "POST",
          body: JSON.stringify({
            prefix: "e0010000",
            response: "deadbeef9000",
          }),
        },
        token,
      );

      const exported = (await (await api("/export", {}, token)).json()) as {
        devices: { mocks?: unknown[] }[];
      };
      expect(exported.devices).toHaveLength(1);
      expect(exported.devices[0]!.mocks).toHaveLength(1);

      const imported = await api(
        "/import",
        { method: "POST", body: JSON.stringify(exported) },
        token,
      );
      expect(imported.status).toBe(200);
    });

    it("keeps the device ids through an export and an import", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);
      await api(
        "/devices",
        {
          method: "POST",
          body: JSON.stringify({ id: "flex-1", device_type: "flex" }),
        },
        token,
      );

      const exported = (await (await api("/export", {}, token)).json()) as {
        devices: { id?: string }[];
      };
      expect(exported.devices.map((device) => device.id)).toEqual([
        id,
        "flex-1",
      ]);

      await api(
        "/import",
        { method: "POST", body: JSON.stringify(exported) },
        token,
      );
      const devices = (await (await api("/devices", {}, token)).json()) as {
        id: string;
      }[];
      expect(devices.map((device) => device.id)).toEqual([id, "flex-1"]);
    });

    it("refuses an import with the same id twice and keeps the session (400)", async () => {
      const token = await authenticate();
      const { id } = await addDevice(token);

      const res = await api(
        "/import",
        {
          method: "POST",
          body: JSON.stringify({
            devices: [
              { id: "flex-1", device_type: "flex" },
              { id: "flex-1", device_type: "stax" },
            ],
          }),
        },
        token,
      );

      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "device ids must be unique" });
      const devices = (await (await api("/devices", {}, token)).json()) as {
        id: string;
      }[];
      expect(devices.map((device) => device.id)).toEqual([id]);
    });

    it("refuses an import with an id that is not valid (400)", async () => {
      const token = await authenticate();

      const res = await api(
        "/import",
        {
          method: "POST",
          body: JSON.stringify({
            devices: [{ id: "has space", device_type: "flex" }],
          }),
        },
        token,
      );

      expect(res.status).toBe(400);
    });

    it("rejects an import whose device mock lacks a response (400)", async () => {
      const token = await authenticate();
      const res = await api(
        "/import",
        {
          method: "POST",
          body: JSON.stringify({
            devices: [{ device_type: "nanoX", mocks: [{ prefix: "e003" }] }],
          }),
        },
        token,
      );
      expect(res.status).toBe(400);
    });
  });

  describe("session lifecycle", () => {
    it("disposes the current session, invalidating its token", async () => {
      const token = await authenticate();

      const info = await api("/sessions/current", {}, token);
      expect(info.status).toBe(200);

      const deleted = await api(
        "/sessions/current",
        { method: "DELETE" },
        token,
      );
      expect(deleted.status).toBe(204);

      const afterDelete = await api("/devices", {}, token);
      expect(afterDelete.status).toBe(401);
    });
  });

  describe("PUT /sessions/current/seed", () => {
    it("returns 401 without a bearer token", async () => {
      const res = await api("/sessions/current/seed", {
        method: "PUT",
        body: JSON.stringify({
          seed: "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
        }),
      });
      expect(res.status).toBe(401);
    });

    it("returns 200 and echoes the trimmed seed on success", async () => {
      const token = await authenticate();
      const res = await api(
        "/sessions/current/seed",
        {
          method: "PUT",
          body: JSON.stringify({
            seed: "  glory promote mansion idle axis finger extend february uncover one trip resolve toe  ",
          }),
        },
        token,
      );
      expect(res.status).toBe(200);
      const body = (await res.json()) as { seed: string };
      expect(body.seed).toBe(
        "glory promote mansion idle axis finger extend february uncover one trip resolve toe",
      );
    });

    it("returns 400 when seed is missing", async () => {
      const token = await authenticate();
      const res = await api(
        "/sessions/current/seed",
        { method: "PUT", body: JSON.stringify({}) },
        token,
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when seed is blank", async () => {
      const token = await authenticate();
      const res = await api(
        "/sessions/current/seed",
        { method: "PUT", body: JSON.stringify({ seed: "   " }) },
        token,
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when seed is not a string", async () => {
      const token = await authenticate();
      const res = await api(
        "/sessions/current/seed",
        { method: "PUT", body: JSON.stringify({ seed: 42 }) },
        token,
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when Content-Type is not JSON and body is absent", async () => {
      const token = await authenticate();
      const res = await api(
        "/sessions/current/seed",
        {
          method: "PUT",
          headers: { "Content-Type": "text/plain" },
          body: "glory promote mansion idle axis finger extend february uncover one trip resolve toe",
        },
        token,
      );
      expect(res.status).toBe(400);
    });
  });
});
