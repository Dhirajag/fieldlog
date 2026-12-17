export function getRetryDelayMs(retryCount: number): number {
  if (retryCount <= 0) return 0;
  const delays = [5000, 10000, 20000, 40000, 80000];
  return retryCount <= delays.length ? delays[retryCount - 1] : 5 * 60 * 1000;
}
