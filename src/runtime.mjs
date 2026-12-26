import { registerHandlers } from "@eliware/common/errors";
import { registerSignals } from "@eliware/common/signals";

function createCleanupError(errors, message, registration, cause = errors[0]) {
  const error = new AggregateError(errors, message, { cause });
  error.registration = registration;
  return error;
}

function removeRegistrations(registrations, message, registration) {
  const errors = [];
  for (const removeHandlers of registrations) {
    try {
      removeHandlers();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length === 1) {
    throw createCleanupError(errors, message, registration, errors[0]);
  }
  if (errors.length > 1) throw createCleanupError(errors, message, registration);
}

export default function setupRuntime({ processObj, logger }) {
  const errorHandlers = registerHandlers({ processObj, log: logger });
  let signalHandlers;
  try {
    signalHandlers = registerSignals({
      processObj,
      log: logger,
      shutdownHook: () => {
        errorHandlers.removeHandlers();
      },
    });
  } catch (error) {
    try {
      errorHandlers.removeHandlers();
    } catch (cleanupError) {
      const registrations = [errorHandlers];
      if (typeof error?.registration?.removeHandlers === "function") {
        registrations.push(error.registration);
      }
      const retry = {
        removeHandlers() {
          removeRegistrations(
            registrations.map((registration) => () => registration.removeHandlers()),
            "Runtime setup cleanup failed again.",
            retry,
          );
        },
      };
      throw createCleanupError(
        [error, cleanupError],
        "Runtime setup failed and error-handler cleanup also failed.",
        retry,
        error,
      );
    }
    throw error;
  }

  const runtime = {
    errorHandlers,
    signalHandlers,
    removeHandlers() {
      removeRegistrations(
        [() => signalHandlers.removeHandlers(), () => errorHandlers.removeHandlers()],
        "Runtime cleanup failed.",
        runtime,
      );
    },
  };
  return runtime;
}
