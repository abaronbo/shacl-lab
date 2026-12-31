// Shared by both engine workers: once the runtime has loaded, every network
// global is replaced so shapes/rules/data can never reach the network from
// inside a worker (the page CSP does not cover workers on GitHub Pages).
export function lockdownNetwork(): void {
  const deny = () => {
    throw new Error('Network access is disabled in the validation worker');
  };
  const g = self as unknown as Record<string, unknown>;
  g.fetch = deny;
  g.XMLHttpRequest = deny;
  g.WebSocket = deny;
  g.EventSource = deny;
}
