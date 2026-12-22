type SDK = (input: { mode: "sandbox" | "production" }) => {
  checkout(input: {
    paymentSessionId: string;
    redirectTarget: "_self";
  }): Promise<{ error?: { message?: string } } | undefined>;
};
let scriptPromise: Promise<SDK> | null = null;
function loadSDK(): Promise<SDK> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<SDK>((resolve, reject) => {
    const existing = (window as unknown as { Cashfree?: SDK }).Cashfree;
    if (existing) {
      resolve(existing);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    script.onload = () => {
      const sdk = (window as unknown as { Cashfree?: SDK }).Cashfree;
      if (sdk) resolve(sdk);
      else reject(new Error("Payment SDK did not initialize"));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not load secure payment page"));
    };
    document.head.appendChild(script);
  }).catch((e) => {
    scriptPromise = null;
    throw e;
  });
  return scriptPromise;
}
export async function openCashfree(sessionId: string, mode: "sandbox" | "production") {
  if (!sessionId) throw new Error("Payment session is missing");
  const sdk = await loadSDK();
  const result = await sdk({ mode }).checkout({
    paymentSessionId: sessionId,
    redirectTarget: "_self",
  });
  if (result?.error) throw new Error(result.error.message ?? "Payment checkout could not open");
}
