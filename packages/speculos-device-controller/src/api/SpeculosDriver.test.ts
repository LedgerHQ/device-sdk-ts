import { SpeculosDriver } from "./SpeculosDriver";

const SPECULOS_URL = "http://speculos.test/";

const jsonResponse = (text: string) =>
  ({
    ok: true,
    json: () => Promise.resolve({ events: [{ text }] }),
  }) as Response;

describe("SpeculosDriver", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const readyDriver = async (
    options: Partial<ConstructorParameters<typeof SpeculosDriver>[0]> = {},
  ) => {
    const driver = new SpeculosDriver({
      deviceId: "device-1234",
      getInstance: () =>
        Promise.resolve({ speculos_url: SPECULOS_URL, model: "stax" }),
      ...options,
    });
    await driver.waitReady();
    return driver;
  };

  it("reads the current screen from the emulator", async () => {
    fetchMock.mockResolvedValue(jsonResponse("Review transaction"));
    const driver = await readyDriver();

    await expect(driver.currentScreen()).resolves.toBe("Review transaction");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://speculos.test/events?currentscreenonly=true",
      expect.objectContaining({ headers: { Accept: "application/json" } }),
    );
    driver.dispose();
  });

  it("gives up on a body that never arrives", async () => {
    vi.useFakeTimers();
    const driver = await readyDriver({ requestTimeoutMs: 1_000 });
    fetchMock.mockImplementation((_url, { signal }: RequestInit) =>
      Promise.resolve({
        ok: true,
        json: () =>
          new Promise((_resolve, reject) => {
            signal?.addEventListener("abort", () => reject(new Error("abort")));
          }),
      }),
    );

    const screen = driver.currentScreen();
    await vi.advanceTimersByTimeAsync(1_000);

    await expect(screen).resolves.toBe("");
    driver.dispose();
    vi.useRealTimers();
  });

  it("hands the screenshot to the callback with a numbered name", async () => {
    const onScreenshot = vi.fn();
    const png = new Uint8Array([1, 2, 3]);
    fetchMock.mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(png.buffer),
    });
    const driver = await readyDriver({ onScreenshot });

    await driver.captureScreenshot("sign");

    expect(onScreenshot).toHaveBeenCalledWith(png, "speculos-device-1-00-sign");
    driver.dispose();
  });

  it("never fails when the callback throws", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)),
    });
    const driver = await readyDriver({
      onScreenshot: () => {
        throw new Error("disk full");
      },
    });

    await expect(driver.captureScreenshot("final")).resolves.toBeUndefined();
    driver.dispose();
  });

  it("fails when the emulator is not provisioned in time", async () => {
    const driver = new SpeculosDriver({
      deviceId: "device-1234",
      getInstance: () => Promise.reject(new Error("no instance")),
      waitReadyTimeoutMs: 0,
    });

    await expect(driver.waitReady()).rejects.toThrow(
      "Speculos instance for device-1234 not ready within timeout",
    );
  });
});
