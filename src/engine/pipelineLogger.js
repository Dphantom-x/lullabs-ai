// Pipeline Logger — Structured step-by-step logging for test runs

export function createPipelineLogger() {
  const startTime = new Date().toISOString();
  const steps = [];

  function startStep(name, model = null) {
    const step = {
      name,
      model,
      startTime: new Date().toISOString(),
      endTime: null,
      durationMs: null,
      success: false,
      error: null,
      tokenCount: null
    };
    steps.push(step);
    console.log(`[Pipeline] START: ${name}${model ? ` (${model})` : ''}`);
    return step;
  }

  function endStep(step, success = true, error = null) {
    step.endTime = new Date().toISOString();
    step.durationMs = new Date(step.endTime) - new Date(step.startTime);
    step.success = success;
    step.error = error;
    console.log(`[Pipeline] ${success ? 'DONE' : 'FAIL'}: ${step.name} — ${step.durationMs}ms${error ? ` — ${error}` : ''}`);
  }

  function getLog() {
    const endTime = new Date().toISOString();
    return {
      startTime,
      endTime,
      totalDurationMs: new Date(endTime) - new Date(startTime),
      steps
    };
  }

  return { startStep, endStep, getLog };
}
