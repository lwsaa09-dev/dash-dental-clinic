"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Lock, User } from "lucide-react";
import { useStore } from "../lib/store";
import { ErrorBanner, LangToggle, Logo } from "./ui";

export default function LoginScreen() {
  const { t, login } = useStore();
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const ok = login(user, pass);
    setError(!ok);
  };

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="animate-pop clay-porcelain w-full max-w-md p-7 sm:p-9" style={{ boxShadow: "0 30px 60px -25px rgba(60,40,10,.25), inset 0 1px 0 #fff" }}>
        <div className="flex items-start justify-between gap-3">
          <Logo size="lg" />
          <LangToggle />
        </div>

        <h1 className="mt-8 text-2xl font-extrabold text-ink">{t("loginTitle")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#8a8176]">{t("loginSub")}</p>

        <form onSubmit={submit} className="mt-6 space-y-4" autoComplete="off">
          {error ? <ErrorBanner>{t("loginError")}</ErrorBanner> : null}

          <div>
            <label className="label" htmlFor="login-user">
              {t("loginUser")}
            </label>
            <div className="relative">
              <User size={18} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[#14b8a6]" />
              <input
                id="login-user"
                className="input !ps-11"
                value={user}
                onChange={(e) => {
                  setUser(e.target.value);
                  setError(false);
                }}
                placeholder={t("loginUser")}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                dir="ltr"
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="login-pass">
              {t("loginPass")}
            </label>
            <div className="relative">
              <Lock size={18} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[#14b8a6]" />
              <input
                id="login-pass"
                type={show ? "text" : "password"}
                className="input !px-11"
                value={pass}
                onChange={(e) => {
                  setPass(e.target.value);
                  setError(false);
                }}
                placeholder="••••••••"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#8a8176] hover:text-ink"
                aria-label={show ? t("hidePass") : t("showPass")}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-dark w-full !py-3.5 text-base">
            {t("loginBtn")}
          </button>
        </form>

        <div className="mt-6 border-t border-black/5 pt-5 text-center text-xs font-medium text-[#8a8176]">
          {t("loginFoot")}
        </div>
      </section>
    </main>
  );
}
