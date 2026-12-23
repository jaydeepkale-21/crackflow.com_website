const RAZORPAY_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

let loadingPromise: Promise<boolean> | null = null;

/**
 * Dynamically loads the Razorpay Checkout SDK only when a user initiates checkout.
 * Deduplicates concurrent calls and allows retrying after a transient network failure.
 */
export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if ((window as any).Razorpay) return Promise.resolve(true);

  if (loadingPromise) return loadingPromise;

  loadingPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`
    );

    if (existing) {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      existing.addEventListener("load", () => resolve(Boolean((window as any).Razorpay)), { once: true });
      existing.addEventListener(
        "error",
        () => {
          loadingPromise = null;
          resolve(false);
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      const ready = Boolean((window as any).Razorpay);
      if (!ready) loadingPromise = null;
      resolve(ready);
    };
    script.onerror = () => {
      script.remove();
      loadingPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return loadingPromise;
}
