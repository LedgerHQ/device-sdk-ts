import { SpeculosDriver } from "./SpeculosDriver";

const { buttons, touch } = vi.hoisted(() => ({
  buttons: { both: vi.fn(), pressSequence: vi.fn() },
  touch: {
    sign: vi.fn(),
    reject: vi.fn(),
    navigateNext: vi.fn(),
    mainButton: vi.fn(),
    secondaryButton: vi.fn(),
    continueToBlindSigning: vi.fn(),
    acceptBlindSigning: vi.fn(),
    enterMenu: vi.fn(),
    exitMenu: vi.fn(),
    enableBlindSigningSettings: vi.fn(),
    tapQuick: vi.fn(),
  },
}));

vi.mock("./DeviceController", () => ({
  deviceControllerClientFactory: () => ({
    buttonFactory: () => buttons,
    tapFactory: () => touch,
  }),
}));

const SPECULOS_URL = "http://speculos.test/";

const jsonResponse = (text: string) =>
  ({
    ok: true,
    text: () => Promise.resolve(JSON.stringify({ events: [{ text }] })),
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
      expect.objectContaining({ method: "GET" }),
    );
    driver.dispose();
  });

  it("gives up on a body that never arrives", async () => {
    vi.useFakeTimers();
    const driver = await readyDriver({ requestTimeoutMs: 1_000 });
    fetchMock.mockImplementation((_url, { signal }: RequestInit) =>
      Promise.resolve({
        ok: true,
        text: () =>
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

  it("reads nothing before the emulator is ready", async () => {
    const driver = new SpeculosDriver({
      deviceId: "device-1234",
      getInstance: () => Promise.reject(new Error("no instance")),
    });

    await expect(driver.currentScreen()).resolves.toBe("");
    await expect(driver.screenshot()).resolves.toBeNull();
    expect(() => driver.buttons()).toThrow("SpeculosDriver not ready");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads an empty screen when the emulator answers an error", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      text: () => Promise.resolve(""),
    });
    const driver = await readyDriver();

    await expect(driver.currentScreen()).resolves.toBe("");
    driver.dispose();
  });

  it("gives no screenshot when the emulator fails", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));
    const onScreenshot = vi.fn();
    const driver = await readyDriver({ onScreenshot });

    await expect(driver.screenshot()).resolves.toBeNull();
    await driver.captureScreenshot("sign");

    expect(onScreenshot).not.toHaveBeenCalled();
    driver.dispose();
  });

  it("takes no screenshot without a callback", async () => {
    const driver = await readyDriver();

    await driver.captureScreenshot("sign");

    expect(fetchMock).not.toHaveBeenCalled();
    driver.dispose();
  });

  it("waits for a screen by text, case ignored, or by pattern", async () => {
    fetchMock.mockResolvedValue(jsonResponse("Review transaction"));
    const driver = await readyDriver();

    await expect(driver.waitForScreen("review TRANSACTION")).resolves.toBe(
      "Review transaction",
    );
    await expect(driver.waitForScreen(/^Review/)).resolves.toBe(
      "Review transaction",
    );
    await expect(driver.waitForAnyScreen()).resolves.toBe("Review transaction");
    driver.dispose();
  });

  it("names the last screen seen when the wait times out", async () => {
    fetchMock.mockResolvedValue(jsonResponse("Review transaction"));
    const driver = await readyDriver();

    await expect(
      driver.waitForScreen("Hold to sign", { timeoutMs: 0 }),
    ).rejects.toThrow('last seen: "Review transaction"');
    driver.dispose();
  });

  it("logs the screen each time it changes", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(jsonResponse("Review transaction"));
    const driver = await readyDriver();

    await vi.advanceTimersByTimeAsync(1_400);

    expect(console.log).toHaveBeenCalledTimes(1);
    expect(console.log).toHaveBeenCalledWith(
      "[speculos device-1] Review transaction",
    );
    driver.dispose();
    vi.useRealTimers();
  });

  describe("on the device screen", () => {
    // The screens the emulator shows next: each tap moves to the next one, an
    // empty screen moves on once read, and `rest` stays once they're all gone.
    let screens: string[];
    let rest: string;

    const showScreens = (next: string[], last = "Address 0x1234") => {
      screens = next;
      rest = last;
    };

    const deviceDriver = async (model: string) => {
      const driver = await readyDriver({
        getInstance: () =>
          Promise.resolve({ speculos_url: SPECULOS_URL, model }),
      });
      // The screen log reads the screen too: stopped, so each read is the
      // driver's own.
      driver.dispose();
      return driver;
    };

    // Lets the driver's waits between taps run out.
    const settle = async <T>(promise: Promise<T>) => {
      const result = promise.then(
        (value) => ({ value }),
        (error: unknown) => ({ error }),
      );
      await vi.advanceTimersByTimeAsync(120_000);
      const outcome = await result;
      if ("error" in outcome) throw outcome.error;
      return outcome.value;
    };

    beforeEach(() => {
      vi.useFakeTimers();
      showScreens([]);
      fetchMock.mockImplementation(() => {
        const screen = screens[0] ?? rest;
        if (screen === "") screens.shift();
        return Promise.resolve(jsonResponse(screen));
      });
      for (const tap of [...Object.values(touch), ...Object.values(buttons)]) {
        tap.mockReset().mockImplementation(() => {
          screens.shift();
          return Promise.resolve();
        });
      }
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("approves with a hold on touch devices", async () => {
      showScreens(["Verify Ethereum address"]);
      const driver = await deviceDriver("stax");

      await driver.approve();

      expect(touch.sign).toHaveBeenCalledOnce();
    });

    it("approves with both buttons on Nano devices", async () => {
      showScreens(["Verify Ethereum address"]);
      const driver = await deviceDriver("nanox");

      await driver.approve();

      expect(buttons.both).toHaveBeenCalledOnce();
    });

    it("signs on Nano devices by pressing to the last page", async () => {
      showScreens(["Review transaction"]);
      const driver = await deviceDriver("nanox");

      await expect(driver.approveSigning()).resolves.toEqual([]);

      expect(buttons.pressSequence).toHaveBeenCalledWith([
        "right",
        "right",
        "both",
      ]);
    });

    it("pages through the review and its blind-signing screens to sign", async () => {
      showScreens([
        "Review transaction",
        "Enable Transaction Check?",
        "Continue to blind signing",
        "Blind signing ahead",
        "",
        "Hold to sign",
      ]);
      const driver = await deviceDriver("stax");

      const seen = await settle(driver.approveSigning());

      expect(seen).toEqual([
        "Review transaction",
        "Enable Transaction Check?",
        "Continue to blind signing",
        "Blind signing ahead",
        "",
        "Hold to sign",
      ]);
      expect(touch.navigateNext).toHaveBeenCalledOnce();
      expect(touch.secondaryButton).toHaveBeenCalledOnce();
      expect(touch.mainButton).not.toHaveBeenCalled();
      expect(touch.continueToBlindSigning).toHaveBeenCalledOnce();
      expect(touch.acceptBlindSigning).toHaveBeenCalledOnce();
      expect(touch.sign).toHaveBeenCalledWith(5_000);
    });

    it("opts in to Transaction Check when asked, and holds longer on Flex", async () => {
      showScreens(["Enable Transaction Check?", "Hold to sign"]);
      const driver = await deviceDriver("flex");

      await settle(driver.approveSigning({ enableTransactionCheck: true }));

      expect(touch.mainButton).toHaveBeenCalledOnce();
      expect(touch.sign).toHaveBeenCalledWith(15_000);
    });

    it("rejects the review when blind signing is off", async () => {
      showScreens(["Go to settings"]);
      const driver = await deviceDriver("stax");

      await expect(settle(driver.approveSigning())).rejects.toThrow(
        "Blind signing is not enabled on the device",
      );
      expect(touch.reject).toHaveBeenCalledOnce();
    });

    it("fails when the review never reaches the sign page", async () => {
      showScreens(["Review transaction"]);
      const driver = await deviceDriver("stax");

      await expect(settle(driver.approveSigning())).rejects.toThrow(
        "Did not reach the sign screen",
      );
      expect(touch.sign).not.toHaveBeenCalled();
    });

    it("fails when the review never starts", async () => {
      showScreens([], "Application is ready");
      const driver = await deviceDriver("stax");

      await expect(settle(driver.approveSigning())).rejects.toThrow(
        "Timed out waiting for transaction review to start",
      );
    });

    it("turns blind signing on in the app settings", async () => {
      showScreens([], "Application is ready");
      const driver = await deviceDriver("stax");

      await settle(driver.enableBlindSigning());
      await settle(driver.enableBlindSigning({ x: 50, y: 30 }));

      expect(touch.enterMenu).toHaveBeenCalledTimes(2);
      expect(touch.enableBlindSigningSettings).toHaveBeenCalledOnce();
      expect(touch.tapQuick).toHaveBeenCalledWith({ x: 50, y: 30 });
      expect(touch.exitMenu).toHaveBeenCalledTimes(2);
    });

    it("leaves the settings alone on Nano devices", async () => {
      const driver = await deviceDriver("nanox");

      await driver.enableBlindSigning();

      expect(touch.enterMenu).not.toHaveBeenCalled();
    });
  });
});
