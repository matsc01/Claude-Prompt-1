import { useEffect, useLayoutEffect, useRef, useState } from "react";

const SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
const WIDGET_WIDTH = 304;
const WIDGET_HEIGHT = 78;

let scriptPromise;

function loadRecaptcha() {
  if (window.grecaptcha?.render) {
    return Promise.resolve(window.grecaptcha);
  }

  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");

      window.ggLegacyXRecaptchaReady = () => {
        resolve(window.grecaptcha);
        delete window.ggLegacyXRecaptchaReady;
      };

      script.src =
        "https://www.google.com/recaptcha/api.js" +
        "?onload=ggLegacyXRecaptchaReady&render=explicit";

      script.async = true;
      script.defer = true;

      script.onerror = () => {
        script.remove();
        delete window.ggLegacyXRecaptchaReady;
        scriptPromise = undefined;
        reject(new Error("Unable to load reCAPTCHA."));
      };

      document.head.appendChild(script);
    });
  }

  return scriptPromise;
}

export default function Recaptcha({
  onVerify,
  onExpire,
  onError,
  resetKey = 0,
}) {
  const wrapperRef = useRef(null);
  const containerRef = useRef(null);
  const widgetRef = useRef(null);
  const callbacks = useRef({ onVerify, onExpire, onError });

  const [loadError, setLoadError] = useState("");
  const [ready, setReady] = useState(false);
  const [scale, setScale] = useState(1);

  // Measure the actual form width, not the device viewport. Keep the Google
  // widget at its normal native size, and scale the whole widget as one unit.
  // Resizing never remounts the iframe or invalidates a verified token.
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const measure = () => {
      const width = wrapper.getBoundingClientRect().width;
      if (width > 0) setScale(Math.min(1, width / WIDGET_WIDTH));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    callbacks.current = { onVerify, onExpire, onError };
  }, [onVerify, onExpire, onError]);

  useEffect(() => {
    let active = true;

    if (!SITE_KEY) {
      setLoadError("Verification is currently unavailable.");
      callbacks.current.onError?.();
      return;
    }

    loadRecaptcha()
      .then((api) => {
        if (!active || !containerRef.current) return;
        if (widgetRef.current !== null) return;

        widgetRef.current = api.render(containerRef.current, {
          sitekey: SITE_KEY,
          theme: "dark",
          size: "normal",

          callback: (token) => {
            if (active) callbacks.current.onVerify?.(token);
          },

          "expired-callback": () => {
            if (active) callbacks.current.onExpire?.();
          },

          "error-callback": () => {
            if (active) callbacks.current.onError?.();
          },
        });

        setReady(true);
      })
      .catch(() => {
        if (!active) return;

        setLoadError(
          "Verification could not load. Please refresh and try again."
        );

        callbacks.current.onError?.();
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (
      widgetRef.current !== null &&
      window.grecaptcha?.reset
    ) {
      window.grecaptcha.reset(widgetRef.current);
    }
  }, [resetKey]);

  return (
    <div ref={wrapperRef} className="recaptcha-wrapper" style={{ width: "100%", minWidth: 0 }}>
      {!ready && !loadError && (
        <p role="status" style={{ fontSize: ".8rem" }}>
          Loading security verification...
        </p>
      )}

      {loadError && (
        <p role="alert" style={{ color: "#FF8FAA", fontSize: ".8rem" }}>
          {loadError}
        </p>
      )}

      {/* Reserve the scaled dimensions; prevent the unscaled layout box
          from causing page overflow. The Google challenge itself is
          rendered outside this anchor container. */}
      <div
        className="recaptcha-slot"
        style={{
          position: "relative",
          width: Math.ceil(WIDGET_WIDTH * scale),
          maxWidth: "100%",
          height: loadError ? 0 : Math.ceil(WIDGET_HEIGHT * scale),
          overflow: "hidden",
        }}
      >
        <div
          ref={containerRef}
          className="recaptcha-native"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: WIDGET_WIDTH,
            height: WIDGET_HEIGHT,
            transform: scale < 1 ? `scale(${scale})` : "none",
            transformOrigin: "top left",
          }}
        />
      </div>
    </div>
  );
}
