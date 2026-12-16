"use client";

import { useState } from "react";

export default function SignupPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    if (phoneNumber.trim() && !marketingConsent) {
      setError("Check the box below to confirm you'd like text updates, or leave the phone number blank.");
      return;
    }
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, dateOfBirth, phoneNumber, marketingConsent }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Try again.");
        setLoading(false);
        return;
      }
      // Account created and session set. Send them straight to Stripe Checkout.
      const checkoutRes = await fetch("/api/stripe/checkout", { method: "POST" });
      const checkoutData = await checkoutRes.json();
      if (checkoutData.url) {
        window.location.href = checkoutData.url;
      } else {
        setError(checkoutData.error ?? "Could not start checkout.");
        setLoading(false);
      }
    } catch {
      setError("Network error. Try again.");
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <form className="panel" onSubmit={handleSubmit}>
        <h1 style={{ fontSize: 22 }}>Start your free trial</h1>
        <p className="muted" style={{ margin: 0 }}>
          7 days free. Card required, nothing charged until day 8.
        </p>
        <label>
          First name
          <input
            type="text"
            required
            minLength={1}
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </label>
        <label>
          Last name
          <input
            type="text"
            required
            minLength={1}
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </label>
        <label>
          Date of birth
          <input
            type="date"
            required
            autoComplete="bday"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
          />
        </label>
        <p className="muted" style={{ margin: 0, fontSize: 12 }}>
          You must be 18 or older to use SharkBot Alerts.
        </p>
        <label>
          Phone number <span className="muted">(optional)</span>
          <input
            type="tel"
            autoComplete="tel"
            placeholder="(555) 555-5555"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
          />
        </label>
        <label style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
          <input
            type="checkbox"
            checked={marketingConsent}
            onChange={(e) => setMarketingConsent(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <span className="muted" style={{ fontSize: 13 }}>
            Send me deals, promos and updates by email and text. Message/data rates may apply, reply
            STOP to opt out anytime.
          </span>
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? "Setting up…" : "Continue to payment"}
        </button>
        <p className="muted" style={{ textAlign: "center" }}>
          Already have an account? <a href="/login">Log in</a>
        </p>
      </form>
    </main>
  );
}
