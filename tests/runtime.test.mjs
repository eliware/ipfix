import { expect, test } from "@jest/globals";
import setupRuntime from "../src/runtime.mjs";

function createProcessObject({ rejectOn, rejectOff } = {}) {
  const handlers = new Map();
  const exits = [];
  let offFailures = new Set(Array.isArray(rejectOff) ? rejectOff : [rejectOff]);
  return {
    pid: 33,
    exits,
    setOffFailure(event) {
      offFailures = new Set(Array.isArray(event) ? event : [event]);
    },
    on(name, handler) {
      if (name === rejectOn) throw new Error(`Rejected listener for ${name}`);
      const current = handlers.get(name) ?? [];
      handlers.set(name, [...current, handler]);
      return this;
    },
    off(name, handler) {
      if (offFailures.has(name)) throw new Error(`Rejected removal for ${name}`);
      const current = handlers.get(name) ?? [];
      handlers.set(
        name,
        current.filter((candidate) => candidate !== handler),
      );
      return this;
    },
    listeners(name) {
      return handlers.get(name) ?? [];
    },
    exit(code) {
      exits.push(code);
    },
  };
}

test("registers uncaught error and signal handlers", async () => {
  const processObj = createProcessObject();
  const logger = {
    debug: () => {},
    warn: () => {},
    error: () => {},
  };

  const runtime = setupRuntime({ processObj, logger });

  expect(runtime.errorHandlers.ready).toBe(true);
  expect(runtime.signalHandlers.removed).toBe(false);
  await processObj.listeners("SIGINT")[0]();
  expect(processObj.exits).toEqual([0]);
  expect(runtime.errorHandlers.removed).toBe(true);
  runtime.removeHandlers();
});

test("exposes error-handler retry when signal-handler setup fails", () => {
  const processObj = createProcessObject({
    rejectOn: "SIGTERM",
    rejectOff: "uncaughtException",
  });
  const logger = {
    debug: () => {},
    warn: () => {},
    error: () => {},
  };

  let failure;
  try {
    setupRuntime({ processObj, logger });
  } catch (error) {
    failure = error;
  }

  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.cause.message).toBe("Rejected listener for SIGTERM");
  expect(failure.registration).toHaveProperty("removeHandlers");
  expect(processObj.listeners("uncaughtException")).toHaveLength(1);
  expect(processObj.listeners("unhandledRejection")).toHaveLength(0);
  expect(processObj.listeners("warning")).toHaveLength(0);

  processObj.setOffFailure(undefined);
  failure.registration.removeHandlers();

  expect(processObj.listeners("uncaughtException")).toHaveLength(0);
});

test("cleans error handlers when signal setup fails without cleanup errors", () => {
  const processObj = createProcessObject({ rejectOn: "SIGTERM" });
  const logger = {
    debug: () => {},
    warn: () => {},
    error: () => {},
  };

  expect(() => setupRuntime({ processObj, logger })).toThrow("Rejected listener for SIGTERM");
  expect(processObj.listeners("uncaughtException")).toHaveLength(0);
  expect(processObj.listeners("unhandledRejection")).toHaveLength(0);
  expect(processObj.listeners("warning")).toHaveLength(0);
});

test("preserves setup and rollback failures and exposes cleanup retry", () => {
  const processObj = createProcessObject({
    rejectOn: "beforeExit",
    rejectOff: ["SIGTERM", "uncaughtException"],
  });
  const logger = {
    debug: () => {},
    warn: () => {},
    error: () => {},
  };
  let failure;

  try {
    setupRuntime({ processObj, logger });
  } catch (error) {
    failure = error;
  }

  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.errors).toHaveLength(2);
  expect(failure.cause.message).toBe("Rejected listener for beforeExit");
  expect(failure.errors[0].registration).toHaveProperty("removeHandlers");
  expect(failure.registration).toHaveProperty("removeHandlers");
  expect(processObj.listeners("uncaughtException")).toHaveLength(1);

  processObj.setOffFailure(undefined);
  failure.registration.removeHandlers();

  expect(processObj.listeners("uncaughtException")).toHaveLength(0);
  expect(processObj.listeners("unhandledRejection")).toHaveLength(0);
  expect(processObj.listeners("warning")).toHaveLength(0);
  expect(processObj.listeners("SIGTERM")).toHaveLength(0);
  expect(processObj.listeners("SIGINT")).toHaveLength(0);
});

test("removes error handlers and exposes retry when signal cleanup fails", () => {
  const processObj = createProcessObject({ rejectOff: ["SIGTERM", "uncaughtException"] });
  const logger = {
    debug: () => {},
    warn: () => {},
    error: () => {},
  };
  const runtime = setupRuntime({ processObj, logger });
  let failure;

  try {
    runtime.removeHandlers();
  } catch (error) {
    failure = error;
  }

  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.errors).toHaveLength(2);
  expect(failure.registration).toBe(runtime);
  expect(processObj.listeners("uncaughtException")).toHaveLength(1);
  expect(processObj.listeners("unhandledRejection")).toHaveLength(0);

  processObj.setOffFailure("SIGTERM");
  try {
    runtime.removeHandlers();
  } catch (error) {
    failure = error;
  }

  expect(failure).toBeInstanceOf(Error);
  expect(failure).toBeInstanceOf(AggregateError);
  expect(failure.errors).toHaveLength(1);
  expect(failure.registration).toBe(runtime);
  expect(processObj.listeners("uncaughtException")).toHaveLength(0);
  expect(processObj.listeners("unhandledRejection")).toHaveLength(0);
  expect(processObj.listeners("warning")).toHaveLength(0);

  processObj.setOffFailure(undefined);
  failure.registration.removeHandlers();

  expect(runtime.signalHandlers.removed).toBe(true);
});
