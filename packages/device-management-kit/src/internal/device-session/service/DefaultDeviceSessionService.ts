import { injectable } from "inversify";
import { Either, Maybe } from "purify-ts";
import { BehaviorSubject, Observable, ReplaySubject } from "rxjs";

import { getLogger } from "@api/global/services/logger/utils/getLogger";
import { DeviceId } from "@api/types";
import { DeviceSession } from "@internal/device-session/model/DeviceSession";
import { DeviceSessionNotFound } from "@internal/device-session/model/Errors";
import { DeviceSessionService } from "@internal/device-session/service/DeviceSessionService";

@injectable()
export class DefaultDeviceSessionService implements DeviceSessionService {
  private _sessions: DeviceSession[];
  private readonly _sessionsSubject: ReplaySubject<DeviceSession>;
  private readonly _sessionListSubject: BehaviorSubject<DeviceSession[]>;
  private readonly _logger = getLogger("DeviceSessionService");

  constructor() {
    this._sessions = [];
    this._sessionsSubject = new ReplaySubject();
    this._sessionListSubject = new BehaviorSubject<DeviceSession[]>([]);
  }

  public get sessionsObs(): Observable<DeviceSession> {
    return this._sessionsSubject.asObservable();
  }

  public get sessionListObs(): Observable<DeviceSession[]> {
    return this._sessionListSubject.asObservable();
  }

  addDeviceSession(deviceSession: DeviceSession): DeviceSessionService {
    const found = this._sessions.find((s) => s.id === deviceSession.id);
    if (found) {
      this._logger.warn("DeviceSession already exists", {
        data: { deviceSession },
      });
      return this;
    }
    this._sessions.push(deviceSession);
    this._sessionsSubject.next(deviceSession);
    this._sessionListSubject.next([...this._sessions]);
    this._logger.info("DeviceSession added", {
      data: { sessionId: deviceSession.id },
    });
    return this;
  }

  removeDeviceSession(sessionId: string): DeviceSessionService {
    const found = this._sessions.find((s) => s.id === sessionId);
    if (found) {
      found.close();
      this._sessions = this._sessions.filter((s) => s.id !== sessionId);
      this._sessionListSubject.next([...this._sessions]);
      this._logger.info("DeviceSession removed", { data: { sessionId } });
      return this;
    }
    this._logger.warn("DeviceSession not found", { data: { sessionId } });
    return this;
  }

  getDeviceSessionById(
    sessionId: string,
  ): Either<DeviceSessionNotFound, DeviceSession> {
    return Maybe.fromNullable(
      this._sessions.find((s) => s.id === sessionId),
    ).toEither(new DeviceSessionNotFound());
  }

  getDeviceSessionsByDeviceId(
    deviceId: DeviceId,
  ): Either<DeviceSessionNotFound, DeviceSession[]> {
    return Maybe.fromPredicate(
      ({ length }) => length > 0,
      this._sessions.filter((s) => s.connectedDevice.id === deviceId),
    ).toEither(new DeviceSessionNotFound());
  }

  getDeviceSessions(): DeviceSession[] {
    return this._sessions;
  }
}
